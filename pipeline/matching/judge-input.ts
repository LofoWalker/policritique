import fs from "node:fs";
import path from "node:path";
import { PATHS } from "../config";
import { ensureDir } from "../lib/io";
import { screenMarkdown } from "./candidates";
import { CandidatesBatchSchema, ScreenedBatchSchema } from "./schema";

const [party, batch] = process.argv.slice(2);
if (!party || !batch) throw new Error("usage: judge-input.ts <party> <batch>");
const dir = path.join(PATHS.work, "matching", party);
const read = (sub: string) =>
  JSON.parse(fs.readFileSync(path.join(dir, sub, `${batch}.json`), "utf8"));

const candidates = CandidatesBatchSchema.parse(read("candidates"));
const related = new Map(
  ScreenedBatchSchema.parse(read("screened")).results.map((r) => [
    r.measureId,
    new Set(r.related),
  ]),
);
const kept = {
  ...candidates,
  measures: candidates.measures
    .map((m) => ({
      ...m,
      candidates: m.candidates.filter((c) =>
        related.get(m.measureId)?.has(c.id),
      ),
    }))
    .filter((m) => m.candidates.length),
};
ensureDir(path.join(dir, "judge"));
fs.writeFileSync(path.join(dir, "judge", `${batch}.md`), screenMarkdown(kept));
console.log(
  `${kept.measures.reduce((n, m) => n + m.candidates.length, 0)} pairs -> judge/${batch}.md`,
);
