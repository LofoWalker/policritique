import { z } from "zod";

export const CandidateSchema = z.object({
  id: z.string(),
  kind: z.enum(["text", "amendment"]),
  ref: z.string(),
  label: z.string(),
  summary: z.string().nullable(),
});

export const CandidatesBatchSchema = z.object({
  party: z.string(),
  batch: z.string(),
  measures: z.array(
    z.object({
      measureId: z.string(),
      theme: z.string(),
      text: z.string(),
      context: z.string(),
      candidates: z.array(CandidateSchema),
    }),
  ),
});

export const ScreenedBatchSchema = z.object({
  party: z.string(),
  batch: z.string(),
  results: z.array(
    z.object({ measureId: z.string(), related: z.array(z.string()) }),
  ),
});

export const JudgedBatchSchema = z.object({
  party: z.string(),
  batch: z.string(),
  links: z.array(
    z.object({
      measureId: z.string(),
      candidateId: z.string(),
      stance: z.enum(["supports", "opposes"]),
      relation: z.enum(["direct", "partial"]),
      confidence: z.enum(["high", "medium", "low"]),
      rationale: z.string().min(10),
    }),
  ),
});

export type Candidate = z.infer<typeof CandidateSchema>;
export type CandidatesBatch = z.infer<typeof CandidatesBatchSchema>;
export type ScreenedBatch = z.infer<typeof ScreenedBatchSchema>;
export type JudgedBatch = z.infer<typeof JudgedBatchSchema>;

export const CuratedLinkSchema = z.object({
  measureId: z.string(),
  theme: z.string(),
  kind: z.enum(["text", "amendment"]),
  ref: z.string(),
  label: z.string(),
  authorGroup: z.string().nullable(),
  stance: z.enum(["supports", "opposes"]),
  relation: z.enum(["direct", "partial"]),
  confidence: z.enum(["high", "medium", "low"]),
  rationale: z.string().min(10),
  review: z.enum(["pending", "approved", "rejected"]),
  reviewedAt: z.string().nullable(),
  reviewNote: z.string().optional(),
});

export const CuratedLinksSchema = z.object({
  party: z.string(),
  method: z.literal("llm-assisted"),
  links: z.array(CuratedLinkSchema),
});

export type CuratedLink = z.infer<typeof CuratedLinkSchema>;
export type CuratedLinks = z.infer<typeof CuratedLinksSchema>;
