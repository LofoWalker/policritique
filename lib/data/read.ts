import fs from "node:fs";

// Cache invalidé par la date de modification : un nouveau `npm run pipeline` est pris en compte sans redémarrer le serveur.
const cache = new Map<string, { mtimeMs: number; data: unknown }>();

export function readCachedJson<T>(file: string): T | null {
  if (!fs.existsSync(file)) return null;
  const { mtimeMs } = fs.statSync(file);
  const cached = cache.get(file);
  if (cached && cached.mtimeMs === mtimeMs) return cached.data as T;
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as T;
  cache.set(file, { mtimeMs, data });
  return data;
}
