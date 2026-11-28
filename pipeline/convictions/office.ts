import fs from "node:fs";
import path from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { PATHS, SOURCES } from "../config";

/**
 * « Toujours en place ? » calculé à partir des mandats de l'Assemblée nationale
 * (open data). Couvre les députés ; sénateurs, eurodéputés et ministres restent
 * saisis à la main (aucune source ouverte équivalente branchée).
 */

export type DeputyMandate = {
  legislature: number;
  start: string;
  end: string | null;
};

export type Actor = {
  id: string;
  fullName: string;
  birthDate: string | null;
  deputyMandates: DeputyMandate[];
};

type Raw = {
  acteur?: {
    etatCivil?: {
      ident?: { civ?: string; prenom?: string; nom?: string };
      infoNaissance?: { dateNais?: string };
    };
    mandats?: { mandat?: RawMandate | RawMandate[] };
  };
};
type RawMandate = {
  typeOrgane?: string;
  legislature?: string;
  dateDebut?: unknown;
  dateFin?: unknown;
};

const str = (v: unknown): string | null =>
  typeof v === "string" && v ? v : null;
const toArray = <T>(v: T | T[] | undefined): T[] =>
  v == null ? [] : Array.isArray(v) ? v : [v];

export function parseActor(id: string, raw: Raw): Actor | null {
  const a = raw.acteur;
  if (!a) return null;
  const ident = a.etatCivil?.ident ?? {};
  return {
    id,
    fullName: [ident.prenom, ident.nom].filter(Boolean).join(" "),
    birthDate: str(a.etatCivil?.infoNaissance?.dateNais),
    deputyMandates: toArray(a.mandats?.mandat)
      .filter((m) => m.typeOrgane === "ASSEMBLEE")
      .map((m) => ({
        legislature: Number(m.legislature),
        start: str(m.dateDebut) ?? "",
        end: str(m.dateFin),
      }))
      .sort((x, y) => x.start.localeCompare(y.start)),
  };
}

/** Lit l'archive des acteurs et renvoie ceux demandés (ou tous si `ids` est omis). */
export function loadActors(ids?: string[]): Actor[] {
  const zipPath = path.join(PATHS.raw, SOURCES.acteurs.file);
  if (!fs.existsSync(zipPath)) {
    throw new Error(
      `Archive absente : lancer « npm run pipeline » (${zipPath})`,
    );
  }
  const wanted = ids ? new Set(ids) : null;
  const files = unzipSync(fs.readFileSync(zipPath), {
    filter: (f) => {
      const m = /^json\/acteur\/(PA\d+)\.json$/.exec(f.name);
      return !!m && (!wanted || wanted.has(m[1]));
    },
  });
  return Object.entries(files)
    .map(([name, bytes]) =>
      parseActor(/(PA\d+)\.json$/.exec(name)![1], JSON.parse(strFromU8(bytes))),
    )
    .filter((a): a is Actor => a !== null);
}

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
const fmtMonth = (iso: string) =>
  `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** Statut de député d'une personne à une date donnée (AAAA-MM-JJ). */
export function deputyStatus(
  actor: Actor,
  today: string,
): { stillInOffice: boolean; note: string } | null {
  if (actor.deputyMandates.length === 0) return null;
  const current = actor.deputyMandates.find(
    (m) => m.start <= today && (!m.end || m.end >= today),
  );
  if (current) {
    return {
      stillInOffice: true,
      note: `Oui, député (${current.legislature}e législature)`,
    };
  }
  const ended = actor.deputyMandates.filter((m) => m.end && m.end < today);
  if (ended.length === 0) return null; // mandat pas encore commencé : cas sans objet ici
  const last = ended[ended.length - 1];
  return {
    stillInOffice: false,
    note: `Non, mandat de député terminé en ${fmtMonth(last.end!)}`,
  };
}

/** Comparaison de noms insensible aux accents, à la casse et à l'ordre des mots. */
export function sameName(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/[^a-z ]+/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .sort()
      .join(" ");
  return norm(a) === norm(b);
}
