import type { CATEGORIES } from "@/pipeline/convictions/schema";
import type { PublishedRecord } from "@/pipeline/convictions/build";

export type Theme = {
  id: string;
  name: string;
  color: string;
};

/**
 * published + analysis « available » : programme publié et analysé par le site.
 * published + analysis « pending »   : programme publié mais pas encore analysé.
 * unpublished                         : aucun programme publié à ce jour.
 */
export type ProgramState =
  | {
      status: "published";
      publishedAt: string;
      /** Lien vers le programme officiel. */
      url?: string;
      analysis: "available" | "pending";
    }
  | { status: "unpublished"; lastCheckedAt: string };

export type Party = {
  id: string;
  name: string;
  /** Libellé court pour les fils d'Ariane et les titres. */
  role: "majority" | "opposition";
  logo: string;
  /** Position sur l'échiquier politique, de gauche (1) à droite : sert à l'ordre d'affichage. */
  spectrumRank: number;
  candidate: string | null;
  program: ProgramState;
  /** Votes du groupe sur l'ensemble d'une loi (vue par défaut). */
  lawVoteCount: number;
  /** Condamnations définitives recensées depuis 2002. */
  finalConvictionCount: number;
  /** Décisions non définitives recensées (non comptées dans les condamnations). */
  nonFinalConvictionCount: number;
  convictionsCoverage: ConvictionsCoverage;
};

/** `laws` : votes sur l'ensemble d'une loi. `all` : tous les scrutins, amendements compris. */
export type VoteScope = "laws" | "all";

export type ScopeTotals = Record<VoteScope, number>;

export type ThemeShare = {
  theme: Theme;
  propositions: number;
  scrutins: number;
  /** Part du thème dans le programme, en %. null si programme non publié. */
  programShare: number | null;
  /** Part du thème dans les votes, en %. */
  voteShare: number;
};

export type PropositionStatus =
  | "voted-for"
  | "voted-against"
  | "proposed-rejected"
  | "no-vote"
  | "ambiguous"
  /** Le rapprochement avec les votes n'a pas encore été réalisé pour cette mesure. */
  | "not-matched";

export type VotePosition = "for" | "against" | "abstention" | "split";

export type LinkedVote = {
  scrutinNumber: string;
  /** Titre lisible, sans mentions de procédure. */
  headline?: string;
  tags?: string[];
  /** Explication en clair du texte ou de la motion. */
  summary?: string | null;
  /** « llm-assisted » : rédigé par un modèle d'après l'intitulé officiel. */
  summaryMethod?: "llm-assisted" | "manual" | "fixed" | null;
  date: string;
  title: string;
  position: VotePosition;
  /** Détail pour les votes partagés, ex. « 32 pour, 18 contre ». */
  positionDetail?: string;
  result: "adopted" | "rejected";
  url: string;
};

export type Proposition = {
  id: string;
  themeId: string;
  text: string;
  /** Où trouver la mesure dans le programme (ex. « Chapitre 8 · Titre de section »). */
  sourceLabel: string;
  /** Contexte mot pour mot dans le programme, affiché par « Voir le détail ». */
  detail?: {
    edition: string;
    chapter: number;
    section: number;
    sectionTitle: string;
    /** Clé de l'introduction de la section dans les introductions fournies avec la liste. */
    sectionKey: string;
  };
  /** Mesure phare du programme. */
  isKey?: boolean;
  status: PropositionStatus;
  matchConfidence: "high" | "medium" | "low" | null;
  linkedVotes: LinkedVote[];
};

export type ConvictionCategory = (typeof CATEGORIES)[number];

export type Conviction = Omit<
  PublishedRecord,
  "partyId" | "wikidataId" | "anActorId" | "verifiedBy"
>;

export type ConvictionSource = Conviction["sources"][number];

export type ConvictionProcedure = Conviction["procedure"];

/** `incomplete` : le recensement n'est pas terminé, la liste peut être lacunaire. */
export type ConvictionsCoverage = "incomplete" | "complete";

export type PartyConvictions = {
  coverage: ConvictionsCoverage;
  coverageNote: string;
  counts: { final: number; nonFinal: number; finalStillInOffice: number };
  records: Conviction[];
};
