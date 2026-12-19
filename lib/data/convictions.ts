import path from "node:path";
import type { PartyConvictions as GeneratedConvictions } from "@/pipeline/convictions/build";
import { readCachedJson } from "@/lib/data/read";

/** Lecture des condamnations validées par `npm run convictions` (serveur uniquement). */

const DIR = path.join(process.cwd(), "data/generated/convictions");

export function readConvictions(partyId: string): GeneratedConvictions {
  const file = path.join(DIR, `${partyId}.json`);
  const data = readCachedJson<GeneratedConvictions>(file);
  if (!data) {
    throw new Error(
      `Condamnations absentes pour « ${partyId} » (${file}). Lancer : npm run convictions`,
    );
  }
  return data;
}
