import path from "node:path";
import type { PartyCoherence } from "@/pipeline/matching/build";
import { readCachedJson } from "@/lib/data/read";

const DIR = path.join(process.cwd(), "data/generated/coherence");

export function readCoherence(partyId: string): PartyCoherence | null {
  return readCachedJson<PartyCoherence>(path.join(DIR, `${partyId}.json`));
}
