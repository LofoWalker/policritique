"use client";

import Link from "next/link";
import { useState } from "react";
import type { ThemeShare, VoteScope } from "@/lib/types";
import { LOW_SAMPLE } from "@/lib/labels";
import { Donut, themeSlices } from "@/components/donut";
import { scopeQuery } from "@/components/scope";

/** Camembert + liste des thèmes pour un seul jeu de données (programme ou votes). */
export function SingleExplorer({
  partyId,
  shares,
  kind,
  scope = "laws",
}: {
  partyId: string;
  shares: ThemeShare[];
  kind: "program" | "votes";
  scope?: VoteScope;
}) {
  const query = kind === "votes" ? scopeQuery(scope) : "";
  const [activeId, setActiveId] = useState<string | null>(null);
  const share = (s: ThemeShare) =>
    kind === "program" ? (s.programShare ?? 0) : s.voteShare;
  const count = (s: ThemeShare) =>
    kind === "program" ? s.propositions : s.scrutins;
  const unit = kind === "program" ? "propositions" : "votes";
  const active = shares.find((s) => s.theme.id === activeId) ?? null;

  return (
    <div className="flex flex-wrap items-center gap-8">
      <Donut
        slices={themeSlices(shares, share)}
        label={
          kind === "program"
            ? "Répartition thématique du programme"
            : "Répartition thématique des votes"
        }
        centerValue={active ? `${share(active)} %` : "100 %"}
        centerLabel={active ? active.theme.name : "des thèmes"}
        activeId={activeId}
        onActiveChange={setActiveId}
        className="w-full max-w-[260px] shrink-0"
      />
      <div className="flex min-w-0 flex-[1_1_360px] flex-col">
        {shares.map((s) => (
          <Link
            key={s.theme.id}
            href={`/political-party/${partyId}/program-vs-votes/${s.theme.id}${query}`}
            onMouseEnter={() => setActiveId(s.theme.id)}
            onMouseLeave={() => setActiveId(null)}
            onFocus={() => setActiveId(s.theme.id)}
            onBlur={() => setActiveId(null)}
            className={`flex min-h-11 items-center gap-3 border-b border-line-soft px-3 py-2.5 !text-ink no-underline ${
              activeId === s.theme.id ? "bg-accent-soft" : ""
            }`}
          >
            <span
              className="size-3 shrink-0 rounded-[3px]"
              style={{ background: s.theme.color }}
            />
            <span className="flex-1 text-[15px] font-medium">
              {s.theme.name}
            </span>
            <span className="text-[13px] text-muted">
              {count(s)} {unit}
              {kind === "votes" && count(s) < LOW_SAMPLE ? " · peu" : ""}
            </span>
            <span className="w-11 text-right font-medium tabular-nums">
              {share(s)} %
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
