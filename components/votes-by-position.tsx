"use client";

import { useState } from "react";
import type { LinkedVote, VotePosition } from "@/lib/types";
import { POSITION_LABEL, POSITION_STYLE } from "@/lib/labels";
import { ResultLabel } from "@/components/vote-badges";

const COLUMNS: Exclude<VotePosition, "split">[] = [
  "for",
  "against",
  "abstention",
];
const VISIBLE = 6;

/**
 * Votes d'un thème regroupés par position : tous les « pour », tous les
 * « contre » et toutes les abstentions d'un coup d'œil. Chaque carte prend la
 * couleur de la position (vert, rouge, gris), pas celle du thème.
 */
export function VotesByPosition({ votes }: { votes: LinkedVote[] }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const byPosition = (p: VotePosition) => votes.filter((v) => v.position === p);
  const total = votes.length;

  return (
    <div className="flex flex-col gap-5">
      <div
        role="img"
        aria-label={COLUMNS.map(
          (p) => `${POSITION_LABEL[p]} : ${byPosition(p).length}`,
        ).join(", ")}
        className="flex h-3 w-full overflow-hidden rounded-full bg-line-soft"
      >
        {COLUMNS.map((p) => {
          const n = byPosition(p).length;
          return n === 0 ? null : (
            <span
              key={p}
              style={{
                width: `${(n / total) * 100}%`,
                background: POSITION_STYLE[p].fg,
                opacity: p === "abstention" ? 0.45 : 1,
              }}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] items-start gap-5">
        {COLUMNS.map((p) => {
          const style = POSITION_STYLE[p];
          const list = byPosition(p);
          const open = expanded[p];
          const shown = open ? list : list.slice(0, VISIBLE);
          return (
            <section key={p} className="flex flex-col gap-3">
              <h3
                className="flex items-baseline justify-between rounded-xl px-4 py-3 font-display text-xl font-bold"
                style={{
                  background: style.bg,
                  color: style.fg,
                  border: `1px ${style.border} ${style.fg}`,
                }}
              >
                {POSITION_LABEL[p]}
                <span className="text-base tabular-nums">{list.length}</span>
              </h3>

              {list.length === 0 && (
                <p className="px-1 text-sm text-muted">Aucun vote.</p>
              )}

              {shown.map((v) => (
                <article
                  key={v.scrutinNumber}
                  className="flex flex-col gap-2.5 rounded-[14px] p-4"
                  style={{
                    background: style.bg,
                    border: `1px solid color-mix(in srgb, ${style.fg} 35%, white)`,
                    borderTop: `4px solid ${style.fg}`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink">
                    <span>{v.date}</span>
                    <ResultLabel result={v.result} />
                  </div>

                  <h4 className="text-[15px] font-semibold leading-snug text-ink">
                    {v.headline ?? v.title}
                  </h4>

                  {v.tags && v.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {v.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-medium text-ink"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {v.summary && (
                    <p className="text-sm leading-snug text-ink">
                      <span className="font-semibold">En clair : </span>
                      {v.summary}
                      {v.summaryMethod === "llm-assisted" && (
                        <span className="mt-1 block text-xs text-muted">
                          Résumé automatique rédigé d&apos;après l&apos;intitulé
                          officiel, non relu.
                        </span>
                      )}
                    </p>
                  )}

                  <details className="text-[13px] text-ink">
                    <summary className="cursor-pointer font-medium">
                      Intitulé officiel
                    </summary>
                    <p className="mt-1 leading-snug">{v.title}</p>
                  </details>

                  <a href={v.url} className="text-[13px] font-medium">
                    Scrutin {v.scrutinNumber}
                  </a>
                </article>
              ))}

              {list.length > VISIBLE && (
                <button
                  type="button"
                  aria-expanded={!!open}
                  onClick={() => setExpanded((e) => ({ ...e, [p]: !e[p] }))}
                  className="min-h-11 cursor-pointer rounded-[10px] border border-[#B5BCC9] bg-surface px-4 text-sm font-semibold text-ink"
                >
                  {open
                    ? "Réduire"
                    : `Voir les ${list.length - VISIBLE} autres`}
                </button>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
