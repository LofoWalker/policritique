import type { ThemeShare, VoteScope } from "@/lib/types";
import { formatNumber } from "@/lib/labels";

function maxBy<T>(items: T[], score: (item: T) => number): T {
  return items.reduce((a, b) => (score(b) > score(a) ? b : a));
}

/** Sous-titre indiquant sur quels votes portent les chiffres. */
export function scopeLabel(scope: VoteScope, total: number): string {
  return scope === "laws"
    ? `${formatNumber(total)} votes sur des lois`
    : `${formatNumber(total)} scrutins, amendements compris`;
}

export function programBrief(shares: ThemeShare[]): string {
  const total = shares.reduce((a, s) => a + s.propositions, 0);
  const top = maxBy(shares, (s) => s.programShare ?? 0);
  return `${total} propositions, surtout sur « ${top.theme.name} » (${top.programShare} %).`;
}

export function votesBrief(
  shares: ThemeShare[],
  scope: VoteScope,
  total: number,
): string {
  const top = maxBy(shares, (s) => s.voteShare);
  return `${scopeLabel(scope, total)}, surtout sur « ${top.theme.name} » (${top.voteShare} %).`;
}
