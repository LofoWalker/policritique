import fs from "node:fs";
import path from "node:path";
import { PATHS } from "../config";
import { ensureDir, readJson, writeJson } from "../lib/io";
import { fold, textKey } from "../lib/scrutin-text";
import { readStore } from "../normalize";
import { AMENDMENTS_FILE, type AmendmentInfo } from "./amendments";
import type { Candidate, CandidatesBatch } from "./schema";

const MAX_TEXTS = 12;
const MAX_AMENDMENTS = 20;
const MIN_AMENDMENT_OVERLAP = 2;
const BATCH_SIZE = 5;
const THEME_BONUS = 2;

const READING_SUFFIX =
  /\s*\((?:seconde délibération|texte de la commission mixte paritaire)\)\s*$/i;

const STOPWORDS = new Set(
  "pour dans avec sans plus tous toutes leur leurs nous vous cette ces sont etre avoir faire mettre creer chaque entre apres avant contre sous mieux renforcer permettre visant relatif relative portant diverses dispositions projet proposition texte commission mixte paritaire lecture article ensemble france francais francaise national nationale amendement present objet vise alinea".split(
    " ",
  ),
);

type Measure = {
  id: string;
  theme: string;
  text: string;
  sectionTitle?: string;
  key?: boolean;
};

type Unit = Omit<Candidate, "id"> & {
  theme: string | null;
  stems: Set<string>;
};

const stemsOf = (s: string) =>
  new Set(
    fold(s)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w))
      .map((w) => w.slice(0, 6)),
  );

const shorten = (s: string, max: number) =>
  s.length > max ? `${s.slice(0, max - 1)}…` : s;

export const baseTextName = (name: string) => name.replace(READING_SUFFIX, "");

function readUnits(): { texts: Unit[]; amendments: Unit[] } {
  const summaries = readJson<Record<string, { summary: string }>>(
    path.join(PATHS.overrides, "summaries.json"),
    {},
  );
  const themes = readJson<Record<string, { themeId: string | null }>>(
    path.join(PATHS.generated, "text-themes.json"),
    {},
  );
  const groups = new Map(
    readJson<{ groups: { id: string; abbreviation: string }[] }>(
      path.join(PATHS.generated, "meta.json"),
      { groups: [] },
    ).groups.map((g) => [g.id, g.abbreviation]),
  );
  const amendmentInfo = readJson<Record<string, AmendmentInfo>>(
    AMENDMENTS_FILE,
    {},
  );

  const texts = new Map<string, Unit>();
  const amendments: Unit[] = [];
  for (const s of Object.values(readStore().scrutins)) {
    if (!s.textName) continue;
    const key = textKey(s.textName);
    const base = baseTextName(s.textName);
    const baseKey = textKey(base);
    const summary = summaries[key]?.summary ?? null;
    const theme = themes[key]?.themeId ?? null;
    const known = texts.get(baseKey);
    if (!known)
      texts.set(baseKey, {
        kind: "text",
        ref: baseKey,
        label: base,
        summary,
        theme,
        stems: stemsOf(`${base} ${summary ?? ""}`),
      });
    else if (!known.summary && summary) {
      known.summary = summary;
      known.stems = stemsOf(`${base} ${summary}`);
    }
    const info = amendmentInfo[s.id];
    if (info) {
      const author = info.authorGroup
        ? (groups.get(info.authorGroup) ?? "?")
        : "?";
      amendments.push({
        kind: "amendment",
        ref: s.id,
        label: `Amendement n° ${info.numbers.join(", ")} (${author}) - ${shorten(base, 70)}`,
        summary: shorten(info.summary, 250),
        theme,
        stems: stemsOf(info.summary),
      });
    }
  }
  return { texts: [...texts.values()], amendments };
}

function top(
  measureStems: Set<string>,
  theme: string,
  units: Unit[],
  max: number,
  minOverlap: number,
) {
  return units
    .map((u) => {
      let overlap = 0;
      for (const s of measureStems) if (u.stems.has(s)) overlap++;
      return {
        u,
        overlap,
        score: overlap + (u.theme === theme ? THEME_BONUS : 0),
      };
    })
    .filter((c) => c.score > 0 && c.overlap >= minOverlap)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map(({ u }) => u);
}

function prototypeOrder(measures: Measure[]): Measure[] {
  const byTheme = new Map<string, Measure[]>();
  for (const m of [...measures].sort(
    (a, b) => Number(!!b.key) - Number(!!a.key),
  ))
    byTheme.set(m.theme, [...(byTheme.get(m.theme) ?? []), m]);
  const queues = [...byTheme.values()];
  const out: Measure[] = [];
  while (queues.some((q) => q.length))
    for (const q of queues) if (q.length) out.push(q.shift()!);
  return out;
}

export function screenMarkdown(batch: CandidatesBatch): string {
  return batch.measures
    .map((m) =>
      [
        `## ${m.measureId}`,
        `Mesure : ${m.text}`,
        `Contexte : ${m.context}`,
        ...m.candidates.map(
          (c) => `- ${c.id} | ${c.label}${c.summary ? ` | ${c.summary}` : ""}`,
        ),
      ].join("\n"),
    )
    .join("\n\n");
}

function main() {
  const [party, ...rest] = process.argv.slice(2);
  if (!party) throw new Error("usage: candidates.ts <party> [--limit N]");
  const limitAt = rest.indexOf("--limit");
  const limit = limitAt >= 0 ? Number(rest[limitAt + 1]) : Infinity;

  const program = readJson<{ measures: Measure[] } | null>(
    path.join(PATHS.generated, "programs", `${party}.json`),
    null,
  );
  if (!program) throw new Error(`no generated programme for ${party}`);

  const { texts, amendments } = readUnits();
  const measures = prototypeOrder(program.measures).slice(0, limit);
  const dir = path.join(PATHS.work, "matching", party);
  fs.rmSync(dir, { recursive: true, force: true });
  ensureDir(path.join(dir, "screen"));

  for (let i = 0; i < measures.length; i += BATCH_SIZE) {
    const batch = String(i / BATCH_SIZE + 1).padStart(3, "0");
    const file: CandidatesBatch = {
      party,
      batch,
      measures: measures.slice(i, i + BATCH_SIZE).map((m) => {
        const stems = stemsOf(`${m.text} ${m.sectionTitle ?? ""}`);
        const units = [
          ...top(stems, m.theme, texts, MAX_TEXTS, 0),
          ...top(
            stems,
            m.theme,
            amendments,
            MAX_AMENDMENTS,
            MIN_AMENDMENT_OVERLAP,
          ),
        ];
        return {
          measureId: m.id,
          theme: m.theme,
          text: m.text,
          context: m.sectionTitle ?? "",
          candidates: units.map((u, n) => ({
            id: `c${n + 1}`,
            kind: u.kind,
            ref: u.ref,
            label: u.label,
            summary: u.summary,
          })),
        };
      }),
    };
    writeJson(path.join(dir, "candidates", `${batch}.json`), file);
    fs.writeFileSync(
      path.join(dir, "screen", `${batch}.md`),
      screenMarkdown(file),
    );
  }
  console.log(
    `${measures.length} measures, ${texts.length} texts, ${amendments.length} amendments -> ${dir}`,
  );
}

if (process.argv[1]?.endsWith("candidates.ts")) main();
