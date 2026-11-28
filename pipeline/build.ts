import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { THEMES } from "../lib/data/themes";
import { LEGISLATURE, PARTY_GROUPS, PATHS, SOURCES } from "./config";
import { readRawManifest } from "./fetch";
import { log, readJson, writeJson } from "./lib/io";
import { classifyByKeywords, type ThemeId } from "./lib/keywords";
import { textKey } from "./lib/scrutin-text";
import { describeScrutin } from "./lib/describe";
import { TEXT_THEMES_FILE, type TextThemes } from "./classify";
import { STORE_FILE, type Scrutin, type ScrutinStore } from "./normalize";
import { SUMMARIES_FILE, type SummaryEntry } from "./summarize";

export type VotesThemeStats = {
  themeId: ThemeId;
  scrutins: number;
  pour: number;
  contre: number;
  abstention: number;
};

export type NotableVote = {
  number: string;
  /** Titre lisible (sans mentions de procédure). L'intitulé officiel reste dans `title`. */
  headline: string;
  tags: string[];
  /** Explication en clair : résumé du texte, ou définition de la motion. */
  summary: string | null;
  /** « llm-assisted » : rédigé par un modèle d'après l'intitulé ; « fixed » : définition fixe. */
  summaryMethod: "llm-assisted" | "manual" | "fixed" | null;
  date: string;
  title: string;
  textName: string | null;
  kind: Scrutin["kind"];
  position: "pour" | "contre" | "abstention";
  result: "adopted" | "rejected" | "other";
  url: string;
};

/** `laws` : votes sur l'ensemble d'un projet ou d'une proposition de loi. `all` : tous les scrutins. */
export type VotesScope = "laws" | "all";

export type ScopeVotes = {
  totals: { scrutins: number; classified: number; unclassified: number };
  themes: VotesThemeStats[];
};

export type PartyVotes = {
  partyId: string;
  groupId: string;
  groupName: string;
  note?: string;
  period: { from: string; to: string };
  scopes: Record<VotesScope, ScopeVotes>;
  notable: Record<string, NotableVote[]>;
};

type Group = {
  id: string;
  name: string;
  abbreviation: string;
  color: string | null;
};

// Source unique : lib/data/themes.ts (identique pour le site et les pipelines).
const THEME_IDS = THEMES.map((t) => t.id) as ThemeId[];

function readGroups(): Group[] {
  const zipPath = path.join(PATHS.raw, SOURCES.organes.file);
  const files = unzipSync(fs.readFileSync(zipPath), {
    filter: (f) => /^json\/organe\/PO\d+\.json$/.test(f.name),
  });
  const groups: Group[] = [];
  for (const bytes of Object.values(files)) {
    const o = JSON.parse(strFromU8(bytes)).organe;
    if (o?.codeType === "GP" && String(o.legislature) === String(LEGISLATURE)) {
      groups.push({
        id: o.uid,
        name: o.libelle,
        abbreviation: o.libelleAbrege ?? o.libelle,
        color: o.couleurAssociee ?? null,
      });
    }
  }
  return groups.sort((a, b) => a.name.localeCompare(b.name));
}

function themeOf(s: Scrutin, texts: TextThemes): ThemeId | null {
  if (s.textName) return texts[textKey(s.textName)]?.themeId ?? null;
  if (s.kind === "motion") return "institutions";
  return classifyByKeywords(s.title)?.themeId ?? null;
}

/** Vote final sur l'ensemble d'un projet ou d'une proposition de loi (hors résolutions, motions, amendements). */
export function isLawVote(s: Scrutin): boolean {
  return (
    s.kind === "ensemble" &&
    !!s.textName &&
    /^(projet|proposition) de loi/i.test(s.textName)
  );
}

// Votes listés par thème sur le site : l'ensemble d'un texte et les motions.
// Les amendements et les articles sont comptés dans les parts mais trop nombreux pour être listés.
const NOTABLE_KINDS: Scrutin["kind"][] = ["ensemble", "motion"];

export function buildVotes(): void {
  const summaries = readJson<Record<string, SummaryEntry>>(SUMMARIES_FILE, {});
  const store = readJson<ScrutinStore>(STORE_FILE, {
    version: 1,
    scrutins: {},
  });
  const texts = readJson<TextThemes>(TEXT_THEMES_FILE, {});
  const all = Object.values(store.scrutins).sort(
    (a, b) =>
      a.date.localeCompare(b.date) || Number(a.number) - Number(b.number),
  );
  if (all.length === 0)
    throw new Error("Aucun scrutin : lancer fetch puis normalize.");

  const groups = readGroups();
  const period = { from: all[0].date, to: all[all.length - 1].date };
  const themeByScrutin = new Map(all.map((s) => [s.id, themeOf(s, texts)]));

  const outputs: string[] = [];
  for (const [partyId, { groupId, note }] of Object.entries(PARTY_GROUPS)) {
    const group = groups.find((g) => g.id === groupId);
    if (!group)
      throw new Error(`Groupe ${groupId} introuvable pour ${partyId}`);

    const participated = all.filter((s) => {
      const g = s.groups[groupId];
      // Le groupe a pris part au scrutin s'il a au moins une voix exprimée.
      return !!g && g.pour + g.contre + g.abstentions > 0;
    });

    const aggregate = (include: (s: Scrutin) => boolean): ScopeVotes => {
      const stats = new Map<ThemeId, VotesThemeStats>(
        THEME_IDS.map((t) => [
          t,
          { themeId: t, scrutins: 0, pour: 0, contre: 0, abstention: 0 },
        ]),
      );
      let scrutins = 0;
      let unclassified = 0;
      for (const s of participated.filter(include)) {
        scrutins++;
        const themeId = themeByScrutin.get(s.id) ?? null;
        if (!themeId) {
          unclassified++;
          continue;
        }
        const t = stats.get(themeId)!;
        t.scrutins++;
        const position = s.groups[groupId].position;
        if (position === "pour") t.pour++;
        else if (position === "contre") t.contre++;
        else if (position === "abstention") t.abstention++;
      }
      return {
        totals: { scrutins, classified: scrutins - unclassified, unclassified },
        themes: THEME_IDS.map((t) => stats.get(t)!),
      };
    };

    const scopes: Record<VotesScope, ScopeVotes> = {
      laws: aggregate(isLawVote),
      all: aggregate(() => true),
    };

    const byTheme = new Map<ThemeId, Scrutin[]>();
    for (const s of participated) {
      const themeId = themeByScrutin.get(s.id);
      if (themeId) byTheme.set(themeId, [...(byTheme.get(themeId) ?? []), s]);
    }

    const notable: Record<string, NotableVote[]> = {};
    for (const themeId of THEME_IDS) {
      notable[themeId] = (byTheme.get(themeId) ?? [])
        .filter((s) => NOTABLE_KINDS.includes(s.kind))
        .filter((s) =>
          ["pour", "contre", "abstention"].includes(
            s.groups[groupId].position ?? "",
          ),
        )
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) || Number(b.number) - Number(a.number),
        )
        .map((s) => {
          const d = describeScrutin(s);
          const fromText = d.textKey ? summaries[d.textKey] : undefined;
          const summary = d.explanation ?? fromText?.summary ?? null;
          return {
            number: s.number,
            headline: d.headline,
            tags: d.tags,
            summary,
            summaryMethod: d.explanation
              ? ("fixed" as const)
              : (fromText?.method ?? null),
            date: s.date,
            title: s.title,
            textName: s.textName,
            kind: s.kind,
            position: s.groups[groupId].position as NotableVote["position"],
            result: s.result,
            url: `https://www.assemblee-nationale.fr/dyn/${LEGISLATURE}/scrutins/${s.number}`,
          };
        });
    }

    const out: PartyVotes = {
      partyId,
      groupId,
      groupName: group.name,
      note,
      period,
      scopes,
      notable,
    };
    outputs.push(JSON.stringify(out));
    writeJson(path.join(PATHS.generated, "votes", `${partyId}.json`), out);
    log(
      "build",
      `${partyId} (${group.abbreviation}) : ${scopes.laws.totals.scrutins} votes de lois, ${scopes.all.totals.scrutins} scrutins au total, ${scopes.all.totals.unclassified} sans thème`,
    );
  }

  // Les métadonnées ne changent que si les données publiées changent : sans cela,
  // chaque exécution nocturne produirait un diff (horodatage) et une pull request vide.
  const dataHash = crypto
    .createHash("sha256")
    .update(outputs.join("\n"))
    .digest("hex");
  const metaFile = path.join(PATHS.generated, "meta.json");
  const previousMeta = readJson<{ dataHash?: string }>(metaFile, {});
  if (previousMeta.dataHash === dataHash) {
    log("build", "données inchangées : meta.json conservé");
    return;
  }

  const raw = readRawManifest();
  writeJson(metaFile, {
    generatedAt: new Date().toISOString(),
    dataHash,
    legislature: LEGISLATURE,
    period,
    scrutinsInStore: all.length,
    groups,
    sources: Object.fromEntries(
      Object.entries(raw).map(([k, v]) => [
        k,
        {
          url: v.url,
          sha256: v.sha256,
          retrievedAt: v.retrievedAt,
          lastModified: v.lastModified,
        },
      ]),
    ),
  });
}
