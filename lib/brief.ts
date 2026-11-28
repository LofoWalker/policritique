import type { ThemeShare, VoteScope } from "@/lib/types";
import type { ProgramAnalysis } from "@/lib/program";

function maxBy<T>(items: T[], score: (item: T) => number): T {
  return items.reduce((a, b) => (score(b) > score(a) ? b : a));
}

const fmt = (n: number) => n.toLocaleString("fr-FR");

/** Sous-titre indiquant sur quels votes portent les chiffres. */
export function scopeLabel(scope: VoteScope, total: number): string {
  return scope === "laws"
    ? `${fmt(total)} votes sur des lois`
    : `${fmt(total)} scrutins, amendements compris`;
}

export function compareBrief(
  shares: ThemeShare[],
  scope: VoteScope,
  total: number,
  analysis: ProgramAnalysis = "available",
): [string, string] {
  const published = analysis === "available";
  const topVotes = maxBy(shares, (s) => s.voteShare);
  const votesPart = `Ses votes (${scopeLabel(scope, total)}) portent surtout sur « ${topVotes.theme.name} » (${topVotes.voteShare} %).`;
  if (!published) {
    const pending = analysis === "pending";
    return [
      `${
        pending
          ? "Son programme est publié mais pas encore analysé"
          : "Son programme n'est pas encore publié"
      } : seuls ses votes sont affichés. ${votesPart}`,
      pending
        ? "La comparaison avec le programme sera ajoutée dès son analyse."
        : "La comparaison avec le programme sera ajoutée dès sa publication.",
    ];
  }
  const topProgram = maxBy(shares, (s) => s.programShare ?? 0);
  const widest = maxBy(shares, (s) =>
    Math.abs(s.voteShare - (s.programShare ?? 0)),
  );
  return [
    `Son programme parle surtout de « ${topProgram.theme.name} » (${topProgram.programShare} %). ${votesPart}`,
    `Plus gros décalage : « ${widest.theme.name} », ${widest.programShare} % du programme contre ${widest.voteShare} % des votes.`,
  ];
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
