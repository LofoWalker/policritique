import fs from "node:fs";
import {
  CandidatesBatchSchema,
  JudgedBatchSchema,
  ScreenedBatchSchema,
} from "./schema";

const SCHEMAS = {
  candidates: CandidatesBatchSchema,
  screened: ScreenedBatchSchema,
  judged: JudgedBatchSchema,
};

const [kind, file] = process.argv.slice(2) as [keyof typeof SCHEMAS, string];
const schema = SCHEMAS[kind];
if (!schema || !file)
  throw new Error("usage: validate.ts <candidates|screened|judged> <file>");
const read = (f: string) => JSON.parse(fs.readFileSync(f, "utf8"));
const data = schema.parse(read(file));

function candidateIds(): Map<string, Set<string>> {
  const batch = CandidatesBatchSchema.parse(
    read(file.replace(`/${kind}/`, "/candidates/")),
  );
  return new Map(
    batch.measures.map((m) => [
      m.measureId,
      new Set(m.candidates.map((c) => c.id)),
    ]),
  );
}

function fail(message: string): never {
  console.error(`invalid ${kind} ${file}: ${message}`);
  process.exit(1);
}

if (kind === "screened") {
  const ids = candidateIds();
  const results = ScreenedBatchSchema.parse(data).results;
  const got = results
    .map((r) => r.measureId)
    .sort()
    .join(",");
  const want = [...ids.keys()].sort().join(",");
  if (got !== want) fail(`measures ${got} do not match the batch (${want})`);
  for (const r of results)
    for (const c of r.related)
      if (!ids.get(r.measureId)!.has(c))
        fail(`unknown candidate ${r.measureId}/${c}`);
}

if (kind === "judged") {
  const ids = candidateIds();
  for (const l of JudgedBatchSchema.parse(data).links)
    if (!ids.get(l.measureId)?.has(l.candidateId))
      fail(`unknown pair ${l.measureId}/${l.candidateId}`);
}

console.log(`ok ${kind} ${file}`);
