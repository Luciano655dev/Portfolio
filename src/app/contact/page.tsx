import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";

const EMAIL = "lucianomenezes655@gmail.com";

export const metadata: Metadata = {
  title: "Contact — Luciano Menezes",
  description: "Send Luciano Menezes a message about a project or idea.",
};

export default function ContactPage() {
  return (
    <main className="page-intro mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-6 py-10 sm:px-10 sm:py-16">
      <div className="w-full">
        <section className="border border-line bg-surface/40 p-6 sm:p-10">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
            Contact
          </p>
          <h1 className="mt-5 text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
            Let&apos;s build something{" "}
            <em className="font-serif italic font-normal text-accent">
              useful.
            </em>
          </h1>
          <p className="mt-5 max-w-xl leading-relaxed text-muted">
            Share what you&apos;re working on, what you need, or simply say
            hello. I&apos;ll get back to you as soon as I can.
          </p>

          <ContactForm />
        </section>

        <p className="mt-6 text-center font-mono text-xs text-muted">
          Prefer writing directly?{" "}
          <a href="mailto:lucianomenezes655@gmail.com">{EMAIL}</a>
        </p>
      </div>
    </main>
  );
}
