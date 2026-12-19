import type {
  ConvictionCategory,
  ConvictionProcedure,
  Party,
  PropositionStatus,
  VotePosition,
} from "@/lib/types";

export const formatNumber = (n: number) => n.toLocaleString("fr-FR");

/** En dessous, une part en % repose sur trop peu de votes pour être lue seule. */
export const LOW_SAMPLE = 10;

export const ROLE_LABEL: Record<Party["role"], string> = {
  majority: "Majorité en place",
  opposition: "Opposition",
};

export const CANDIDATE_PLACEHOLDER = "Candidat non déclaré";

export const REPO_URL = "https://github.com/LofoWalker/policritique";

export const STATUS_LABEL: Record<PropositionStatus, string> = {
  "voted-for": "Voté pour",
  "voted-against": "Voté contre",
  "proposed-rejected": "Proposé mais rejeté",
  "no-vote": "Aucun vote lié",
  ambiguous: "Ambigu",
  "not-matched": "Rapprochement à venir",
};

/** Couleurs de fond / texte et style de bordure (pas seulement la couleur). */
export const STATUS_STYLE: Record<
  PropositionStatus,
  { bg: string; fg: string; border: "solid" | "dashed" }
> = {
  "voted-for": { bg: "#E3F3EF", fg: "#0B4F44", border: "solid" },
  "voted-against": { bg: "#FBE9E9", fg: "#8A1F1F", border: "solid" },
  "proposed-rejected": { bg: "#FDF1DC", fg: "#6B4100", border: "solid" },
  "no-vote": { bg: "#EEF0F4", fg: "#3A4357", border: "dashed" },
  ambiguous: { bg: "#EEE9FA", fg: "#3F2A7A", border: "dashed" },
  "not-matched": { bg: "#E8EEFC", fg: "#16379A", border: "dashed" },
};

export const POSITION_LABEL: Record<VotePosition, string> = {
  for: "Pour",
  against: "Contre",
  abstention: "Abstention",
  split: "Partagé",
};

/** Couleurs des positions de vote (texte + bordure, pas seulement la couleur). */
export const POSITION_STYLE: Record<
  VotePosition,
  { bg: string; fg: string; border: "solid" | "dashed" }
> = {
  for: { bg: "#E3F3EF", fg: "#0B4F44", border: "solid" },
  against: { bg: "#FBE9E9", fg: "#8A1F1F", border: "solid" },
  abstention: { bg: "#EEF0F4", fg: "#3A4357", border: "dashed" },
  split: { bg: "#EEE9FA", fg: "#3F2A7A", border: "dashed" },
};

export const badgeStyle = (style: {
  bg: string;
  fg: string;
  border: "solid" | "dashed";
}) => ({
  background: style.bg,
  color: style.fg,
  border: `1px ${style.border} ${style.fg}`,
});

/** Teinte très claire d'une couleur de thème, pour les fonds. */
export function tint(color: string, percent = 12): string {
  return `color-mix(in srgb, ${color} ${percent}%, white)`;
}

export const CONFIDENCE_LABEL = {
  high: "élevée",
  medium: "moyenne",
  low: "faible",
} as const;

/** Définitions courtes des catégories d'infraction, affichées en infobulle. */
export const CATEGORY_DEFINITION: Record<ConvictionCategory, string> = {
  Probité:
    "Manquement au devoir d'honnêteté d'un élu ou d'un agent public : corruption, détournement de fonds publics, favoritisme, prise illégale d'intérêts.",
  Financement:
    "Non-respect des règles de financement de la vie politique : dons ou dépenses de campagne hors des règles, dépassement de plafond, comptes irréguliers.",
  "Fraude fiscale":
    "Dissimulation volontaire de revenus ou de patrimoine pour échapper à tout ou partie de l'impôt.",
  Violences:
    "Atteintes physiques ou menaces contre une personne : coups, violences volontaires.",
  Diffamation:
    "Propos publics portant atteinte à l'honneur d'une personne en lui imputant un fait précis (ou injure).",
  Autre:
    "Autres infractions, par exemple rébellion (résister à des agents de l'autorité), conduite en état d'ivresse ou provocation : le détail figure sous la catégorie.",
};

/** Libellés des statuts de procédure. Seul « final » est compté. */
export const PROCEDURE_LABEL: Record<ConvictionProcedure, string> = {
  final: "Définitive",
  "first-instance": "Première instance",
  "appeal-court": "Jugée en appel",
  "appeal-pending": "Appel en cours",
  "cassation-pending": "Pourvoi en cours",
};

/** Ce que le statut signifie, en une phrase (infobulle). */
export const PROCEDURE_HELP: Record<ConvictionProcedure, string> = {
  final: "Plus aucun recours n'est possible : la condamnation est définitive.",
  "first-instance":
    "Jugée par un premier tribunal. Un recours est possible, ou son issue n'est pas établie : la décision peut encore changer.",
  "appeal-court":
    "Jugée par la cour d'appel. Un pourvoi en cassation est possible, ou son issue n'est pas établie.",
  "appeal-pending": "Un appel a été formé et n'est pas encore jugé.",
  "cassation-pending":
    "Un pourvoi en cassation a été formé et n'est pas encore jugé.",
};

export function signedPoints(n: number): string {
  if (n > 0) return `+${n} pts`;
  if (n < 0) return `−${Math.abs(n)} pts`;
  return "0 pt";
}

/** Libellé du décalage ; « équilibré » sous 2 points d'écart. */
export function gapWord(programShare: number, voteShare: number): string {
  const gap = voteShare - programShare;
  if (Math.abs(gap) <= 2) return "Équilibré";
  return gap > 0 ? "Plus voté que promis" : "Moins voté que promis";
}
