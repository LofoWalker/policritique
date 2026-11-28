import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link
          href="/"
          className="flex flex-col no-underline"
        >
          <span className="font-display text-[22px] font-bold leading-tight !text-ink">
            Policritique
          </span>
          <span className="text-[13px] text-muted">
            Les faits, votre esprit critique.
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-6 text-[15px] font-medium">
          <Link href="/" className="!text-ink no-underline">
            Partis
          </Link>
          <Link href="/methodology" className="!text-ink no-underline">
            Méthodologie
          </Link>
          <Link href="/sources" className="!text-ink no-underline">
            Sources
          </Link>
          <span className="rounded-full bg-accent-soft px-3 py-1.5 text-[13px] font-semibold text-accent-ink">
            Présidentielle 2027
          </span>
        </nav>
      </div>
    </header>
  );
}
