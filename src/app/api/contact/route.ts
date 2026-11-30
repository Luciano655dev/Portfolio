import { createHash } from "node:crypto";
import { Resend } from "resend";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 10_000;
const MIN_MESSAGE_LENGTH = 10;
const MAX_MESSAGE_LENGTH = 2_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

type ContactBody = {
  email?: unknown;
  message?: unknown;
  website?: unknown;
};

type RateBucket = {
  count: number;
  resetAt: number;
};

const rateBuckets = new Map<string, RateBucket>();
let lastPruneAt = 0;

function json(
  body: Record<string, unknown>,
  init: ResponseInit = {},
) {
  return Response.json(body, {
    ...init,
    headers: {
      "Cache-Control": "no-store",
      ...init.headers,
    },
  });
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function clientId(request: Request) {
  const candidate =
    request.headers.get("x-nf-client-connection-ip") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for") ||
    "unknown";

  return candidate.split(",")[0]?.trim().slice(0, 128) || "unknown";
}

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function pruneExpiredBuckets(now: number) {
  if (now - lastPruneAt < MINUTE) return;
  lastPruneAt = now;

  for (const [key, bucket] of rateBuckets) {
    if (bucket.resetAt <= now) rateBuckets.delete(key);
  }
}

function consumeLimit(
  key: string,
  maximum: number,
  windowMs: number,
) {
  const now = Date.now();
  pruneExpiredBuckets(now);
  const current = rateBuckets.get(key);

  if (!current || current.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  current.count += 1;
  if (current.count <= maximum) return null;

  return Math.max(1, Math.ceil((current.resetAt - now) / 1_000));
}

function rateLimited(retryAfter: number) {
  return json(
    {
      ok: false,
      error: "Too many messages. Please wait before trying again.",
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfter) },
    },
  );
}

export async function POST(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");

  if (
    !isSameOrigin(request) ||
    (fetchSite && fetchSite !== "same-origin")
  ) {
    return json(
      { ok: false, error: "Request origin is not allowed." },
      { status: 403 },
    );
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json(
      { ok: false, error: "Unsupported request format." },
      { status: 415 },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json(
      { ok: false, error: "Request is too large." },
      { status: 413 },
    );
  }

  const requestRetry = consumeLimit("global:requests", 60, MINUTE);
  if (requestRetry) return rateLimited(requestRetry);

  const ipHash = hash(clientId(request));
  const burstRetry = consumeLimit(`ip:burst:${ipHash}`, 3, 10 * MINUTE);
  if (burstRetry) return rateLimited(burstRetry);

  const dailyRetry = consumeLimit(`ip:daily:${ipHash}`, 10, DAY);
  if (dailyRetry) return rateLimited(dailyRetry);

  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return json(
        { ok: false, error: "Request is too large." },
        { status: 413 },
      );
    }

    let body: ContactBody;
    try {
      body = JSON.parse(rawBody) as ContactBody;
    } catch {
      return json(
        { ok: false, error: "Request body is not valid JSON." },
        { status: 400 },
      );
    }
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const message =
      typeof body.message === "string" ? body.message.trim() : "";
    const website =
      typeof body.website === "string" ? body.website.trim() : "";

    // Quietly accept bot submissions so the honeypot cannot be probed.
    if (website) return json({ ok: true });

    if (!EMAIL_RE.test(email) || email.length > 254) {
      return json(
        { ok: false, error: "Enter a valid email address." },
        { status: 400 },
      );
    }

    if (
      message.length < MIN_MESSAGE_LENGTH ||
      message.length > MAX_MESSAGE_LENGTH
    ) {
      return json(
        {
          ok: false,
          error: `Message must be between ${MIN_MESSAGE_LENGTH} and ${MAX_MESSAGE_LENGTH.toLocaleString()} characters.`,
        },
        { status: 400 },
      );
    }

    const senderRetry = consumeLimit(
      `sender:${hash(email)}`,
      3,
      HOUR,
    );
    if (senderRetry) return rateLimited(senderRetry);

    const duplicateRetry = consumeLimit(
      `duplicate:${hash(`${email}\0${message}`)}`,
      1,
      10 * MINUTE,
    );
    if (duplicateRetry) return rateLimited(duplicateRetry);

    const globalRetry = consumeLimit("global:hourly", 30, HOUR);
    if (globalRetry) return rateLimited(globalRetry);

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM?.replace(/^"(.*)"$/, "$1").trim();
    const to = process.env.CONTACT_TO;

    if (!apiKey || !from || !to) {
      console.error("Contact email environment is not configured.");
      return json(
        { ok: false, error: "Messaging is temporarily unavailable." },
        { status: 500 },
      );
    }

    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message);
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `New portfolio message from ${email}`,
      text: `From: ${email}\n\n${message}`,
      html: `
        <div style="font-family: ui-sans-serif, system-ui, sans-serif; line-height: 1.6; color: #171717;">
          <p style="margin: 0 0 8px;"><strong>Reply to:</strong> ${safeEmail}</p>
          <p style="margin: 24px 0 8px;"><strong>Message:</strong></p>
          <div style="white-space: pre-wrap; padding: 16px; border: 1px solid #d4d4d4;">${safeMessage}</div>
        </div>
      `,
    });

    if (error) {
      console.error("Resend contact error:", error);
      return json(
        { ok: false, error: "The message could not be sent. Please try again." },
        { status: 502 },
      );
    }

    return json({ ok: true });
  } catch (error) {
    console.error("Contact POST error:", error);
    return json(
      { ok: false, error: "The message could not be sent. Please try again." },
      { status: 500 },
    );
  }
}
