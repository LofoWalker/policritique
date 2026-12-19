import path from "node:path";
import { buildVotes } from "./build";
import { PATHS } from "./config";
import { buildConvictions } from "./convictions/build";
import { buildCoherence } from "./matching/build";
import { classifyTexts } from "./classify";
import { fetchSources } from "./fetch";
import { readJson } from "./lib/io";
import { normalizeScrutins } from "./normalize";
import { writeReport } from "./report";
import { summarizeNewTexts } from "./summarize";

/**
 * Enchaîne les étapes du pipeline des votes.
 *   npm run pipeline                → tout (récupération seulement si la source a changé)
 *   npm run pipeline -- --force     → force le téléchargement
 *   npm run pipeline -- --offline   → saute le téléchargement, retraite le brut déjà présent
 *
 * Les résumés des nouveaux textes sont générés par l'API Claude si ANTHROPIC_API_KEY est définie
 * (sinon l'étape est ignorée et la liste des textes à résumer est écrite dans pipeline/work).
 */
async function main() {
  const args = new Set(process.argv.slice(2));
  const published = readJson<{ scrutinsInStore?: number }>(
    path.join(PATHS.generated, "meta.json"),
    {},
  ).scrutinsInStore;
  if (!args.has("--offline")) await fetchSources(args.has("--force"));
  const normalized = normalizeScrutins();
  const classified = classifyTexts();
  const { created, pending } = await summarizeNewTexts();
  buildVotes();
  buildConvictions();
  buildCoherence();

  writeReport({
    scrutinsAdded: normalized.total - (published ?? 0),
    scrutinsTotal: normalized.total,
    textsClassified: classified.created,
    textsWithoutTheme: classified.unclassified,
    summariesCreated: created,
    summariesPending: pending,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
