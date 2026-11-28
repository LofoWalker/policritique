import fs from "node:fs";
import path from "node:path";
import type { PartyVotes } from "@/pipeline/build";

/** Lecture des données de votes produites par `npm run pipeline` (serveur uniquement). */

const DIR = path.join(process.cwd(), "data/generated");
// Cache invalidé par la date de modification : un nouveau `npm run pipeline` est pris en compte sans redémarrer le serveur.
const cache = new Map<string, { mtimeMs: number; data: PartyVotes }>();

export function readPartyVotes(partyId: string): PartyVotes {
  const file = path.join(DIR, "votes", `${partyId}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(
      `Données de votes absentes pour « ${partyId} » (${file}). Lancer : npm run pipeline`,
    );
  }
  const { mtimeMs } = fs.statSync(file);
  const cached = cache.get(partyId);
  if (cached && cached.mtimeMs === mtimeMs) return cached.data;
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as PartyVotes;
  cache.set(partyId, { mtimeMs, data });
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
  if (!fs.existsSync(file)) {
    throw new Error(
      `Métadonnées absentes (${file}). Lancer : npm run pipeline`,
    );
  }
  return JSON.parse(fs.readFileSync(file, "utf8")) as VotesMeta;
}
