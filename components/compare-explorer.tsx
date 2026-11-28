"use client";

import Link from "next/link";
import { useState } from "react";
import type { ThemeShare, VoteScope } from "@/lib/types";
import { gapWord, signedPoints } from "@/lib/labels";
import { Donut } from "@/components/donut";
import { scopeQuery } from "@/components/scope";
import type { ProgramAnalysis } from "@/lib/program";

/** En dessous, une part en % repose sur trop peu de votes pour être lue seule. */
const LOW_SAMPLE = 10;

const GRID = "grid grid-cols-[1.4fr_1.3fr_1.3fr_1fr_0.6fr] gap-4 px-3";

function ShareBar({
  value,
  color,
  detail,
}: {
  value: number | null;
  color: string;
  /** Nombre brut sous le pourcentage (ex. « 4 votes »). */
  detail?: string;
}) {
  return (
    <span className="flex items-center gap-2.5 text-sm">
      <span className="h-2 flex-1 overflow-hidden rounded bg-line-soft">
        <span
          className="block h-2"
          style={{ width: `${((value ?? 0) / 40) * 100}%`, background: color }}
        />
      </span>
      <span className="w-[72px] text-right leading-tight tabular-nums">
        {value === null ? "—" : `${value} %`}
        {detail && <span className="block text-xs text-muted">{detail}</span>}
      </span>
    </span>
  );
}

export function CompareExplorer({
  partyId,
  shares,
  scope = "laws",
  analysis = "available",
}: {
  partyId: string;
  shares: ThemeShare[];
  scope?: VoteScope;
  analysis?: ProgramAnalysis;
}) {
  const query = scopeQuery(scope);
  const [activeId, setActiveId] = useState<string | null>(null);
  const programPublished = analysis === "available";
  const active = shares.find((s) => s.theme.id === activeId) ?? null;

  const programSlices = shares.map((s) => ({
    id: s.theme.id,
    color: s.theme.color,
    value: s.programShare ?? 0,
  }));
  const voteSlices = shares.map((s) => ({
    id: s.theme.id,
    color: s.theme.color,
    value: s.voteShare,
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-8">
        <div className="flex flex-col items-center gap-3">
          <div className="text-base font-semibold">Programme</div>
          {programPublished ? (
            <Donut
              slices={programSlices}
              label="Répartition thématique du programme"
              centerValue={active ? `${active.programShare} %` : "100 %"}
              centerLabel={active ? active.theme.name : "des thèmes"}
              activeId={activeId}
              onActiveChange={setActiveId}
            />
          ) : (
            <EmptyProgramDonut analysis={analysis} />
          )}
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="text-base font-semibold">
            Votes (Assemblée nationale)
          </div>
          <Donut
            slices={voteSlices}
            label="Répartition thématique des votes"
            centerValue={active ? `${active.voteShare} %` : "100 %"}
            centerLabel={active ? active.theme.name : "des thèmes"}
            activeId={activeId}
            onActiveChange={setActiveId}
          />
        </div>
      </div>

      <div
        className={`flex min-h-[52px] flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-xl px-[18px] py-3.5 text-base ${
          active ? "bg-accent-soft" : "bg-ground"
        }`}
      >
        <span>
          {active
            ? `${active.theme.name} : ${
                programPublished
                  ? `${active.programShare} % du programme, `
                  : "programme non publié, "
              }${active.voteShare} % des votes${
                programPublished
                  ? ` (${signedPoints(active.voteShare - (active.programShare ?? 0))})`
                  : ""
              }`
            : "Survolez une part d'un camembert pour la comparer à l'autre."}
        </span>
        {active && (
          <Link
            href={`/political-party/${partyId}/program-vs-votes/${active.theme.id}${query}`}
            className="text-[15px] font-semibold"
          >
            Voir promis vs voté →
          </Link>
        )}
      </div>

      <div className="overflow-x-auto">
        <div className="flex min-w-[640px] flex-col">
          <div
            className={`${GRID} border-b border-line pb-2.5 text-[13px] font-semibold text-muted`}
          >
            <span>Thème</span>
            <span>Part du programme</span>
            <span>Part des votes</span>
            <span>Plus ou moins voté que promis</span>
            <span />
          </div>
          {shares.map((s) => (
            <Link
              key={s.theme.id}
              href={`/political-party/${partyId}/program-vs-votes/${s.theme.id}${query}`}
              onMouseEnter={() => setActiveId(s.theme.id)}
              onMouseLeave={() => setActiveId(null)}
              className={`${GRID} min-h-11 items-center border-b border-line-soft py-3 !text-ink no-underline ${
                activeId === s.theme.id ? "bg-accent-soft" : ""
              }`}
            >
              <span className="flex items-center gap-2.5 text-[15px] font-medium">
                <span
                  className="size-3 shrink-0 rounded-[3px]"
                  style={{ background: s.theme.color }}
                />
                {s.theme.name}
              </span>
              <ShareBar
                value={s.programShare}
                color={s.theme.color}
                detail={
                  s.programShare === null
                    ? undefined
                    : `${s.propositions} propositions`
                }
              />
              <ShareBar
                value={s.voteShare}
                color={s.theme.color}
                detail={
                  s.scrutins < LOW_SAMPLE
                    ? `${s.scrutins} vote${s.scrutins > 1 ? "s" : ""} · peu`
                    : `${s.scrutins} votes`
                }
              />
              <span className="text-sm font-semibold leading-tight">
                {s.programShare === null ? (
                  "—"
                ) : (
                  <>
                    {gapWord(s.programShare, s.voteShare)}
                    <span className="block font-normal tabular-nums text-muted">
                      {signedPoints(s.voteShare - s.programShare)}
                    </span>
                  </>
                )}
              </span>
              <span className="text-right text-sm font-semibold text-accent">
                Détail →
              </span>
            </Link>
          ))}
        </div>
      </div>
      <p className="text-[13px] leading-normal text-muted">
        Le décalage est la différence brute, en points, entre la part du thème
        dans les votes et dans le programme (« équilibré » = moins de 2 points
        d&apos;écart). Ce n&apos;est pas un indicateur de cohérence. « Peu » :
        moins de {LOW_SAMPLE} votes, le pourcentage est à lire avec prudence.
      </p>
    </div>
  );
}

function EmptyProgramDonut({ analysis }: { analysis: ProgramAnalysis }) {
  return (
    <div className="flex aspect-square w-full max-w-[220px] items-center justify-center">
      <div className="flex aspect-square w-[78%] flex-col items-center justify-center gap-1.5 rounded-full border-[3px] border-dashed border-[#B5BCC9] p-4 text-center">
        <div className="font-display text-lg font-bold">
          {analysis === "pending"
            ? "Programme publié, analyse à venir"
            : "Pas encore de programme"}
        </div>
        <div className="text-[13px] leading-snug text-muted">
          {analysis === "pending"
            ? "La répartition par thème sera ajoutée prochainement."
            : "L'analyse sera ajoutée dès sa publication."}
        </div>
      </div>
    </div>
  );
}
