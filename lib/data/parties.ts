import type { Party, ThemeCount } from "@/lib/types";

/** Un parti sans les chiffres issus des pipelines (votes, condamnations). */
export type PartyBase = Omit<
  Party,
  | "lawVoteCount"
  | "finalConvictionCount"
  | "nonFinalConvictionCount"
  | "convictionsCoverage"
>;

/** DONNÉES FICTIVES : à remplacer par le pipeline (programmes, scrutins AN). */
export const PARTIES: PartyBase[] = [
  {
    id: "renaissance",
    name: "Renaissance",
    role: "majority",
    logo: "/logos/renaissance.svg",
    spectrumRank: 2,
    // Gabriel Attal a annoncé sa candidature le 22 mai 2026 (AFP, LCP, Europe 1) ; aucun
    // programme complet publié à la date de vérification (octobre 2026).
    candidate: "Gabriel Attal",
    program: { status: "unpublished", lastCheckedAt: "octobre 2026" },
  },
  {
    id: "rassemblement-national",
    name: "Rassemblement national",
    role: "opposition",
    logo: "/logos/rassemblement-national.svg",
    spectrumRank: 3,
    candidate: null,
    program: {
      status: "published",
      publishedAt: "[date]",
      analysis: "available",
    },
  },
  {
    id: "la-france-insoumise",
    name: "La France insoumise",
    role: "opposition",
    logo: "/logos/la-france-insoumise.png",
    spectrumRank: 1,
    // Programme « L'Avenir en commun » (4e édition le 28 janvier 2025) ; une nouvelle
    // version est annoncée pour novembre 2026. Candidat : Jean-Luc Mélenchon.
    candidate: "Jean-Luc Mélenchon",
    program: {
      status: "published",
      publishedAt: "28 janvier 2025 (4e édition)",
      url: "https://melenchon2027.fr/programme/decouvrir/",
      analysis: "available",
    },
  },
];

/** Nombre de propositions du programme par parti et par thème (FICTIF). */
export const THEME_COUNTS: Record<string, ThemeCount[]> = {
  renaissance: [
    { themeId: "economy", propositions: 50 },
    { themeId: "social", propositions: 53 },
    { themeId: "ecology", propositions: 34 },
    { themeId: "agriculture", propositions: 9 },
    { themeId: "security", propositions: 29 },
    { themeId: "immigration", propositions: 14 },
    { themeId: "education", propositions: 24 },
    { themeId: "international", propositions: 17 },
    { themeId: "institutions", propositions: 12 },
  ],
  "rassemblement-national": [
    { themeId: "economy", propositions: 34 },
    { themeId: "social", propositions: 34 },
    { themeId: "ecology", propositions: 8 },
    { themeId: "agriculture", propositions: 7 },
    { themeId: "security", propositions: 36 },
    { themeId: "immigration", propositions: 32 },
    { themeId: "education", propositions: 16 },
    { themeId: "international", propositions: 12 },
    { themeId: "institutions", propositions: 14 },
  ],
  "la-france-insoumise": [
    { themeId: "economy", propositions: 0 },
    { themeId: "social", propositions: 0 },
    { themeId: "ecology", propositions: 0 },
    { themeId: "security", propositions: 0 },
    { themeId: "immigration", propositions: 0 },
    { themeId: "education", propositions: 0 },
    { themeId: "international", propositions: 0 },
    { themeId: "institutions", propositions: 0 },
  ],
};
