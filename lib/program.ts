import type { ProgramState } from "@/lib/types";

export type ProgramAnalysis = "available" | "pending" | "unpublished";

/** État du programme d'un parti du point de vue de l'affichage. */
export function programAnalysis(program: ProgramState): ProgramAnalysis {
  return program.status === "unpublished" ? "unpublished" : program.analysis;
}
