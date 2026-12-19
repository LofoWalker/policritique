"use client";

import { useSyncExternalStore } from "react";
import type { ScopeTotals, VoteScope } from "@/lib/types";
import { formatNumber } from "@/lib/labels";

/**
 * Vue des votes choisie : lois seules (défaut) ou tous les scrutins.
 * Stockée dans l'URL (?scope=all) pour être partageable, sans rendre les pages
 * dynamiques : la valeur est lue côté client uniquement.
 */
const EVENT = "scopechange";

function read(): VoteScope {
  return new URLSearchParams(window.location.search).get("scope") === "all"
    ? "all"
    : "laws";
}

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function useScope(): VoteScope {
  return useSyncExternalStore(subscribe, read, () => "laws");
}

function setScope(scope: VoteScope) {
  const url = new URL(window.location.href);
  if (scope === "all") url.searchParams.set("scope", "all");
  else url.searchParams.delete("scope");
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(EVENT));
}

/** Suffixe de requête à ajouter aux liens internes pour conserver la vue. */
export function scopeQuery(scope: VoteScope): string {
  return scope === "all" ? "?scope=all" : "";
}

const DESCRIPTION: Record<VoteScope, string> = {
  laws: "Vote final sur l'ensemble d'une loi : la position du groupe sur le texte complet.",
  all: "Inclut les votes sur chaque modification d'un texte (amendements) : beaucoup plus nombreux et plus techniques.",
};

export function ScopeToggle({ totals }: { totals: ScopeTotals }) {
  const scope = useScope();
  const options: { id: VoteScope; label: string }[] = [
    { id: "laws", label: `Lois (${formatNumber(totals.laws)})` },
    {
      id: "all",
      label: `Tout, amendements compris (${formatNumber(totals.all)})`,
    },
  ];
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-sm font-medium">Votes pris en compte</span>
        <div
          role="group"
          aria-label="Votes pris en compte"
          className="inline-flex rounded-xl border border-[#B5BCC9] bg-surface p-1"
        >
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={scope === o.id}
              onClick={() => setScope(o.id)}
              className={`min-h-10 cursor-pointer rounded-lg px-4 text-sm font-medium ${
                scope === o.id ? "bg-ink text-white" : "text-ink"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[13px] leading-normal text-muted">
        {DESCRIPTION[scope]}
      </p>
    </div>
  );
}

/** Valeur (ex. part d'un thème) qui suit la vue choisie. */
export function ScopedValue({ values }: { values: Record<VoteScope, string> }) {
  const scope = useScope();
  return <>{values[scope]}</>;
}
