export type ScrutinKind =
  | "amendement"
  | "sous-amendement"
  | "article"
  | "ensemble"
  | "motion"
  | "autre";

export function kindOf(title: string): ScrutinKind {
  const t = title.toLowerCase();
  if (t.startsWith("le sous-amendement")) return "sous-amendement";
  if (t.startsWith("l'amendement") || t.startsWith("les amendements"))
    return "amendement";
  if (t.startsWith("l'article")) return "article";
  if (t.startsWith("l'ensemble")) return "ensemble";
  if (t.startsWith("la motion")) return "motion";
  return "autre";
}

const TEXT_START =
  /(projet de loi|proposition de loi|proposition de résolution|projet de résolution|proposition de résolution européenne)/i;
// « (première lecture) », « (nouvelle lecture) », « (lecture définitive) »…
const READING_SUFFIX = /\s*\((?:[^()]*lecture[^()]*)\)\s*\.?\s*$/i;

/**
 * Nom du texte législatif visé par un scrutin, sans la mention de lecture.
 * null pour les scrutins qui ne portent pas sur un texte (motions, demandes…).
 */
export function textNameOf(title: string): string | null {
  const m = TEXT_START.exec(title);
  if (!m) return null;
  return title
    .slice(m.index)
    .replace(READING_SUFFIX, "")
    .replace(/\.$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

/** Clé de regroupement stable : minuscules, sans accents ni ponctuation. */
export function textKey(name: string): string {
  return fold(name)
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
