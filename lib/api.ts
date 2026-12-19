import type {
  PartyConvictions,
  LinkedVote,
  Party,
  Proposition,
  Theme,
  ScopeTotals,
  ThemeShare,
  VoteScope,
} from "@/lib/types";
import { THEMES, type ThemeId } from "@/lib/data/themes";
import { PARTIES } from "@/lib/data/parties";
import { readProgram } from "@/lib/data/programs";
import {
  readPartyVotes,
  readVotesMeta,
  type VotesMeta,
} from "@/lib/data/votes";
import { readConvictions } from "@/lib/data/convictions";
import { readCoherence } from "@/lib/data/coherence";
import type { CoherenceVote, ThemeCoherence } from "@/pipeline/matching/build";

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
  return [...THEMES];
}

export async function getTheme(id: string): Promise<Theme | undefined> {
  return THEMES.find((t) => t.id === id);
}

function pct(value: number, total: number): number {
  return total === 0 ? 0 : Math.round((value / total) * 100);
}

/** Nombre de votes du groupe selon la vue (lois seules, ou tous les scrutins). */
export async function getVoteTotals(partyId: string): Promise<ScopeTotals> {
  const { scopes } = readPartyVotes(partyId);
  return { laws: scopes.laws.totals.scrutins, all: scopes.all.totals.scrutins };
}

export async function getScopedShares(partyId: string) {
  const [laws, all, totals, meta] = await Promise.all([
    getThemeShares(partyId, "laws"),
    getThemeShares(partyId, "all"),
    getVoteTotals(partyId),
    getVotesMeta(),
  ]);
  return { shares: { laws, all }, totals, meta };
}

export async function getThemeShares(
  partyId: string,
  scope: VoteScope = "laws",
): Promise<ThemeShare[]> {
  const program = readProgram(partyId);
  const countOf = (themeId: ThemeId) => program?.counts[themeId] ?? 0;
  const votes = readPartyVotes(partyId).scopes[scope];
  const totalPropositions = THEMES.reduce((a, t) => a + countOf(t.id), 0);
  // Part des votes calculée sur les votes classés (les autres sont exclus).
  const totalScrutins = votes.totals.classified;
  return THEMES.map((theme) => {
    const propositions = countOf(theme.id);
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

export type SectionIntros = Record<string, string>;

export async function getPropositions(
  partyId: string,
  themeId: string,
): Promise<{ propositions: Proposition[]; sectionIntros: SectionIntros }> {
  const program = readProgram(partyId);
  if (!program) return { propositions: [], sectionIntros: {} };
  const sectionIntros: SectionIntros = {};
  const propositions = program.measures
    .filter((m) => m.theme === themeId)
    .sort((a, b) => Number(b.key) - Number(a.key) || a.id.localeCompare(b.id))
    .map((m) => {
      const sectionKey = `${m.chapter}-${m.section}`;
      sectionIntros[sectionKey] = m.sectionIntro;
      return {
        id: m.id,
        themeId,
        text: m.text,
        sourceLabel: `Chapitre ${m.chapter} · ${m.sectionTitle}`,
        detail: {
          edition: program.edition,
          chapter: m.chapter,
          section: m.section,
          sectionTitle: m.sectionTitle,
          sectionKey,
        },
        isKey: m.key,
        status: "not-matched" as const,
        matchConfidence: null,
        linkedVotes: [],
      };
    });
  return { propositions, sectionIntros };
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

export type ThemeCoherenceSummary = {
  theme: Theme;
  measures: number;
  coherence: ThemeCoherence | null;
};

export async function getCoherenceOverview(
  partyId: string,
): Promise<ThemeCoherenceSummary[]> {
  const program = readProgram(partyId);
  const coherence = readCoherence(partyId);
  return THEMES.map((theme) => ({
    theme,
    measures: program?.measures.filter((m) => m.theme === theme.id).length ?? 0,
    coherence: coherence?.themes[theme.id] ?? null,
  })).filter((t) => t.measures > 0);
}

export type MeasureCoherence = {
  measureId: string;
  text: string;
  votes: CoherenceVote[];
};

export async function getThemeCoherence(
  partyId: string,
  themeId: string,
): Promise<{ theme: ThemeCoherence; measures: MeasureCoherence[] } | null> {
  const coherence = readCoherence(partyId);
  const theme = coherence?.themes[themeId];
  if (!coherence || !theme || theme.score === null) return null;
  const program = readProgram(partyId);
  const measures = (program?.measures ?? [])
    .filter((m) => m.theme === themeId && coherence.measures[m.id])
    .map((m) => ({
      measureId: m.id,
      text: m.text,
      votes: coherence.measures[m.id],
    }));
  return { theme, measures };
}
