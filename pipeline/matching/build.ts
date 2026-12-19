import fs from "node:fs";
import path from "node:path";
import { LEGISLATURE, PARTY_GROUPS, PATHS } from "../config";
import { log, readJson, writeJson } from "../lib/io";
import { textKey } from "../lib/scrutin-text";
import { readStore, type Scrutin } from "../normalize";
import { baseTextName } from "./candidates";
import { CuratedLinksSchema, type CuratedLink } from "./schema";

export const MIN_COUNTED_VOTES = 3;

export type CoherenceVerdict =
  | "coherent"
  | "contrary"
  | "abstention"
  | "own-amendment"
  | "not-counted"
  | "no-vote";

export type CoherenceVote = {
  label: string;
  stance: CuratedLink["stance"];
  relation: CuratedLink["relation"];
  rationale: string;
  scrutinNumber: string | null;
  date: string | null;
  position: "pour" | "contre" | "abstention" | null;
  result: "adopted" | "rejected" | "other" | null;
  url: string | null;
  verdict: CoherenceVerdict;
};

export type ThemeCoherence = {
  coherent: number;
  contrary: number;
  abstentions: number;
  ownAmendments: number;
  score: number | null;
};

export type PartyCoherence = {
  partyId: string;
  method: "llm-assisted";
  minCountedVotes: number;
  themes: Record<string, ThemeCoherence>;
  measures: Record<string, CoherenceVote[]>;
};

const OUT_DIR = path.join(PATHS.generated, "coherence");
const CURATED_DIR = path.join(process.cwd(), "data/curated/matching");

function finalVotes(scrutins: Scrutin[]): Map<string, Scrutin> {
  const finals = new Map<string, Scrutin>();
  for (const s of [...scrutins].sort((a, b) => a.date.localeCompare(b.date)))
    if (s.kind === "ensemble" && s.textName)
      finals.set(textKey(baseTextName(s.textName)), s);
  return finals;
}

function verdictOf(
  link: CuratedLink,
  groupId: string,
  position: CoherenceVote["position"],
): CoherenceVerdict {
  if (!position) return "no-vote";
  if (link.kind === "amendment" && link.authorGroup === groupId)
    return "own-amendment";
  if (link.relation !== "direct" || link.confidence === "low")
    return "not-counted";
  if (position === "abstention") return "abstention";
  return (position === "pour") === (link.stance === "supports")
    ? "coherent"
    : "contrary";
}

export function buildCoherence() {
  if (!fs.existsSync(CURATED_DIR)) return;
  const scrutins = readStore().scrutins;
  const finals = finalVotes(Object.values(scrutins));
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const file of fs
    .readdirSync(CURATED_DIR)
    .filter((f) => f.endsWith(".json"))) {
    const curated = CuratedLinksSchema.parse(
      readJson(path.join(CURATED_DIR, file), null),
    );
    const groupId = PARTY_GROUPS[curated.party]?.groupId;
    if (!groupId)
      throw new Error(`no parliamentary group for ${curated.party}`);

    const out: PartyCoherence = {
      partyId: curated.party,
      method: curated.method,
      minCountedVotes: MIN_COUNTED_VOTES,
      themes: {},
      measures: {},
    };
    for (const link of curated.links.filter((l) => l.review === "approved")) {
      const s =
        link.kind === "amendment" ? scrutins[link.ref] : finals.get(link.ref);
      const raw = s?.groups[groupId]?.position;
      const position =
        raw === "pour" || raw === "contre" || raw === "abstention" ? raw : null;
      const verdict = verdictOf(link, groupId, position);
      (out.measures[link.measureId] ??= []).push({
        label: link.label,
        stance: link.stance,
        relation: link.relation,
        rationale: link.rationale,
        scrutinNumber: s?.number ?? null,
        date: s?.date ?? null,
        position,
        result: s?.result ?? null,
        url: s
          ? `https://www.assemblee-nationale.fr/dyn/${LEGISLATURE}/scrutins/${s.number}`
          : null,
        verdict,
      });
      const t = (out.themes[link.theme] ??= {
        coherent: 0,
        contrary: 0,
        abstentions: 0,
        ownAmendments: 0,
        score: null,
      });
      if (verdict === "coherent") t.coherent++;
      if (verdict === "contrary") t.contrary++;
      if (verdict === "abstention") t.abstentions++;
      if (verdict === "own-amendment") t.ownAmendments++;
    }
    for (const t of Object.values(out.themes)) {
      const counted = t.coherent + t.contrary;
      t.score =
        counted >= MIN_COUNTED_VOTES
          ? Math.round((100 * t.coherent) / counted)
          : null;
    }
    writeJson(path.join(OUT_DIR, file), out);
    log(
      "coherence",
      `${curated.party} : ${Object.keys(out.measures).length} mesures avec liens validés`,
    );
  }
}

if (process.argv[1]?.endsWith("build.ts")) buildCoherence();
