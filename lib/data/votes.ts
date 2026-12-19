import path from "node:path";
import type { PartyVotes } from "@/pipeline/build";
import { readCachedJson } from "@/lib/data/read";

/** Lecture des données de votes produites par `npm run pipeline` (serveur uniquement). */

const DIR = path.join(process.cwd(), "data/generated");

export function readPartyVotes(partyId: string): PartyVotes {
  const file = path.join(DIR, "votes", `${partyId}.json`);
  const data = readCachedJson<PartyVotes>(file);
  if (!data) {
    throw new Error(
      `Données de votes absentes pour « ${partyId} » (${file}). Lancer : npm run pipeline`,
    );
  }
  return data;
}

export type VotesMeta = {
  generatedAt: string;
  legislature: number;
  period: { from: string; to: string };
  scrutinsInStore: number;
};

export function readVotesMeta(): VotesMeta {
  const file = path.join(DIR, "meta.json");
  const meta = readCachedJson<VotesMeta>(file);
  if (!meta) {
    throw new Error(
      `Métadonnées absentes (${file}). Lancer : npm run pipeline`,
    );
  }
  const { generatedAt, legislature, period, scrutinsInStore } = meta;
  return { generatedAt, legislature, period, scrutinsInStore };
}
