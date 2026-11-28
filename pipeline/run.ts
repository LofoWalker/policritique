import { buildVotes } from "./build";
import { buildConvictions } from "./convictions/build";
import { classifyTexts } from "./classify";
import { fetchSources } from "./fetch";
import { normalizeScrutins } from "./normalize";
import { writeReport } from "./report";
import {
  summarizeNewTexts,
  textsNeedingSummary,
  SUMMARIES_FILE,
  type SummaryEntry,
} from "./summarize";
import { STORE_FILE, type ScrutinStore } from "./normalize";
import { readJson } from "./lib/io";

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
  if (!args.has("--offline")) await fetchSources(args.has("--force"));
  const normalized = normalizeScrutins();
  const classified = classifyTexts();
  const created = await summarizeNewTexts();
  buildVotes();
  buildConvictions();

  const store = readJson<ScrutinStore>(STORE_FILE, {
    version: 1,
    scrutins: {},
  });
  const summaries = readJson<Record<string, SummaryEntry>>(SUMMARIES_FILE, {});
  writeReport({
    scrutinsAdded: normalized.added,
    scrutinsTotal: normalized.total,
    textsClassified: classified.created,
    textsWithoutTheme: classified.unclassified,
    summariesCreated: created,
    summariesPending: textsNeedingSummary(store, summaries).length,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
