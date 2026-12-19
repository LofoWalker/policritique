import path from "node:path";
import type { PartyProgram } from "@/pipeline/programs/build";
import { readCachedJson } from "@/lib/data/read";

/** Programmes analysés par `npm run programs:build` (serveur uniquement). Absent : null. */
const DIR = path.join(process.cwd(), "data/generated/programs");

export function readProgram(partyId: string): PartyProgram | null {
  return readCachedJson<PartyProgram>(path.join(DIR, `${partyId}.json`));
}
