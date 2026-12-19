import fs from "node:fs";
import path from "node:path";
import { PATHS } from "../config";
import { log, writeJson } from "../lib/io";
import {
  PARTY_IDS,
  PartyConvictionsFileSchema,
  type ConvictionRecord,
  type PartyConvictionsFile,
} from "./schema";
import { deputyStatus, loadActors, sameName } from "./office";

const CURATED = path.join(process.cwd(), "data/curated/convictions");

export type PartyConvictions = {
  partyId: string;
  coverage: "incomplete" | "complete";
  coverageNote: string;
  updatedAt: string;
  periodFrom: string;
  counts: { final: number; nonFinal: number; finalStillInOffice: number };
  records: PublishedRecord[];
};

/** Enregistrement publié : « toujours en place ? » est toujours renseigné (calculé ou saisi). */
export type PublishedRecord = Omit<
  ConvictionRecord,
  "stillInOffice" | "stillInOfficeNote"
> & {
  stillInOffice: boolean;
  stillInOfficeNote: string;
  /** false : entrée collectée par IA, pas encore relue par un humain (verifiedBy « [à valider] »). */
  reviewed: boolean;
  /** assemblee : calculé d'après les mandats de l'Assemblée nationale ; manual : saisi et vérifié à la main. */
  officeSource: "assemblee" | "manual";
};

/**
 * Valide les fichiers saisis à la main et produit data/generated/convictions/<parti>.json.
 * Échoue (code ≠ 0) à la moindre erreur : aucune donnée invalide n'atteint le site.
 */
export function buildConvictions(
  today = new Date().toISOString().slice(0, 10),
): void {
  const errors: string[] = [];
  const parties: { partyId: string; data: PartyConvictionsFile }[] = [];
  for (const partyId of PARTY_IDS) {
    const file = path.join(CURATED, `${partyId}.json`);
    const parsed = PartyConvictionsFileSchema.safeParse(
      JSON.parse(fs.readFileSync(file, "utf8")),
    );
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(
          `${partyId}.json › ${issue.path.join(".")} : ${issue.message}`,
        );
      }
      continue;
    }
    const data = parsed.data;
    const ids = data.records.map((r) => r.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dupes.length)
      errors.push(
        `${partyId}.json : identifiants en double : ${dupes.join(", ")}`,
      );
    for (const r of data.records) {
      if (r.partyId !== partyId)
        errors.push(
          `${partyId}.json › ${r.id} : partyId « ${r.partyId} » ≠ fichier`,
        );
    }
    parties.push({ partyId, data });
  }

  const actorIds = parties.flatMap(({ data }) =>
    data.records.flatMap((r) => (r.anActorId ? [r.anActorId] : [])),
  );
  const actors = new Map(
    (actorIds.length ? loadActors(actorIds) : []).map((a) => [a.id, a]),
  );

  for (const { partyId, data } of parties) {
    const records: PublishedRecord[] = data.records
      .map((record) => {
        const r = { ...record, reviewed: !record.verifiedBy.startsWith("[") };
        if (!r.anActorId) {
          return {
            ...r,
            stillInOffice: r.stillInOffice!,
            stillInOfficeNote: r.stillInOfficeNote!,
            officeSource: "manual" as const,
          };
        }
        const actor = actors.get(r.anActorId);
        if (!actor) {
          errors.push(
            `${partyId}.json › ${r.id} : ${r.anActorId} introuvable dans l'open data de l'Assemblée`,
          );
        } else if (!sameName(actor.fullName, r.person)) {
          errors.push(
            `${partyId}.json › ${r.id} : « ${r.person} » ne correspond pas à ${r.anActorId} (${actor.fullName})`,
          );
        }
        const status = actor ? deputyStatus(actor, today) : null;
        if (actor && !status) {
          errors.push(
            `${partyId}.json › ${r.id} : ${actor.fullName} n'a aucun mandat de député : saisir stillInOffice à la main`,
          );
        }
        return {
          ...r,
          stillInOffice: status?.stillInOffice ?? false,
          stillInOfficeNote: status?.note ?? "",
          officeSource: "assemblee" as const,
        };
      })
      .sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));
    const finals = records.filter((r) => r.procedure === "final");
    const out: PartyConvictions = {
      partyId,
      coverage: data.coverage,
      coverageNote: data.coverageNote,
      updatedAt: data.updatedAt,
      periodFrom: "2002",
      counts: {
        final: finals.length,
        nonFinal: records.length - finals.length,
        finalStillInOffice: finals.filter((r) => r.stillInOffice).length,
      },
      records,
    };
    writeJson(
      path.join(PATHS.generated, "convictions", `${partyId}.json`),
      out,
    );
    log(
      "convictions",
      `${partyId} : ${out.counts.final} définitives, ${out.counts.nonFinal} non définitives (${data.coverage})`,
    );
  }
  if (errors.length) {
    console.error(
      [
        "Données de condamnations invalides :",
        ...errors.map((e) => `  - ${e}`),
      ].join("\n"),
    );
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("convictions/build.ts")) buildConvictions();
