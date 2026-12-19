import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

export function readJson<T>(file: string, fallback: T): T {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

export const toArray = <T>(v: T | T[] | null | undefined): T[] =>
  v == null ? [] : Array.isArray(v) ? v : [v];

export const sha256 = (x: string | Buffer): string =>
  crypto.createHash("sha256").update(x).digest("hex");

/** Écriture stable (clés triées, indentation fixe) : les diffs git restent lisibles. */
export function writeJson(file: string, data: unknown): void {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

export function log(step: string, message: string): void {
  console.log(`[${step}] ${message}`);
}
