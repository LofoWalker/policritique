"use client";

import { useState } from "react";
import type { Proposition, PropositionStatus } from "@/lib/types";
import {
  CONFIDENCE_LABEL,
  STATUS_LABEL,
  STATUS_STYLE,
  badgeStyle,
} from "@/lib/labels";
import { PositionBadge, ResultLabel } from "@/components/vote-badges";

const FILTERS: ("all" | PropositionStatus)[] = [
  "all",
  "voted-for",
  "voted-against",
  "proposed-rejected",
  "no-vote",
  "ambiguous",
];

const PAGE = 12;

export function PropositionList({
  propositions,
  sectionIntros,
  themeColor,
}: {
  propositions: Proposition[];
  sectionIntros: Record<string, string>;
  themeColor: string;
}) {
  // Tant que le rapprochement avec les votes n'est pas fait, on liste simplement
  // les mesures du programme, sans colonne « votes » vide à répéter.
  const matched = propositions.some((p) => p.status !== "not-matched");
  return matched ? (
    <PromisedVsVoted propositions={propositions} themeColor={themeColor} />
  ) : (
    <MeasureList
      propositions={propositions}
      sectionIntros={sectionIntros}
      themeColor={themeColor}
    />
  );
}

/** Mesures du programme sur ce thème, avant rapprochement avec les votes. */
function MeasureList({
  propositions,
  sectionIntros,
  themeColor,
}: {
  propositions: Proposition[];
  sectionIntros: Record<string, string>;
  themeColor: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? propositions : propositions.slice(0, PAGE);
  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center gap-3 font-display text-[28px] font-medium">
        <span
          className="h-7 w-1.5 rounded-full"
          style={{ background: themeColor }}
        />
        Les mesures du programme sur ce thème
      </h2>
      <p
        role="note"
        className="rounded-xl border border-dashed border-[#16379A] bg-[#E8EEFC] px-5 py-3 text-sm leading-normal text-[#16379A]"
      >
        Le rapprochement entre ces mesures et les votes du groupe n&apos;est pas
        encore réalisé : les votes de ce thème sont listés plus bas, sans lien
        établi avec une mesure précise.
      </p>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-3">
        {shown.map((p) => (
          <MeasureCard
            key={p.id}
            proposition={p}
            sectionIntro={p.detail && sectionIntros[p.detail.sectionKey]}
            themeColor={themeColor}
          />
        ))}
      </ul>
      {propositions.length > PAGE && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="min-h-11 cursor-pointer self-start rounded-[10px] border border-[#B5BCC9] bg-surface px-4 text-sm font-medium text-ink"
        >
          {expanded
            ? "Réduire"
            : `Voir les ${propositions.length - PAGE} autres mesures`}
        </button>
      )}
    </section>
  );
}

/**
 * Une mesure du programme. « Voir le détail » affiche, mot pour mot, la section du
 * programme dans laquelle elle figure : son introduction puis la mesure elle-même.
 */
function MeasureCard({
  proposition: p,
  sectionIntro,
  themeColor,
}: {
  proposition: Proposition;
  sectionIntro?: string;
  themeColor: string;
}) {
  const [open, setOpen] = useState(false);
  const panelId = `detail-${p.id}`;
  return (
    <li
      className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface p-4"
      style={{ borderTop: `4px solid ${themeColor}` }}
    >
      {p.isKey && (
        <span className="self-start rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-white">
          Mesure phare
        </span>
      )}
      <p className="text-[15px] font-medium leading-snug">{p.text}</p>
      <p className="text-[13px] leading-snug text-muted">{p.sourceLabel}</p>
      {p.detail && (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
            className="min-h-11 cursor-pointer self-start rounded-[10px] border border-[#B5BCC9] bg-surface px-3.5 text-sm font-medium text-ink"
          >
            {open ? "Masquer le détail" : "Voir le détail"}
          </button>
          {open && (
            <div
              id={panelId}
              className="flex flex-col gap-3 rounded-xl bg-ground p-4 text-sm leading-relaxed"
            >
              <p className="text-xs text-muted">
                Texte du programme, reproduit mot pour mot : {p.detail.edition},
                chapitre {p.detail.chapter}, section {p.detail.section} «{" "}
                {p.detail.sectionTitle} ».
              </p>
              {sectionIntro && (
                <blockquote className="border-l-2 border-line pl-3">
                  {sectionIntro}
                </blockquote>
              )}
              <blockquote
                className="border-l-4 pl-3 font-medium"
                style={{ borderColor: themeColor }}
              >
                {p.text}
              </blockquote>
            </div>
          )}
        </>
      )}
    </li>
  );
}

function PromisedVsVoted({
  propositions,
  themeColor,
}: {
  propositions: Proposition[];
  themeColor: string;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const visible = propositions.filter(
    (p) => filter === "all" || p.status === filter,
  );
  const countOf = (f: (typeof FILTERS)[number]) =>
    f === "all"
      ? propositions.length
      : propositions.filter((p) => p.status === f).length;

  return (
    <>
      <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-line bg-surface px-5 py-3.5">
        <span className="text-sm font-medium">Filtrer</span>
        <div
          role="group"
          aria-label="Filtrer par statut"
          className="flex flex-wrap gap-2"
        >
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium ${
                filter === f
                  ? "border-ink bg-ink text-white"
                  : "border-[#B5BCC9] bg-surface text-ink"
              }`}
            >
              {f === "all" ? "Tous" : STATUS_LABEL[f]} ({countOf(f)})
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-[28px] font-medium">
          Promis, puis voté
        </h2>
        <div className="overflow-x-auto">
          <div className="flex min-w-[760px] flex-col gap-3">
            <div className="grid grid-cols-2 gap-5 px-1 text-[13px] font-medium text-muted">
              <span>Dans le programme</span>
              <span>Dans les votes</span>
            </div>
            {visible.map((p) => {
              const style = STATUS_STYLE[p.status];
              return (
                <div key={p.id} className="grid grid-cols-2 gap-5">
                  <div
                    className="flex flex-col gap-3 rounded-[14px] border border-line bg-surface p-5"
                    style={{ borderTop: `4px solid ${themeColor}` }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="rounded-full px-3 py-1 text-[13px] font-semibold"
                        style={badgeStyle(style)}
                      >
                        {STATUS_LABEL[p.status]}
                      </span>
                      <span className="text-[13px] text-muted">
                        {p.sourceLabel}
                      </span>
                    </div>
                    <div className="text-base font-medium leading-snug">
                      {p.text}
                    </div>
                  </div>
                  <div
                    className="flex flex-col gap-2.5 rounded-[14px] border border-line bg-surface p-5"
                    style={{ borderTop: `4px solid ${themeColor}` }}
                  >
                    {p.linkedVotes.length === 0 ? (
                      <div className="text-[15px] leading-snug text-muted">
                        Aucun scrutin lié trouvé à ce jour. Cela ne signifie pas
                        que le sujet n&apos;a pas été abordé : il peut être
                        passé par décret ou ne pas avoir été soumis au vote.
                      </div>
                    ) : (
                      p.linkedVotes.map((v) => (
                        <div
                          key={v.scrutinNumber}
                          className="flex flex-col gap-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <PositionBadge
                              position={v.position}
                              detail={v.positionDetail}
                            />
                            <span className="text-[13px] text-muted">
                              {v.date} · <ResultLabel result={v.result} />
                            </span>
                          </div>
                          <div className="text-[15px] leading-snug">
                            {v.title}
                          </div>
                          <div className="text-[13px] text-muted">
                            Appariement : confiance{" "}
                            {p.matchConfidence
                              ? CONFIDENCE_LABEL[p.matchConfidence]
                              : "—"}{" "}
                            ·{" "}
                            {v.url === "#" ? (
                              <>Scrutin {v.scrutinNumber}</>
                            ) : (
                              <a href={v.url}>Scrutin {v.scrutinNumber}</a>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
