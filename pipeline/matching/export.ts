import fs from "node:fs";
import path from "node:path";
import { PATHS } from "../config";
import { readJson, writeJson } from "../lib/io";
import { AMENDMENTS_FILE, type AmendmentInfo } from "./amendments";
import {
  CandidatesBatchSchema,
  CuratedLinksSchema,
  JudgedBatchSchema,
  type CuratedLink,
} from "./schema";

export const curatedFile = (party: string) =>
  path.join(process.cwd(), "data/curated/matching", `${party}.json`);

const linkKey = (l: { measureId: string; ref: string }) =>
  `${l.measureId}|${l.ref}`;

function main() {
  const [party] = process.argv.slice(2);
  if (!party) throw new Error("usage: export.ts <party>");
  const dir = path.join(PATHS.work, "matching", party);
  const amendments = readJson<Record<string, AmendmentInfo>>(
    AMENDMENTS_FILE,
    {},
  );
  const previous = new Map(
    (fs.existsSync(curatedFile(party))
      ? CuratedLinksSchema.parse(readJson(curatedFile(party), null)).links
      : []
    ).map((l) => [linkKey(l), l]),
  );

  const fresh: CuratedLink[] = [];
  for (const file of fs.readdirSync(path.join(dir, "judged")).sort()) {
    const judged = JudgedBatchSchema.parse(
      readJson(path.join(dir, "judged", file), null),
    );
    const measures = new Map(
      CandidatesBatchSchema.parse(
        readJson(path.join(dir, "candidates", file), null),
      ).measures.map((m) => [m.measureId, m]),
    );
    for (const l of judged.links) {
      const m = measures.get(l.measureId)!;
      const c = m.candidates.find((x) => x.id === l.candidateId)!;
      const link: CuratedLink = {
        measureId: l.measureId,
        theme: m.theme,
        kind: c.kind,
        ref: c.ref,
        label: c.label,
        authorGroup:
          c.kind === "amendment"
            ? (amendments[c.ref]?.authorGroup ?? null)
            : null,
        stance: l.stance,
        relation: l.relation,
        confidence: l.confidence,
        rationale: l.rationale,
        review: "pending",
        reviewedAt: null,
      };
      const known = previous.get(linkKey(link));
      const unchanged =
        known &&
        known.stance === link.stance &&
        (known.relation === link.relation || known.review !== "pending");
      fresh.push(
        unchanged
          ? {
              ...link,
              relation: known.relation,
              review: known.review,
              reviewedAt: known.reviewedAt,
              reviewNote: known.reviewNote,
            }
          : link,
      );
      previous.delete(linkKey(link));
    }
  }
  const kept = [...previous.values()].filter((l) => l.review !== "pending");
  const links = [...fresh, ...kept].sort((a, b) =>
    linkKey(a).localeCompare(linkKey(b)),
  );
  writeJson(
    curatedFile(party),
    CuratedLinksSchema.parse({ party, method: "llm-assisted", links }),
  );
  console.log(
    `${links.length} links (${links.filter((l) => l.review === "approved").length} approved) -> ${curatedFile(party)}`,
  );
}

if (process.argv[1]?.endsWith("export.ts")) main();
