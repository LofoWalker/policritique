import path from "node:path";
import { PATHS } from "./config";
import { log, readJson, writeJson } from "./lib/io";
import { classifyByKeywords, type ThemeId } from "./lib/keywords";
import { textKey } from "./lib/scrutin-text";
import { readStore } from "./normalize";

type ClassificationMethod = "keywords" | "llm" | "manual";

type TextTheme = {
  name: string;
  themeId: ThemeId | null;
  method: ClassificationMethod;
  scrutins: number;
};

export type TextThemes = Record<string, TextTheme>;

export const TEXT_THEMES_FILE = path.join(PATHS.generated, "text-themes.json");
const OVERRIDES_FILE = path.join(PATHS.overrides, "themes.json");

/**
 * Classe chaque texte législatif (et non chaque scrutin : un texte regroupe des
 * centaines d'amendements). Priorité : manuel > llm > mots-clés. Un classement
 * déjà fait par un LLM ou à la main n'est jamais écrasé par les mots-clés.
 */
export type NewClassification = {
  name: string;
  themeId: ThemeId | null;
  method: ClassificationMethod;
};

export function classifyTexts(): {
  texts: number;
  unclassified: number;
  created: NewClassification[];
} {
  const store = readStore();
  const previous = readJson<TextThemes>(TEXT_THEMES_FILE, {});
  const overrides = readJson<Record<string, ThemeId>>(OVERRIDES_FILE, {});

  const names = new Map<string, { name: string; scrutins: number }>();
  for (const s of Object.values(store.scrutins)) {
    if (!s.textName) continue;
    const key = textKey(s.textName);
    const entry = names.get(key) ?? { name: s.textName, scrutins: 0 };
    entry.scrutins++;
    names.set(key, entry);
  }

  const result: TextThemes = {};
  const created: NewClassification[] = [];
  for (const [key, { name, scrutins }] of [...names].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const manual = overrides[key];
    const prev = previous[key];
    if (manual) {
      result[key] = { name, themeId: manual, method: "manual", scrutins };
    } else if (prev && (prev.method === "llm" || prev.method === "manual")) {
      result[key] = { ...prev, name, scrutins };
    } else {
      const hit = classifyByKeywords(name);
      result[key] = {
        name,
        themeId: hit?.themeId ?? null,
        method: "keywords",
        scrutins,
      };
    }
    if (!prev)
      created.push({
        name: result[key].name,
        themeId: result[key].themeId,
        method: result[key].method,
      });
  }

  writeJson(TEXT_THEMES_FILE, result);
  const unclassified = Object.values(result).filter((t) => !t.themeId).length;
  log("classify", `${names.size} textes classés, ${unclassified} sans thème`);
  return { texts: names.size, unclassified, created };
}
