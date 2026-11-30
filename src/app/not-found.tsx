import Link from "next/link";
import CTA from "@/components/CTA";

export default function NotFound() {
  return (
    <main className="page-intro flex w-full flex-1 items-center justify-center px-6 py-10 sm:px-10 sm:py-16">
      <section className="relative w-full max-w-3xl overflow-hidden border border-line bg-surface/40 px-6 py-14 text-center sm:px-12 sm:py-20">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-mono text-[clamp(9rem,28vw,17rem)] font-medium leading-none tracking-tighter text-line/50"
        >
          404
        </span>

        <div className="relative">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
            404 — Page not found
          </p>
          <h1 className="mx-auto mt-6 max-w-2xl text-4xl font-medium leading-tight tracking-tight sm:text-6xl">
            This page wandered{" "}
            <em className="font-serif italic font-normal text-accent">
              off route.
            </em>
          </h1>
          <p className="mx-auto mt-6 max-w-lg leading-relaxed text-muted">
            The address may have changed, or the page may never have existed.
            You can head back home or continue exploring my work.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-6 sm:flex-row">
            <CTA href="/" size="lg">
              Back home
            </CTA>
            <Link
              href="/#work"
              className="link-underline font-mono text-sm text-muted transition-colors hover:text-foreground"
            >
              Browse selected work
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
