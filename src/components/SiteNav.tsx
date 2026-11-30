import Link from "next/link";
import CTA from "@/components/CTA";

const GITHUB_URL = "https://github.com/Luciano655dev";

export default function SiteNav() {
  return (
    <header className="intro-fade mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-8 sm:px-10">
      <Link href="/#top" className="link-reset font-mono text-sm tracking-tight">
        LM<span className="text-accent">.</span>
      </Link>
      <nav
        aria-label="Primary navigation"
        className="flex items-center gap-6 font-mono text-xs uppercase tracking-widest text-muted"
      >
        <Link
          href="/#work"
          className="link-underline text-muted transition-colors hover:text-foreground"
        >
          Work
        </Link>
        <Link
          href="/#timeline"
          className="link-underline hidden text-muted transition-colors hover:text-foreground sm:inline"
        >
          Timeline
        </Link>
        <Link
          href="/#about"
          className="link-underline text-muted transition-colors hover:text-foreground"
        >
          About
        </Link>
        <Link
          href="/contact"
          className="link-underline text-muted transition-colors hover:text-foreground"
        >
          Contact
        </Link>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="link-underline hidden text-muted transition-colors hover:text-foreground sm:inline"
        >
          GitHub
        </a>
        <CTA href="/contact" size="sm">
          Get in touch
        </CTA>
      </nav>
    </header>
  );
}
