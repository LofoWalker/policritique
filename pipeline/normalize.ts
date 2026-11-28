import fs from "node:fs";
import path from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { PATHS, SOURCES } from "./config";
import { log, readJson, writeJson } from "./lib/io";
import { kindOf, textNameOf, type ScrutinKind } from "./lib/scrutin-text";

export type GroupVote = {
  /** Position majoritaire du groupe sur ce scrutin. */
  position: "pour" | "contre" | "abstention" | "nonVotant" | null;
  pour: number;
  contre: number;
  abstentions: number;
  nonVotants: number;
  members: number;
};

export type Scrutin = {
  id: string;
  number: string;
  date: string;
  title: string;
  kind: ScrutinKind;
  textName: string | null;
  result: "adopted" | "rejected" | "other";
  groups: Record<string, GroupVote>;
};

export type ScrutinStore = { version: 1; scrutins: Record<string, Scrutin> };

export const STORE_FILE = path.join(PATHS.work, "scrutins.json");

const toArray = <T>(v: T | T[] | null | undefined): T[] =>
  v == null ? [] : Array.isArray(v) ? v : [v];
const num = (v: unknown): number => Number.parseInt(String(v ?? "0"), 10) || 0;

type RawGroupVote = {
  organeRef: string;
  nombreMembresGroupe?: string;
  vote?: {
    positionMajoritaire?: string;
    decompteVoix?: Record<string, string>;
  };
};

function parsePosition(raw: string | undefined): GroupVote["position"] {
  const p = (raw ?? "").toLowerCase();
  if (p === "pour" || p === "contre" || p === "abstention") return p;
  if (p.startsWith("non")) return "nonVotant";
  return null;
}

type RawScrutin = {
  uid?: string;
  numero?: string | number;
  dateScrutin: string;
  titre?: string;
  objet?: { libelle?: string };
  sort?: { code?: string };
  ventilationVotes?: {
    organe?: { groupes?: { groupe?: RawGroupVote | RawGroupVote[] } };
  };
};

/** Transforme un fichier brut de l'Assemblée en enregistrement compact. */
export function parseScrutin(raw: unknown): Scrutin | null {
  const s = (raw as { scrutin?: RawScrutin }).scrutin;
  if (!s?.uid) return null;
  const title: string = s.titre ?? s.objet?.libelle ?? "";
  const sortCode = String(s.sort?.code ?? "").toLowerCase();
  const groups: Record<string, GroupVote> = {};
  for (const g of toArray(s.ventilationVotes?.organe?.groupes?.groupe)) {
    const d = g.vote?.decompteVoix ?? {};
    groups[g.organeRef] = {
      position: parsePosition(g.vote?.positionMajoritaire),
      pour: num(d.pour),
      contre: num(d.contre),
      abstentions: num(d.abstentions),
      nonVotants: num(d.nonVotants),
      members: num(g.nombreMembresGroupe),
    };
  }
  return {
    id: s.uid,
    number: String(s.numero),
    date: s.dateScrutin,
    title,
    kind: kindOf(title),
    textName: textNameOf(title),
    result: sortCode.startsWith("adopt")
      ? "adopted"
      : sortCode.startsWith("rejet")
        ? "rejected"
        : "other",
    groups,
  };
}

/**
 * Lit l'archive brute et ajoute au magasin uniquement les scrutins inconnus.
 * Un scrutin enregistré ne change plus : le traitement est incrémental et
 * idempotent (clé = identifiant du scrutin).
 */
export function normalizeScrutins(): { added: number; total: number } {
  const store = readJson<ScrutinStore>(STORE_FILE, {
    version: 1,
    scrutins: {},
  });
  const zipPath = path.join(PATHS.raw, SOURCES.scrutins.file);
  if (!fs.existsSync(zipPath))
    throw new Error(
      `Archive absente : lancer d'abord « pipeline:fetch » (${zipPath})`,
    );

  const known = new Set(Object.keys(store.scrutins));
  const files = unzipSync(fs.readFileSync(zipPath), {
    filter: (f) => {
      const m = /^json\/(VTANR5L\d+V\d+)\.json$/.exec(f.name);
      return !!m && !known.has(m[1]);
    },
  });

  let added = 0;
  for (const bytes of Object.values(files)) {
    const scrutin = parseScrutin(JSON.parse(strFromU8(bytes)));
    if (!scrutin) continue;
    store.scrutins[scrutin.id] = scrutin;
    added++;
  }
  writeJson(STORE_FILE, store);
  const total = Object.keys(store.scrutins).length;
  log("normalize", `${added} nouveaux scrutins, ${total} au total`);
  return { added, total };
}
