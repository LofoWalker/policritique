"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { scopeQuery, useScope } from "@/components/scope";

const TABS = [
  { segment: "program-vs-votes", label: "Programme vs votes" },
  { segment: "convictions", label: "Condamnations" },
  { segment: "votes", label: "Votes" },
  { segment: "program", label: "Programme" },
] as const;

export function TabNav({
  partyId,
  convictionCount,
}: {
  partyId: string;
  /** null : recensement en cours, aucun chiffre à afficher. */
  convictionCount: number | null;
}) {
  const pathname = usePathname();
  const query = scopeQuery(useScope());
  const base = `/political-party/${partyId}`;
  return (
    <nav
      aria-label="Sections de la fiche"
      className="sticky top-0 z-10 flex flex-wrap gap-2 border-b border-line bg-ground py-2"
    >
      {TABS.map((tab) => {
        const href = `${base}/${tab.segment}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={tab.segment}
            href={
              tab.segment === "program-vs-votes" || tab.segment === "votes"
                ? `${href}${query}`
                : href
            }
            aria-current={active ? "page" : undefined}
            className={`flex min-h-12 items-center rounded-xl border px-[22px] text-base font-semibold no-underline ${
              active
                ? "border-ink bg-ink !text-white"
                : "border-[#B5BCC9] bg-surface !text-ink"
            }`}
          >
            {tab.label}
            {tab.segment === "convictions" && convictionCount !== null
              ? ` (${convictionCount})`
              : ""}
          </Link>
        );
      })}
    </nav>
  );
}
