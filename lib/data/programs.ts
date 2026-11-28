import fs from "node:fs";
import path from "node:path";
import type { PartyProgram } from "@/pipeline/programs/build";

/** Programmes analysés par `npm run programs:build` (serveur uniquement). Absent : null. */
const DIR = path.join(process.cwd(), "data/generated/programs");
const cache = new Map<string, { mtimeMs: number; data: PartyProgram }>();

export function readProgram(partyId: string): PartyProgram | null {
  const file = path.join(DIR, `${partyId}.json`);
  if (!fs.existsSync(file)) return null;
  const { mtimeMs } = fs.statSync(file);
  const cached = cache.get(partyId);
  if (cached && cached.mtimeMs === mtimeMs) return cached.data;
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as PartyProgram;
  cache.set(partyId, { mtimeMs, data });
  return data;
}
