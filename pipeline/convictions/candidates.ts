import fs from "node:fs";
import path from "node:path";
import { PATHS } from "../config";
import { ensureDir, log, writeJson } from "../lib/io";

/**
 * Génère des CANDIDATS de condamnations à vérifier, à partir de Wikidata.
 * Rien de ce fichier n'est publié : c'est une aide à la recherche. Chaque cas doit
 * être vérifié sur une décision de justice ou la presse de référence, puis saisi
 * à la main dans data/curated/convictions/<parti>.json.
 *
 * Wikidata ne donne ni la peine ni le caractère définitif de la décision, et peut
 * contenir des erreurs : il sert à ne rien oublier, jamais de preuve.
 */

const ENDPOINT = "https://query.wikidata.org/sparql";
const USER_AGENT =
  "programmes-vs-votes/0.1 (recherche de candidats à vérifier)";

// Les requêtes sont volontairement simples (pas de chemin transitif) : le service public de
// Wikidata coupe les requêtes lourdes (HTTP 504). Le tri par mandat national se fait en code.
const Q_PERSONS = `
SELECT DISTINCT ?p WHERE {
  ?p wdt:P31 wd:Q5; wdt:P27 wd:Q142; wdt:P1399 ?anyCrime.
}`;

const batched = (ids: string[]) =>
  `VALUES ?p { ${ids.map((id) => `wd:${id}`).join(" ")} }`;

const qStatements = (ids: string[]) => `
SELECT DISTINCT ?p ?pLabel ?st ?crimeLabel ?date ?ref WHERE {
  ${batched(ids)}
  ?p p:P1399 ?st. ?st ps:P1399 ?crime.
  OPTIONAL { ?st pq:P585 ?date. }
  OPTIONAL { ?st prov:wasDerivedFrom/pr:P854 ?ref. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
}`;

const qMandates = (ids: string[]) => `
SELECT DISTINCT ?p ?mandateLabel ?start ?end WHERE {
  ${batched(ids)}
  ?p p:P39 ?ps. ?ps ps:P39 ?mandate.
  OPTIONAL { ?ps pq:P580 ?start. } OPTIONAL { ?ps pq:P582 ?end. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
}`;

const qParties = (ids: string[]) => `
SELECT DISTINCT ?p ?partyLabel ?start ?end WHERE {
  ${batched(ids)}
  ?p p:P102 ?pp. ?pp ps:P102 ?party.
  OPTIONAL { ?pp pq:P580 ?start. } OPTIONAL { ?pp pq:P582 ?end. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
}`;

/** Mandats nationaux retenus, reconnus par leur libellé. */
const NATIONAL_MANDATE =
  /^(député français|député européen|sénateur|sénatrice|ministre|président de la république|premier ministre)|ministre d|ministre de|secrétaire d'état/i;

type Binding = Record<string, { value: string }>;

async function sparql(query: string): Promise<Binding[]> {
  const url = `${ENDPOINT}?query=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/sparql-results+json",
      "User-Agent": USER_AGENT,
    },
  });
  if (!res.ok) throw new Error(`Wikidata → HTTP ${res.status}`);
  const json = (await res.json()) as { results: { bindings: Binding[] } };
  return json.results.bindings;
}

const idOf = (uri: string) => uri.split("/").pop()!;
const day = (v?: string) => (v ? v.slice(0, 10) : null);

/** Partis suivis par le site, reconnus par leur libellé Wikidata. */
const SITE_PARTIES: Record<string, RegExp> = {
  renaissance:
    /renaissance|r[ée]publique en marche|ensemble pour la r[ée]publique/i,
  "rassemblement-national": /rassemblement national|front national/i,
  "la-france-insoumise": /france insoumise/i,
};

export type Candidate = {
  wikidataId: string;
  name: string;
  statements: {
    id: string;
    offence: string;
    date: string | null;
    references: string[];
  }[];
  mandates: { label: string; start: string | null; end: string | null }[];
  parties: { label: string; start: string | null; end: string | null }[];
  /** Partis du site rapprochés des partis Wikidata de la personne (à confirmer à la date des faits). */
  siteParties: string[];
};

export async function buildCandidates(): Promise<void> {
  const ids = (await sparql(Q_PERSONS)).map((b) => idOf(b.p.value));
  log(
    "candidates",
    `${ids.length} personnes françaises avec une condamnation dans Wikidata`,
  );
  const statements: Binding[] = [];
  const mandates: Binding[] = [];
  const parties: Binding[] = [];
  for (let i = 0; i < ids.length; i += 60) {
    const batch = ids.slice(i, i + 60);
    statements.push(...(await sparql(qStatements(batch))));
    mandates.push(...(await sparql(qMandates(batch))));
    parties.push(...(await sparql(qParties(batch))));
  }

  const byId = new Map<string, Candidate>();
  const get = (b: Binding): Candidate => {
    const id = idOf(b.p.value);
    let c = byId.get(id);
    if (!c) {
      c = {
        wikidataId: id,
        name: b.pLabel?.value ?? id,
        statements: [],
        mandates: [],
        parties: [],
        siteParties: [],
      };
      byId.set(id, c);
    }
    return c;
  };

  for (const b of statements) {
    const c = get(b);
    const sid = idOf(b.st.value);
    let st = c.statements.find((s) => s.id === sid);
    if (!st) {
      st = {
        id: sid,
        offence: b.crimeLabel?.value ?? "?",
        date: day(b.date?.value),
        references: [],
      };
      c.statements.push(st);
    }
    if (b.ref && !st.references.includes(b.ref.value))
      st.references.push(b.ref.value);
  }
  for (const b of mandates) {
    const c = byId.get(idOf(b.p.value));
    if (c)
      c.mandates.push({
        label: b.mandateLabel.value,
        start: day(b.start?.value),
        end: day(b.end?.value),
      });
  }
  for (const b of parties) {
    const c = byId.get(idOf(b.p.value));
    if (!c) continue;
    c.parties.push({
      label: b.partyLabel.value,
      start: day(b.start?.value),
      end: day(b.end?.value),
    });
    for (const [partyId, re] of Object.entries(SITE_PARTIES)) {
      if (re.test(b.partyLabel.value) && !c.siteParties.includes(partyId))
        c.siteParties.push(partyId);
    }
  }

  const candidates = [...byId.values()]
    .map((c) => ({
      ...c,
      mandates: c.mandates.filter((m) => NATIONAL_MANDATE.test(m.label)),
      // Depuis 2002 seulement ; une condamnation sans date est conservée pour vérification.
      statements: c.statements.filter((s) => !s.date || s.date >= "2002-01-01"),
    }))
    .filter((c) => c.statements.length > 0 && c.mandates.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  writeJson(path.join(PATHS.work, "conviction-candidates.json"), candidates);
  writeSheet(candidates);
  const perParty = Object.keys(SITE_PARTIES).map(
    (p) =>
      `${p}: ${candidates.filter((c) => c.siteParties.includes(p)).length}`,
  );
  log("candidates", `${candidates.length} personnes, ${perParty.join(" · ")}`);
}

function writeSheet(candidates: Candidate[]): void {
  const lines = [
    "# Candidats à vérifier (NON PUBLIÉ)",
    "",
    "Source : Wikidata. **Aucune de ces lignes n'est une preuve.** Pour chacune : trouver la décision de justice",
    "ou deux articles de presse de référence, établir la peine, le caractère définitif et le parti **à la date des faits**,",
    "puis saisir le cas dans `data/curated/convictions/<parti>.json`.",
    "",
  ];
  for (const [partyId] of Object.entries(SITE_PARTIES)) {
    const list = candidates.filter((c) => c.siteParties.includes(partyId));
    lines.push(`## ${partyId} (${list.length})`, "");
    for (const c of list) {
      lines.push(
        `### ${c.name} — https://www.wikidata.org/wiki/${c.wikidataId}`,
      );
      lines.push(
        `- Partis Wikidata : ${[...new Set(c.parties.map((p) => p.label))].join(", ") || "?"}`,
      );
      lines.push(
        `- Mandats : ${[...new Set(c.mandates.map((m) => m.label))].join(", ")}`,
      );
      for (const s of c.statements) {
        lines.push(
          `- ${s.date ?? "date inconnue"} · ${s.offence}${s.references.length ? ` · sources : ${s.references.join(" ")}` : " · aucune source"}`,
        );
      }
      lines.push("");
    }
  }
  fs.writeFileSync(
    path.join(PATHS.work, "conviction-candidates.md"),
    lines.join("\n") + "\n",
  );
}

if (process.argv[1]?.endsWith("candidates.ts")) {
  ensureDir(PATHS.work);
  buildCandidates().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
