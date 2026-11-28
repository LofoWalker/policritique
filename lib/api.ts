import type {
  PartyConvictions,
  LinkedVote,
  Party,
  Proposition,
  Theme,
  ThemeShare,
  VoteScope,
} from "@/lib/types";
import { THEMES } from "@/lib/data/themes";
import { PARTIES, THEME_COUNTS } from "@/lib/data/parties";
import { readProgram } from "@/lib/data/programs";
import {
  readPartyVotes,
  readVotesMeta,
  type VotesMeta,
} from "@/lib/data/votes";
import { buildPropositions } from "@/lib/data/propositions";
import { readConvictions } from "@/lib/data/convictions";

/**
 * Couche d'accès aux données. Aujourd'hui : données mockées.
 * Plus tard : remplacer les corps de fonctions par la lecture du pipeline
 * (JSON statique ou base), sans toucher aux pages.
 */

function withVotes(base: (typeof PARTIES)[number]): Party {
  const convictions = readConvictions(base.id);
  return {
    ...base,
    lawVoteCount: readPartyVotes(base.id).scopes.laws.totals.scrutins,
    finalConvictionCount: convictions.counts.final,
    nonFinalConvictionCount: convictions.counts.nonFinal,
    convictionsCoverage: convictions.coverage,
  };
}

export async function getParties(): Promise<Party[]> {
  return PARTIES.map(withVotes).sort((a, b) => a.spectrumRank - b.spectrumRank);
}

export async function getParty(id: string): Promise<Party | undefined> {
  const base = PARTIES.find((p) => p.id === id);
  return base && withVotes(base);
}

export async function getVotesMeta(): Promise<VotesMeta> {
  return readVotesMeta();
}

export async function getThemes(): Promise<Theme[]> {
  return THEMES;
}

export async function getTheme(id: string): Promise<Theme | undefined> {
  return THEMES.find((t) => t.id === id);
}

function pct(value: number, total: number): number {
  return total === 0 ? 0 : Math.round((value / total) * 100);
}

export type ScopeTotals = Record<VoteScope, number>;

/** Nombre de votes du groupe selon la vue (lois seules, ou tous les scrutins). */
export async function getVoteTotals(partyId: string): Promise<ScopeTotals> {
  const { scopes } = readPartyVotes(partyId);
  return { laws: scopes.laws.totals.scrutins, all: scopes.all.totals.scrutins };
}

export async function getThemeShares(
  partyId: string,
  scope: VoteScope = "laws",
): Promise<ThemeShare[]> {
  // Programme réellement analysé si disponible, sinon données fictives.
  const program = readProgram(partyId);
  const counts = program
    ? THEMES.map((t) => ({
        themeId: t.id,
        propositions: program.counts[t.id as keyof typeof program.counts] ?? 0,
      }))
    : (THEME_COUNTS[partyId] ?? []);
  const votes = readPartyVotes(partyId).scopes[scope];
  const totalPropositions = counts.reduce((a, c) => a + c.propositions, 0);
  // Part des votes calculée sur les votes classés (les autres sont exclus).
  const totalScrutins = votes.totals.classified;
  return THEMES.map((theme) => {
    const c = counts.find((x) => x.themeId === theme.id);
    const propositions = c?.propositions ?? 0;
    const scrutins =
      votes.themes.find((t) => t.themeId === theme.id)?.scrutins ?? 0;
    return {
      theme,
      propositions,
      scrutins,
      programShare:
        totalPropositions === 0 ? null : pct(propositions, totalPropositions),
      voteShare: pct(scrutins, totalScrutins),
    };
  });
}

export async function getPropositions(
  partyId: string,
  themeId: string,
): Promise<Proposition[]> {
  const program = readProgram(partyId);
  if (!program) return buildPropositions(partyId, themeId);
  return program.measures
    .filter((m) => m.theme === themeId)
    .sort((a, b) => Number(b.key) - Number(a.key) || a.id.localeCompare(b.id))
    .map((m) => ({
      id: m.id,
      themeId,
      text: m.text,
      sourceLabel: `Chapitre ${m.chapter} · ${m.sectionTitle}`,
      detail: {
        edition: program.edition,
        chapter: m.chapter,
        section: m.section,
        sectionTitle: m.sectionTitle,
        sectionIntro: m.sectionIntro,
      },
      isKey: m.key,
      status: "not-matched" as const,
      matchConfidence: null,
      linkedVotes: [],
    }));
}

export type ProgramInfo = {
  edition: string;
  extractedMeasures: number;
  announcedMeasures: number;
  note: string;
  reviewed: boolean;
};

/** Provenance d'un programme analysé, ou null s'il est fictif / absent. */
export async function getProgramInfo(
  partyId: string,
): Promise<ProgramInfo | null> {
  const p = readProgram(partyId);
  return p
    ? {
        edition: p.edition,
        extractedMeasures: p.extractedMeasures,
        announcedMeasures: p.announcedMeasures,
        note: p.note,
        reviewed: p.classification.reviewed,
      }
    : null;
}

const POSITION_MAP = {
  pour: "for",
  contre: "against",
  abstention: "abstention",
} as const;

/** Votes du groupe sur un thème : ensemble d'un texte et motions, du plus récent au plus ancien. */
export async function getThemeVotes(
  partyId: string,
  themeId: string,
): Promise<LinkedVote[]> {
  const votes = readPartyVotes(partyId).notable[themeId] ?? [];
  return votes.map((v) => ({
    scrutinNumber: `n°${v.number}`,
    kindLabel: v.kind === "motion" ? "Motion" : undefined,
    headline: v.headline,
    tags: v.tags,
    summary: v.summary,
    summaryMethod: v.summaryMethod,
    date: new Date(v.date).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    title: v.title,
    position: POSITION_MAP[v.position],
    result: v.result === "adopted" ? "adopted" : "rejected",
    url: v.url,
  }));
}

const fmtDecision = (iso: string) =>
  new Date(iso.length === 7 ? `${iso}-01` : iso).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

export async function getConvictions(
  partyId: string,
): Promise<PartyConvictions> {
  const data = readConvictions(partyId);
  return {
    coverage: data.coverage,
    coverageNote: data.coverageNote,
    counts: data.counts,
    records: data.records.map((r) => ({
      ...r,
      decidedAt: fmtDecision(r.decidedAt),
    })),
  };
}
