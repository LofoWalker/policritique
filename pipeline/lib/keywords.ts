/**
 * Classement thématique par mots-clés : première approche, déterministe et
 * gratuite. Elle sert de base ; un classement LLM ou manuel (méthodes « llm » et
 * « manual ») la remplace texte par texte, jamais l'inverse.
 *
 * Identifiants de thèmes = ceux de lib/data/themes.ts.
 */
import type { ThemeId } from "../../lib/data/themes";

export type { ThemeId };

type Rule = [pattern: RegExp, weight: number];

const RULES: Record<ThemeId, Rule[]> = {
  economy: [
    [/loi de finances/i, 10],
    [/\bfinances? publiques?\b|\bbudget|\bdette\b/i, 5],
    [/imp[ôo]t|fiscal|\btaxe|\bcotisation/i, 4],
    [
      /[ée]conomi|entreprise|commerce|industri|concurrence|consommat|pouvoir d'achat/i,
      4,
    ],
    [
      /travail|emploi|salari|ch[ôo]mage|formation professionnelle|apprentissage/i,
      4,
    ],
    [/simplification/i, 3],
    [/titre-restaurant|fraudes?|foncier/i, 4],
    [/banc|assurance|logement social/i, 2],
    [/donn[ée]es/i, 2],
  ],
  social: [
    [/financement de la s[ée]curit[ée] sociale/i, 10],
    [/s[ée]curit[ée] sociale|assurance maladie|assurance vieillesse/i, 6],
    [/handicap|d[ée]pendance|grand [âa]ge|autonomie|retrait|pension/i, 5],
    [
      /famil|enfan|prestations?|allocations?|pauvret[ée]|pr[ée]carit[ée]|aide sociale|sociale?s?\b|sans-abrisme|mal-[êe]tre|suicid/i,
      4,
    ],
    [/femmes|[ée]galit[ée]/i, 2],
  ],
  health: [
    [
      /sant[ée]|soins|h[ôo]pita|m[ée]dic|m[ée]decin|pharmac|infirmi|soignants?|patients?|maladies?/i,
      6,
    ],
    [/fin de vie|aide à mourir|soins palliatifs/i, 7],
    [/assurance maladie/i, 4],
  ],
  housing: [
    [
      /logement|\blocati|\blocata|bailleur|copropri[ée]t[ée]|d[ée]cence|habitat|loyers?|h[ée]bergement|sans-abri/i,
      7,
    ],
  ],
  transport: [
    [
      /transports?|ferroviaire|sncf|autorout|routi[èe]re?|a[ée]rien|a[ée]roport|mobilit[ée]|v[ée]hicules?|permis de conduire|taxis?|vtc/i,
      7,
    ],
  ],
  digital: [
    [
      /num[ée]rique|intelligence artificielle|internet|en ligne|plateformes?|r[ée]seaux sociaux|cyber|t[ée]l[ée]communication|fibre|donn[ée]es personnelles/i,
      6,
    ],
  ],
  ecology: [
    [/climat|[ée]nergie|environnement|[ée]colog/i, 6],
    [
      /biodiversit|nucl[ée]aire|renouvelable|d[ée]chets|pesticide|pollution|artificialisation/i,
      5,
    ],
    [
      /\beau\b|for[êe]t|bruit|zones? à faibles [ée]missions|carbone|gaz|[ée]lectricit[ée]/i,
      4,
    ],
  ],
  agriculture: [
    [
      /agric|agricole|[ée]levage|[ée]leveur|paysan|viticul|vigne|apicul|filière apicole|exploitation agricole|terres agricoles|foncier agricole/i,
      7,
    ],
    [
      /p[êe]che|aquacul|souverainet[ée] alimentaire|alimentaire|alimentation/i,
      5,
    ],
  ],
  security: [
    [/narcotrafic|stup[ée]fiant|terroris|attentat|radicalis/i, 7],
    [/s[ée]curit[ée]/i, 3],
    [
      /police|gendarm|p[ée]nitentiaire|prison|d[ée]tention|r[ée]tention|d[ée]linqu|criminalit[ée]|avoirs saisis|mariages? (?:simul|forc)|mineurs.*r[ée]seaux sociaux|r[ée]seaux sociaux/i,
      5,
    ],
    [/justice|p[ée]nal|magistrat|proc[ée]dure|victimes?|violences?/i, 4],
  ],
  immigration: [
    [
      /immigration|[ée]trangers?|asile|nationalit[ée]|titres? de s[ée]jour|s[ée]jour des|schengen|fronti[èe]res?|mineurs isol[ée]s/i,
      8,
    ],
  ],
  education: [
    [
      /[ée]ducation|[ée]cole|scolaire|enseignement|universit|[ée]tudiant|recherche/i,
      5,
    ],
    [
      /culture|patrimoine|audiovisuel|presse|\bsport|jeux olympiques|olympi|jeunesse|biblioth[èe]que|spectacle/i,
      5,
    ],
  ],
  international: [
    [/d[ée]fense|militaire|arm[ée]es?\b|ukraine|conflit/i, 6],
    [
      /ratification|approbation de l'accord|trait[ée]|convention|accord entre|international|union europ[ée]enne|europ[ée]en/i,
      4,
    ],
  ],
  institutions: [
    [
      /constitution|constitutionnel|[ée]lectoral|[ée]lection|r[ée]f[ée]rendum|scrutin/i,
      6,
    ],
    [/parlement|assembl[ée]e nationale|d[ée]put[ée]s?|r[èe]glement/i, 4],
    [
      /collectivit|d[ée]centralis|commune|maire|[ée]lus?\b|mandat|statut|montagne|vote par correspondance|code noir|[ée]tat-civil/i,
      4,
    ],
    [
      /outre-mer|nouvelle-cal[ée]donie|mayotte|polyn[ée]sie|guadeloupe|martinique|r[ée]union|guyane/i,
      4,
    ],
    [/transparence de la vie publique|organique|loi organique/i, 3],
  ],
};

// Ordre de priorité en cas d'égalité de score.
const PRIORITY: ThemeId[] = [
  "economy",
  "health",
  "housing",
  "social",
  "transport",
  "digital",
  "security",
  "agriculture",
  "ecology",
  "immigration",
  "education",
  "international",
  "institutions",
];

/** Mentions de procédure sans rapport avec le sujet : retirées avant le calcul des scores. */
const BOILERPLATE =
  /,?\s*adopt[ée]e? par (?:le s[ée]nat|l'assembl[ée]e nationale)|\(texte de la commission mixte paritaire\)|\(seconde d[ée]lib[ée]ration\)/gi;

export function classifyByKeywords(
  raw: string,
): { themeId: ThemeId; score: number } | null {
  const text = raw.replace(BOILERPLATE, "");
  let best: { themeId: ThemeId; score: number } | null = null;
  for (const themeId of PRIORITY) {
    let score = 0;
    for (const [pattern, weight] of RULES[themeId]) {
      if (pattern.test(text)) score += weight;
    }
    if (score > 0 && (!best || score > best.score)) best = { themeId, score };
  }
  return best;
}
