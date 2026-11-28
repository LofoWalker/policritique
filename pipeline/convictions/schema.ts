import { z } from "zod";

/**
 * Format des condamnations saisies à la main dans data/curated/convictions/<parti>.json.
 * La validation est volontairement stricte : une condamnation publiée sur un site
 * qui nomme des personnes doit être sourcée, datée et vérifiée.
 */

export const PARTY_IDS = [
  "renaissance",
  "rassemblement-national",
  "la-france-insoumise",
  "les-ecologistes",
  "parti-socialiste",
  "horizons",
  "les-republicains",
] as const;

export const CATEGORIES = [
  "Probité",
  "Financement",
  "Fraude fiscale",
  "Violences",
  "Diffamation",
  "Autre",
] as const;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}(-\d{2})?$/, "date au format AAAA-MM ou AAAA-MM-JJ");

export const SourceSchema = z.object({
  url: z.url(),
  title: z.string().min(3),
  /** decision : décision de justice ou communiqué officiel d'une juridiction ; press : presse de référence. */
  kind: z.enum(["decision", "press"]),
});

export const ConvictionRecordSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    person: z.string().min(3),
    wikidataId: z
      .string()
      .regex(/^Q\d+$/)
      .optional(),
    /** Parti dont la personne est membre aujourd'hui (pas celui au moment des faits). */
    partyId: z.enum(PARTY_IDS),
    roleAtTime: z.string().min(3),
    category: z.enum(CATEGORIES),
    /** Qualification exacte retenue par la juridiction. */
    offence: z.string().min(3),
    penalty: z.string().min(3),
    /** Versions courtes affichées sur la carte (le texte complet reste dans « Détails »). */
    offenceShort: z.string().min(3).max(45).optional(),
    penaltyShort: z.string().min(3).max(45).optional(),
    decidedAt: isoDate,
    /**
     * final : définitive, seule comptée.
     * first-instance : jugée en première instance, recours possible ou issue non établie.
     * appeal-court : jugée en appel, pourvoi possible ou issue non établie.
     * appeal-pending : appel formé, pas encore jugé.
     * cassation-pending : pourvoi en cassation formé, pas encore jugé.
     */
    procedure: z.enum([
      "final",
      "first-instance",
      "appeal-court",
      "appeal-pending",
      "cassation-pending",
    ]),
    /** Précision sur le statut (ex. « appel annoncé par l'intéressé »). */
    procedureNote: z.string().min(3).optional(),
    /**
     * Identifiant Assemblée nationale (PA…) pour un député : « toujours en place ? » est alors
     * calculé automatiquement. Sinon, `stillInOffice` et `stillInOfficeNote` sont obligatoires.
     */
    anActorId: z
      .string()
      .regex(/^PA\d+$/)
      .optional(),
    stillInOffice: z.boolean().optional(),
    stillInOfficeNote: z.string().min(1).optional(),
    sources: z.array(SourceSchema).min(1),
    verifiedAt: isoDate,
    verifiedBy: z.string().min(2),
    /** Points que la relecture humaine doit encore vérifier (affichés sur le site). */
    reviewNotes: z.array(z.string().min(3)).optional(),
  })
  .superRefine((r, ctx) => {
    if (
      !r.anActorId &&
      (r.stillInOffice === undefined || !r.stillInOfficeNote)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "sans anActorId, stillInOffice et stillInOfficeNote sont obligatoires",
        path: ["stillInOffice"],
      });
    }
    if (r.decidedAt < "2002") {
      ctx.addIssue({
        code: "custom",
        message: "avant 2002 : hors périmètre",
        path: ["decidedAt"],
      });
    }
    if (r.procedure === "final") {
      const decisions = r.sources.filter((s) => s.kind === "decision").length;
      const domains = new Set(
        r.sources
          .filter((s) => s.kind === "press")
          .map((s) => new URL(s.url).hostname),
      );
      if (decisions < 1 && domains.size < 2) {
        ctx.addIssue({
          code: "custom",
          message:
            "une condamnation définitive exige une décision de justice ou deux médias distincts",
          path: ["sources"],
        });
      }
    }
  });

export const PartyConvictionsFileSchema = z.object({
  partyId: z.enum(PARTY_IDS),
  /** incomplete : le recensement n'est pas terminé, la liste peut être lacunaire. */
  coverage: z.enum(["incomplete", "complete"]),
  coverageNote: z.string(),
  updatedAt: isoDate,
  records: z.array(ConvictionRecordSchema),
});

export type ConvictionRecord = z.infer<typeof ConvictionRecordSchema>;
export type PartyConvictionsFile = z.infer<typeof PartyConvictionsFileSchema>;
