"use client";

import { useState } from "react";
import type {
  Conviction,
  ConvictionCategory,
  PartyConvictions,
} from "@/lib/types";
import {
  CATEGORY_DEFINITION,
  PROCEDURE_HELP,
  PROCEDURE_LABEL,
} from "@/lib/labels";
import { Tooltip } from "@/components/tooltip";

const CATEGORIES: ("Toutes" | ConvictionCategory)[] = [
  "Toutes",
  "Probité",
  "Financement",
  "Fraude fiscale",
  "Violences",
  "Diffamation",
  "Autre",
];

export function ConvictionsExplorer({ data }: { data: PartyConvictions }) {
  const [category, setCategory] =
    useState<(typeof CATEGORIES)[number]>("Toutes");

  const finals = data.records.filter((c) => c.procedure === "final");
  const nonFinal = data.records.filter((c) => c.procedure !== "final");
  const matches = (c: Conviction) =>
    category === "Toutes" || c.category === category;
  const incomplete = data.coverage === "incomplete";
  // Rien de recensé et recensement inachevé : « — », jamais « 0 ».
  const recorded = data.records.length > 0 || !incomplete;

  return (
    <div className="flex flex-col gap-6">
      {incomplete && (
        <div
          role="note"
          className="rounded-xl border border-dashed border-[#C98A1B] bg-[#FDF1DC] px-5 py-4 text-sm leading-normal text-[#4A3300]"
        >
          <strong>Recensement en cours.</strong> {data.coverageNote}
        </div>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <Kpi
          value={recorded ? String(finals.length) : "—"}
          label={
            incomplete
              ? "condamnations définitives recensées depuis 2002 (liste non exhaustive)"
              : "condamnations définitives depuis 2002"
          }
        />
        <Kpi
          value={recorded ? String(data.counts.finalStillInOffice) : "—"}
          label="de ces personnes encore en poste"
        />
        <Kpi
          value={String(nonFinal.length)}
          label="décisions non définitives recensées (non comptées)"
        />
      </div>

      {data.records.length > 0 && (
        <div
          role="group"
          aria-label="Filtrer par infraction"
          className="flex flex-wrap gap-2"
        >
          {CATEGORIES.map((c) => {
            const button = (
              <button
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold ${
                  category === c
                    ? "border-ink bg-ink text-white"
                    : "border-[#B5BCC9] bg-surface text-ink"
                }`}
              >
                {c}
              </button>
            );
            return c === "Toutes" ? (
              <span key={c}>{button}</span>
            ) : (
              <Tooltip key={c} content={CATEGORY_DEFINITION[c]}>
                {button}
              </Tooltip>
            );
          })}
        </div>
      )}

      {finals.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="font-display text-xl font-bold">
            Condamnations définitives
          </h3>
          <CardGrid
            records={finals.filter(matches)}
            emptyText="Aucune condamnation définitive recensée pour cette catégorie."
          />
        </section>
      )}

      {nonFinal.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="non-final">
          <h3
            id="non-final"
            className="font-display text-xl font-bold text-[#4A3300]"
          >
            Décisions non définitives (non comptées)
          </h3>
          <p
            role="note"
            className="rounded-xl border border-[#E8C98C] bg-[#FDF1DC] px-5 py-3 text-sm leading-normal text-[#4A3300]"
          >
            Ces décisions peuvent être modifiées ou annulées en appel ou en
            cassation. La personne est présumée innocente tant que la
            condamnation n&apos;est pas définitive. Le statut indiqué est celui
            connu à la date de vérification.
          </p>
          <CardGrid
            records={nonFinal.filter(matches)}
            emptyText="Aucune décision non définitive recensée pour cette catégorie."
          />
        </section>
      )}
    </div>
  );
}

function CardGrid({
  records,
  emptyText,
}: {
  records: Conviction[];
  emptyText: string;
}) {
  if (records.length === 0) {
    return <p className="text-sm text-muted">{emptyText}</p>;
  }
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-4">
      {records.map((c) => (
        <ConvictionCard key={c.id} conviction={c} />
      ))}
    </div>
  );
}

/**
 * Une décision = une carte courte : qui, statut, de quoi, quelle peine, en poste ou non.
 * Tout le détail (texte complet, précision de statut, sources) est dans « Détails et sources ».
 */
function ConvictionCard({ conviction: c }: { conviction: Conviction }) {
  const final = c.procedure === "final";
  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl p-5 ${
        final
          ? "border border-line bg-surface"
          : "border border-dashed border-[#C98A1B] bg-[#FFFBF2]"
      }`}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
        <div>
          <h4 className="font-display text-xl font-bold leading-tight">
            {c.person}
          </h4>
          <p className="text-sm text-muted">{c.roleAtTime}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Tooltip
            content={`${PROCEDURE_HELP[c.procedure]}${
              c.procedureNote ? ` ${c.procedureNote}.` : ""
            }`}
            focusable
          >
            <span
              className={`cursor-help rounded-full px-3 py-1 text-[13px] font-bold ${
                final
                  ? "bg-[#E3F3EF] text-[#0B4F44]"
                  : "border border-dashed border-[#6B4100] bg-[#FDF1DC] text-[#6B4100]"
              }`}
            >
              {PROCEDURE_LABEL[c.procedure]}
            </span>
          </Tooltip>
          <span className="text-xs text-muted">{c.decidedAt}</span>
          {!c.reviewed && (
            <span className="rounded-full bg-[#EEF0F4] px-2.5 py-0.5 text-xs font-semibold text-[#3A4357]">
              Non relu par un humain
            </span>
          )}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <Tooltip content={CATEGORY_DEFINITION[c.category]} focusable>
          <span className="cursor-help rounded-full bg-[#EEE9FA] px-2.5 py-0.5 text-[13px] font-semibold text-[#3F2A7A] underline decoration-dotted underline-offset-4">
            {c.category}
          </span>
        </Tooltip>
        <span className="text-sm font-medium">
          {c.offenceShort ?? c.offence}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-sm">
        <span>
          <span className="text-muted">Peine : </span>
          <span className="font-medium">{c.penaltyShort ?? c.penalty}</span>
        </span>
        <Tooltip content={c.stillInOfficeNote} focusable>
          <span
            className={`cursor-help rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${
              c.stillInOffice
                ? "bg-[#FBE9E9] text-[#8A1F1F]"
                : "bg-[#EEF0F4] text-[#3A4357]"
            }`}
          >
            {c.stillInOffice ? "Toujours en poste" : "Plus en poste"}
          </span>
        </Tooltip>
      </div>

      <details className="border-t border-line-soft pt-2.5 text-[13px]">
        <summary className="cursor-pointer font-medium text-accent">
          Détails et sources
        </summary>
        <div className="mt-2 flex flex-col gap-2 leading-snug">
          <p>
            <span className="font-semibold">Infraction : </span>
            {c.offence}
          </p>
          <p>
            <span className="font-semibold">
              {final ? "Peine : " : "Peine prononcée : "}
            </span>
            {c.penalty}
          </p>
          {c.procedureNote && (
            <p>
              <span className="font-semibold">Statut : </span>
              {c.procedureNote}
            </p>
          )}
          <p>
            <span className="font-semibold">En poste : </span>
            {c.stillInOfficeNote}
            {c.officeSource === "assemblee" &&
              " (source : Assemblée nationale)"}
          </p>
          <div className="flex flex-col gap-1">
            <span className="font-semibold">Sources</span>
            {c.sources.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.kind === "decision" ? "Décision" : "Presse"} : {s.title}
              </a>
            ))}
          </div>
          {c.reviewNotes && c.reviewNotes.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="font-semibold">Points à vérifier</span>
              <ul className="list-disc pl-5">
                {c.reviewNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted">
            {c.reviewed ? "Vérifié" : "Collecté par IA"} en {c.verifiedAt}
          </p>
        </div>
      </details>
    </article>
  );
}

function Kpi({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl bg-ground p-[18px]">
      <div className="font-display text-4xl font-bold">{value}</div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  );
}
