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
  cache.set(partyId, { mtimeMs, data });
  return data;
}
