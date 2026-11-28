import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PATHS } from "../config";
import { ensureDir, log, readJson, writeJson } from "../lib/io";
import { fetchSnapshot, listSnapshots, type Snapshot } from "./archive";

/**
 * Programme de La France insoumise : « L'Avenir en commun », édition 2025
 * (la nouvelle édition 2027 n'est pas encore lisible en ligne). Le site officiel a retiré
 * ses pages pendant la réactualisation ; on utilise les copies de l'Internet Archive.
 *
 *   npm run programs:lfi              télécharge les copies puis extrait les mesures
 *   npm run programs:lfi -- --offline réextrait depuis les pages déjà téléchargées
 */
const PREFIX = "melenchon2027.fr/programme2025/livre/";
const PARTY_ID = "la-france-insoumise";
const RAW_DIR = path.join(PATHS.raw, "programs", PARTY_ID);
export const MEASURES_FILE = path.join(
  PATHS.work,
  "programs",
  `${PARTY_ID}-measures.json`,
);

export type Measure = {
  id: string;
  chapter: number;
  section: number;
  sectionTitle: string;
  /** Texte d'introduction de la section, mot pour mot. */
  sectionIntro: string;
  /** Mesure phare de sa section (« mesure-cle » dans la page). */
  key: boolean;
  text: string;
  /** Adresse d'origine sur le site du parti. */
  sourceUrl: string;
  /** Copie consultable aujourd'hui. */
  archiveUrl: string;
};

type PageMeta = {
  key: string;
  sourceUrl: string;
  archiveUrl: string;
  sha256: string;
  measures: number;
  title: string;
};

const entities: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#039;": "'",
  "&nbsp;": " ",
  "&rsquo;": "’",
  "&laquo;": "«",
  "&raquo;": "»",
};
const clean = (s: string) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&[a-z]+;/gi, (m) => entities[m] ?? m)
    .replace(/\s+/g, " ")
    .trim();

/**
 * Titre de section et mesures. Dans les pages, chaque mesure est un bloc
 * `<div class="mesure">` ou `<div class="mesure-cle">` (mesure phare).
 */
export function parseSection(html: string): {
  title: string;
  intro: string;
  measures: { text: string; key: boolean }[];
} | null {
  const main = /<main[\s\S]*?<\/main>/i.exec(html)?.[0];
  if (!main) return null;
  const title = clean(/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(main)?.[1] ?? "");
  // L'introduction est le paragraphe en italique placé avant les mesures.
  const intro = clean(
    /<section class="contenu">\s*<p>([\s\S]*?)<\/p>/i.exec(main)?.[1] ?? "",
  );
  const measures = [
    ...main.matchAll(
      /<div class="(mesure-cle|mesure)"[^>]*>([\s\S]*?)<\/div>/gi,
    ),
  ]
    .map((m) => ({ text: clean(m[2]), key: m[1] === "mesure-cle" }))
    .filter((m) => m.text.length > 10);
  return { title, intro, measures };
}

const SECTION_URL = /\/programme2025\/livre\/chapitre(\d+)\/s(\d+)\/?$/;
const sortKeys = (a: string, b: string) => {
  const [ac, as] = a.slice(1).split("-s").map(Number);
  const [bc, bs] = b.slice(1).split("-s").map(Number);
  return ac - bc || as - bs;
};

async function downloadPages(): Promise<PageMeta[]> {
  const all = await listSnapshots(PREFIX);
  // Une copie par page (la plus récente), adresses avec ou sans « / » final fusionnées.
  const byKey = new Map<string, Snapshot>();
  for (const s of all) {
    const m = SECTION_URL.exec(s.original.replace(/^https?:\/\/[^/]+/, ""));
    if (!m) continue;
    const key = `c${Number(m[1])}-s${Number(m[2])}`;
    const prev = byKey.get(key);
    if (!prev || s.timestamp > prev.timestamp) {
      byKey.set(key, {
        ...s,
        original: `https://melenchon2027.fr/programme2025/livre/chapitre${m[1]}/s${m[2]}/`,
      });
    }
  }
  const keys = [...byKey.keys()].sort(sortKeys);
  log("programs", `${keys.length} sections archivées à télécharger`);
  const pages: PageMeta[] = [];
  for (const key of keys) {
    const snap = byKey.get(key)!;
    const { html, archiveUrl } = await fetchSnapshot(snap);
    fs.writeFileSync(path.join(RAW_DIR, `${key}.html`), html);
    pages.push({
      key,
      sourceUrl: snap.original,
      archiveUrl,
      sha256: crypto.createHash("sha256").update(html).digest("hex"),
      measures: 0,
      title: "",
    });
  }
  return pages;
}

export async function fetchLfiProgram(offline = false): Promise<void> {
  ensureDir(RAW_DIR);
  const pages: PageMeta[] = offline
    ? readJson<{ pages: PageMeta[] }>(MEASURES_FILE, { pages: [] }).pages
    : await downloadPages();
  if (pages.length === 0)
    throw new Error("Aucune page : lancer sans --offline d'abord.");

  const measures: Measure[] = [];
  for (const page of pages) {
    const html = fs.readFileSync(
      path.join(RAW_DIR, `${page.key}.html`),
      "utf8",
    );
    const parsed = parseSection(html);
    if (!parsed) {
      log("programs", `${page.key} : contenu principal introuvable, ignoré`);
      continue;
    }
    const [chapter, section] = page.key.slice(1).split("-s").map(Number);
    parsed.measures.forEach((m, i) =>
      measures.push({
        id: `lfi-c${chapter}-s${section}-${String(i + 1).padStart(2, "0")}`,
        chapter,
        section,
        sectionTitle: parsed.title,
        sectionIntro: parsed.intro,
        key: m.key,
        text: m.text,
        sourceUrl: page.sourceUrl,
        archiveUrl: page.archiveUrl,
      }),
    );
    page.measures = parsed.measures.length;
    page.title = parsed.title;
  }
  writeJson(MEASURES_FILE, {
    partyId: PARTY_ID,
    edition: "L'Avenir en commun, édition 2025",
    announcedMeasures: 831,
    pages,
    measures,
  });
  log(
    "programs",
    `${measures.length} mesures extraites de ${pages.length} sections`,
  );
}

if (process.argv[1]?.endsWith("programs/lfi.ts")) {
  fetchLfiProgram(process.argv.includes("--offline")).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
