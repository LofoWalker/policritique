import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { PATHS } from "./config";
import { log, readJson, writeJson } from "./lib/io";
import { textKey } from "./lib/scrutin-text";
import { readStore, type ScrutinStore } from "./normalize";

type SummaryEntry = {
  summary: string;
  /** « llm-assisted » : rédigé par un modèle ; « manual » : écrit ou corrigé à la main. */
  method: "llm-assisted" | "manual";
  model?: string;
  generatedAt?: string;
  /** Faux tant qu'un humain n'a pas relu le résumé. */
  reviewed?: boolean;
};

const SUMMARIES_FILE = path.join(PATHS.overrides, "summaries.json");
export const readSummaries = (): Record<string, SummaryEntry> =>
  readJson<Record<string, SummaryEntry>>(SUMMARIES_FILE, {});
const TODO_FILE = path.join(PATHS.work, "summaries-todo.json");

const MODEL = "claude-opus-5-5";
const BATCH_SIZE = 20;
const MAX_WORDS = 40;
/** Garde-fou de coût : nombre maximal de résumés générés par exécution. */
const DEFAULT_LIMIT = 80;

const SYSTEM_PROMPT = `Tu rédiges des résumés en français simple de textes législatifs français, pour un site grand public qui montre comment les groupes parlementaires ont voté.

Pour chaque texte, tu reçois une clé et l'intitulé officiel. Règles strictes :
- 1 à 2 phrases courtes, ${MAX_WORDS} mots maximum, en français courant, pour quelqu'un sans aucune connaissance juridique.
- Dis ce que le texte VISE à faire, en t'appuyant UNIQUEMENT sur ce que l'intitulé dit explicitement. N'invente aucun détail, mesure, chiffre, conséquence ni date absents de l'intitulé. Si l'intitulé est vague, reste vague.
- Pas de jargon : explique les sigles et termes techniques.
- Ton neutre et factuel : aucun jugement, aucun adjectif valorisant ou dépréciatif, aucun parti pris politique.
- Commence directement par ce que le texte fait (« Crée… », « Vise à… », « Veut… »), sans écrire « proposition de loi » ni « projet de loi ». Ne cite jamais de nom de député.
- Ignore les mentions de procédure (« texte de la commission mixte paritaire », « adoptée par le Sénat »).
- Pour une résolution (texte non contraignant), précise que c'est une demande ou une prise de position, sans effet de loi.`;

const Output = z.object({
  summaries: z.array(z.object({ key: z.string(), summary: z.string() })),
});

/** Textes dont le site affiche un résumé : ceux qui ont un vote sur l'ensemble (les motions ont une explication fixe). */
function textsNeedingSummary(
  store: ScrutinStore,
  summaries: Record<string, SummaryEntry>,
): { key: string; title: string }[] {
  const wanted = new Map<string, string>();
  for (const s of Object.values(store.scrutins)) {
    if (s.kind === "ensemble" && s.textName)
      wanted.set(textKey(s.textName), s.textName);
  }
  return [...wanted]
    .filter(([key]) => !summaries[key])
    .map(([key, title]) => ({ key, title }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

/** Rejette un résumé vide ou trop long : mieux vaut aucun résumé qu'un mauvais. */
function isAcceptable(summary: string): boolean {
  const words = summary.trim().split(/\s+/).filter(Boolean).length;
  return words > 0 && words <= MAX_WORDS + 5;
}

export type NewSummary = { key: string; title: string; summary: string };

export async function summarizeNewTexts(
  limit = DEFAULT_LIMIT,
): Promise<{ created: NewSummary[]; pending: number }> {
  const store = readStore();
  const summaries = readSummaries();
  const pending = textsNeedingSummary(store, summaries);
  writeJson(TODO_FILE, pending);

  const created: NewSummary[] = [];
  if (pending.length === 0) {
    log("summarize", "tous les textes ont un résumé");
    return { created, pending: 0 };
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    log(
      "summarize",
      `${pending.length} textes sans résumé, ANTHROPIC_API_KEY absente : étape ignorée (liste dans ${path.relative(process.cwd(), TODO_FILE)})`,
    );
    return { created, pending: pending.length };
  }

  const client = new Anthropic();
  const todo = pending.slice(0, limit);
  if (pending.length > todo.length) {
    log(
      "summarize",
      `${pending.length} textes à résumer, limités à ${todo.length} par exécution`,
    );
  }

  let rejected = 0;
  for (let i = 0; i < todo.length; i += BATCH_SIZE) {
    const batch = todo.slice(i, i + BATCH_SIZE);
    try {
      const response = await client.messages.parse({
        model: MODEL,
        max_tokens: 4000,
        system: SYSTEM_PROMPT,
        output_config: { effort: "low", format: zodOutputFormat(Output) },
        messages: [{ role: "user", content: JSON.stringify(batch) }],
      });
      if (response.stop_reason === "refusal" || !response.parsed_output) {
        log(
          "summarize",
          `lot ${i / BATCH_SIZE + 1} : réponse refusée ou illisible, ignoré`,
        );
        rejected += batch.length;
        continue;
      }
      const asked = new Map(batch.map((b) => [b.key, b.title]));
      for (const { key, summary } of response.parsed_output.summaries) {
        if (!asked.has(key) || !isAcceptable(summary)) {
          rejected++;
          continue;
        }
        summaries[key] = {
          summary: summary.trim(),
          method: "llm-assisted",
          model: MODEL,
          generatedAt: new Date().toISOString(),
          reviewed: false,
        };
        created.push({ key, title: asked.get(key)!, summary: summary.trim() });
      }
      // Sauvegarde à chaque lot : une panne en cours de route ne perd rien.
      writeJson(SUMMARIES_FILE, sortKeys(summaries));
    } catch (error) {
      if (error instanceof Anthropic.RateLimitError) {
        log(
          "summarize",
          "limite de débit atteinte : arrêt, le reste sera traité à la prochaine exécution",
        );
        break;
      }
      if (error instanceof Anthropic.AuthenticationError) {
        throw new Error("ANTHROPIC_API_KEY invalide ou sans droits");
      }
      if (error instanceof Anthropic.APIError) {
        log(
          "summarize",
          `lot ${i / BATCH_SIZE + 1} : erreur API ${error.status}, ignoré`,
        );
        rejected += batch.length;
        continue;
      }
      throw error;
    }
  }
  log(
    "summarize",
    `${created.length} résumés écrits, ${rejected} rejetés ou ignorés`,
  );
  return { created, pending: pending.filter((p) => !summaries[p.key]).length };
}

function sortKeys<T>(obj: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)),
  );
}
