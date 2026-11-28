import fs from "node:fs";
import path from "node:path";
import { THEMES } from "../../lib/data/themes";
import { PATHS } from "../config";
import { log, readJson, writeJson } from "../lib/io";
import type { Measure } from "./lfi";

/**
 * Assemble le programme analysé d'un parti : mesures extraites (pipeline/work) +
 * classement par thème (data/curated/programs) → data/generated/programs/<parti>.json.
 *
 *   npm run programs:build
 */
const THEME_LIST = THEMES.map((t) => t.id);
type Theme = string;

export type ProgramMeasure = {
  id: string;
  theme: Theme | "other";
  chapter: number;
  section: number;
  sectionTitle: string;
  sectionIntro: string;
  key: boolean;
  text: string;
  sourceUrl: string;
  archiveUrl: string;
};

export type PartyProgram = {
  partyId: string;
  edition: string;
  announcedMeasures: number;
  extractedMeasures: number;
  /** Sections du programme introuvables dans les copies archivées (mesures non lues). */
  note: string;
  classification: {
    method: string;
    model: string;
    classifiedAt: string;
    reviewed: boolean;
  };
  counts: Record<Theme | "other", number>;
  measures: ProgramMeasure[];
};

type MeasuresFile = {
  partyId: string;
  edition: string;
  announcedMeasures: number;
  measures: Measure[];
};
type ThemesFile = {
  method: string;
  model: string;
  classifiedAt: string;
  reviewed: boolean;
  themes: Record<string, Theme | "other">;
};

export function buildProgram(partyId: string): void {
  const measuresFile = path.join(
    PATHS.work,
    "programs",
    `${partyId}-measures.json`,
  );
  if (!fs.existsSync(measuresFile)) {
    throw new Error(
      `Mesures absentes (${measuresFile}) : lancer d'abord « npm run programs:lfi »`,
    );
  }
  const src = readJson<MeasuresFile>(measuresFile, null as never);
  const themesFile = path.join(
    process.cwd(),
    "data/curated/programs",
    `${partyId}.themes.json`,
  );
  const cls = readJson<ThemesFile>(themesFile, null as never);

  const errors: string[] = [];
  const counts = Object.fromEntries(
    [...THEME_LIST, "other"].map((t) => [t, 0]),
  ) as PartyProgram["counts"];
  const measures: ProgramMeasure[] = src.measures.map((m) => {
    const theme = cls.themes[m.id];
    if (!theme || ![...THEME_LIST, "other"].includes(theme)) {
      errors.push(`${m.id} : thème absent ou invalide (${theme})`);
    } else {
      counts[theme]++;
    }
    return {
      id: m.id,
      theme: theme ?? "other",
      chapter: m.chapter,
      section: m.section,
      sectionTitle: m.sectionTitle,
      sectionIntro: m.sectionIntro,
      key: m.key,
      text: m.text,
      sourceUrl: m.sourceUrl,
      archiveUrl: m.archiveUrl,
    };
  });
  const orphans = Object.keys(cls.themes).filter(
    (id) => !src.measures.some((m) => m.id === id),
  );
  if (orphans.length)
    errors.push(
      `${orphans.length} classements sans mesure correspondante (ex. ${orphans[0]})`,
    );
  if (errors.length) {
    console.error(
      [
        "Programme invalide :",
        ...errors.slice(0, 10).map((e) => `  - ${e}`),
      ].join("\n"),
    );
    process.exit(1);
  }

  const out: PartyProgram = {
    partyId,
    edition: src.edition,
    announcedMeasures: src.announcedMeasures,
    extractedMeasures: measures.length,
    note:
      measures.length < src.announcedMeasures
        ? `${measures.length} des ${src.announcedMeasures} mesures annoncées ont pu être lues : certaines sections ne figurent pas dans les copies archivées du site du parti.`
        : `Les ${measures.length} mesures du programme ont été lues.`,
    classification: {
      method: cls.method,
      model: cls.model,
      classifiedAt: cls.classifiedAt,
      reviewed: cls.reviewed,
    },
    counts,
    measures,
  };
  writeJson(path.join(PATHS.generated, "programs", `${partyId}.json`), out);
  log(
    "programs",
    `${partyId} : ${measures.length} mesures, ${JSON.stringify(counts)}`,
  );
}

if (process.argv[1]?.endsWith("programs/build.ts")) {
  buildProgram(process.argv[2] ?? "la-france-insoumise");
}
