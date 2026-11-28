import fs from "node:fs";
import path from "node:path";
import type { PartyConvictions as GeneratedConvictions } from "@/pipeline/convictions/build";

/** Lecture des condamnations validées par `npm run convictions` (serveur uniquement). */

const DIR = path.join(process.cwd(), "data/generated/convictions");
const cache = new Map<
  string,
  { mtimeMs: number; data: GeneratedConvictions }
>();

export function readConvictions(partyId: string): GeneratedConvictions {
  const file = path.join(DIR, `${partyId}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(
      `Condamnations absentes pour « ${partyId} » (${file}). Lancer : npm run convictions`,
    );
  }
  const { mtimeMs } = fs.statSync(file);
  const cached = cache.get(partyId);
  if (cached && cached.mtimeMs === mtimeMs) return cached.data;
  const data = JSON.parse(
    fs.readFileSync(file, "utf8"),
  ) as GeneratedConvictions;
  // Garde-fou : un site de production ne publie jamais une entrée dont verifiedBy est un
  // marqueur « [à valider] ». En développement, elles s'affichent pour pouvoir être relues.
  if (process.env.NODE_ENV === "production") {
    const unreviewed = data.records.filter((r) => r.verifiedBy.startsWith("["));
    if (unreviewed.length > 0) {
      throw new Error(
        `Condamnations non relues dans ${partyId}.json (${unreviewed.map((r) => r.id).join(", ")}) : remplacer verifiedBy avant tout build de production.`,
      );
    }
  }
  cache.set(partyId, { mtimeMs, data });
  return data;
}
