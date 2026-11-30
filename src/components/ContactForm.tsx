"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

type SubmissionState = {
  status: "idle" | "sending" | "exiting" | "success" | "error";
  message: string;
};

export default function ContactForm() {
  const transitionTimer = useRef<number | null>(null);
  const successRef = useRef<HTMLElement>(null);
  const [submission, setSubmission] = useState<SubmissionState>({
    status: "idle",
    message: "Sent securely and directly to my inbox.",
  });

  useEffect(() => {
    return () => {
      if (transitionTimer.current) {
        window.clearTimeout(transitionTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (submission.status === "success") {
      successRef.current?.focus();
    }
  }, [submission.status]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const website = String(formData.get("website") ?? "").trim();

    setSubmission({ status: "sending", message: "Sending your message..." });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message, website }),
      });
      const result = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(result?.error || "The message could not be sent.");
      }

      form.reset();
      setSubmission({
        status: "exiting",
        message: "Message delivered.",
      });
      const delay = window.matchMedia("(prefers-reduced-motion: reduce)")
        .matches
        ? 0
        : 220;
      transitionTimer.current = window.setTimeout(() => {
        setSubmission({
          status: "success",
          message: "Message sent. Thanks — I'll get back to you soon.",
        });
      }, delay);
    } catch (error) {
      setSubmission({
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "The message could not be sent. Please try again.",
      });
    }
  };

  const handleMessageKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      (event.metaKey || event.ctrlKey) &&
      (event.key === "Enter" || event.key === "NumpadEnter")
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const handleSendAnother = () => {
    setSubmission({
      status: "idle",
      message: "Sent securely and directly to my inbox.",
    });
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLInputElement>("#email")?.focus();
    });
  };

  if (submission.status === "success") {
    return (
      <section
        ref={successRef}
        tabIndex={-1}
        className="contact-success mt-10 flex min-h-[25rem] flex-col items-center justify-center border-y border-line px-4 text-center outline-none"
        role="status"
        aria-live="polite"
      >
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
          Delivered
        </p>
        <span aria-hidden className="contact-success-rule mt-5" />
        <h2 className="mt-6 text-3xl font-medium tracking-tight sm:text-4xl">
          Message{" "}
          <em className="font-serif italic font-normal text-accent">sent.</em>
        </h2>
        <p className="mt-4 max-w-sm leading-relaxed text-muted">
          Thanks for reaching out. Your message is in my inbox, and I&apos;ll
          get back to you as soon as I can.
        </p>
        <button
          type="button"
          onClick={handleSendAnother}
          className="mt-8 border border-line px-5 py-3 font-mono text-xs font-medium uppercase tracking-widest text-muted transition-all duration-300 hover:border-accent hover:bg-accent hover:text-background"
        >
          Send another
        </button>
      </section>
    );
  }

  const isPending =
    submission.status === "sending" || submission.status === "exiting";

  return (
    <form
      onSubmit={handleSubmit}
      className={`contact-form relative mt-10 space-y-7 ${
        submission.status === "exiting" ? "contact-form--exit" : ""
      }`}
      aria-busy={submission.status === "sending"}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
      >
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div>
        <label
          htmlFor="email"
          className="font-mono text-xs uppercase tracking-[0.18em] text-muted"
        >
          Your email
        </label>
        <p id="email-hint" className="mt-2 text-sm text-muted">
          I&apos;ll use this address to reply.
        </p>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@gmail.com"
          aria-describedby="email-hint"
          maxLength={254}
          required
          className="mt-3 w-full border border-line bg-background px-4 py-3.5 text-foreground outline-none transition-colors duration-300 placeholder:text-muted/50 hover:border-muted/70 focus:border-accent"
        />
      </div>

      <div>
        <label
          htmlFor="message"
          className="font-mono text-xs uppercase tracking-[0.18em] text-muted"
        >
          Message
        </label>
        <p id="message-hint" className="mt-2 text-sm text-muted">
          A few details about your idea, timeline, or question.
        </p>
        <textarea
          id="message"
          name="message"
          rows={7}
          minLength={10}
          maxLength={2000}
          placeholder="Tell me what you have in mind..."
          aria-describedby="message-hint"
          onKeyDown={handleMessageKeyDown}
          required
          className="mt-3 w-full resize-y border border-line bg-background px-4 py-3.5 leading-relaxed text-foreground outline-none transition-colors duration-300 placeholder:text-muted/50 hover:border-muted/70 focus:border-accent"
        />
      </div>

      <div className="flex flex-col items-start gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={isPending}
          className="border border-foreground/80 px-7 py-4 font-mono text-sm font-medium uppercase tracking-widest text-foreground transition-all duration-300 hover:border-accent hover:bg-accent hover:text-background disabled:opacity-60"
        >
          {submission.status === "sending"
            ? "Sending..."
            : submission.status === "exiting"
              ? "Sent"
              : "Send message"}
        </button>
        <p
          aria-live="polite"
          role={submission.status === "error" ? "alert" : undefined}
          className="max-w-xs text-xs leading-relaxed text-muted sm:text-right"
        >
          {submission.message}
        </p>
      </div>
    </form>
  );
}
