import fs from "node:fs";
import path from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { LEGISLATURE, PATHS, SOURCES } from "../config";
import { log, writeJson } from "../lib/io";
import { textKey } from "../lib/scrutin-text";
import { readStore } from "../normalize";

const URL = `https://data.assemblee-nationale.fr/static/openData/repository/${LEGISLATURE}/loi/amendements_div_legis/Amendements.json.zip`;
const ZIP = path.join(PATHS.raw, "amendements.zip");
const SEANCE_ORGAN = "PO838901";
const MAX_CHARS = 400;
const DAY = 86_400_000;

export const AMENDMENTS_FILE = path.join(PATHS.work, "amendments.json");

export type AmendmentInfo = {
  numbers: string[];
  authorGroup: string | null;
  summary: string;
};

type Entry = { date: number; group: string | null; text: string };

const ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

const plainText = (html: string | null | undefined) =>
  (html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n] ?? m)
    .replace(/\s+/g, " ")
    .trim();

const truncate = (s: string) =>
  s.length > MAX_CHARS ? `${s.slice(0, MAX_CHARS - 1)}…` : s;

const amendmentNumbers = (title: string) =>
  /n°s?\s*([0-9][0-9 ,et]*)/.exec(title)?.[1].match(/\d+/g) ?? [];

async function ensureZip(force: boolean) {
  if (fs.existsSync(ZIP) && !force) return;
  log("amendments", "téléchargement…");
  const res = await fetch(URL);
  if (!res.ok) throw new Error(`${URL} → HTTP ${res.status}`);
  fs.writeFileSync(ZIP, Buffer.from(await res.arrayBuffer()));
}

function dossierRefs(ids: Set<string>): Map<string, string> {
  const files = unzipSync(
    fs.readFileSync(path.join(PATHS.raw, SOURCES.scrutins.file)),
    {
      filter: (f) => ids.has(f.name.slice(5, -5)),
    },
  );
  const refs = new Map<string, string>();
  for (const [name, bytes] of Object.entries(files)) {
    const ref = JSON.parse(strFromU8(bytes)).scrutin?.objet?.dossierLegislatif
      ?.dossierRef;
    if (ref) refs.set(name.slice(5, -5), ref);
  }
  return refs;
}

function indexAmendments(): Map<string, Entry[]> {
  const files = unzipSync(fs.readFileSync(ZIP), {
    filter: (f) => f.name.includes(SEANCE_ORGAN),
  });
  const index = new Map<string, Entry[]>();
  for (const [name, bytes] of Object.entries(files)) {
    const a = JSON.parse(strFromU8(bytes)).amendement;
    const number = parseInt(a.identification?.numeroLong ?? "", 10);
    if (!number) continue;
    const content = a.corps?.contenuAuteur ?? {};
    const key = `${name.split("/")[1]}|${number}`;
    const entry: Entry = {
      date:
        Date.parse(a.cycleDeVie?.dateSort ?? a.cycleDeVie?.dateDepot ?? "") ||
        0,
      group:
        typeof a.signataires?.auteur?.groupePolitiqueRef === "string"
          ? a.signataires.auteur.groupePolitiqueRef
          : null,
      text: truncate(
        plainText(content.exposeSommaire) || plainText(content.dispositif),
      ),
    };
    index.set(key, [...(index.get(key) ?? []), entry]);
    const day = `${number}@${new Date(entry.date).toISOString().slice(0, 10)}`;
    index.set(day, [...(index.get(day) ?? []), entry]);
  }
  return index;
}

const sameDayOnly = (entries: Entry[] | undefined) =>
  entries?.length === 1 ? entries : undefined;

const closest = (entries: Entry[], date: number) =>
  entries.reduce((best, e) =>
    Math.abs(e.date - date) < Math.abs(best.date - date) ? e : best,
  );

async function main() {
  await ensureZip(process.argv.includes("--force"));
  const scrutins = Object.values(readStore().scrutins).filter(
    (s) => s.kind === "amendement" || s.kind === "sous-amendement",
  );
  const all = Object.values(readStore().scrutins).filter((s) => s.textName);
  const refs = dossierRefs(new Set(all.map((s) => s.id)));
  const byText = new Map<string, string>();
  for (const s of all) {
    const ref = refs.get(s.id);
    if (ref) byText.set(textKey(s.textName!), ref);
  }
  for (const s of scrutins)
    if (!refs.has(s.id) && s.textName && byText.has(textKey(s.textName)))
      refs.set(s.id, byText.get(textKey(s.textName))!);
  const index = indexAmendments();

  const out: Record<string, AmendmentInfo> = {};
  for (const s of scrutins) {
    const dossier = refs.get(s.id);
    const numbers = amendmentNumbers(s.title);
    const found = numbers
      .map(
        (n) =>
          index.get(`${dossier}|${n}`) ??
          sameDayOnly(index.get(`${n}@${s.date}`)),
      )
      .filter((e): e is Entry[] => !!e)
      .map((e) => closest(e, Date.parse(s.date)));
    const match = found.find(
      (e) => Math.abs(e.date - Date.parse(s.date)) < 30 * DAY,
    );
    if (!match?.text) continue;
    out[s.id] = { numbers, authorGroup: match.group, summary: match.text };
  }
  writeJson(AMENDMENTS_FILE, out);
  log(
    "amendments",
    `${Object.keys(out).length}/${scrutins.length} scrutins d'amendement reliés à leur contenu`,
  );
}

if (process.argv[1]?.endsWith("amendments.ts")) main();
