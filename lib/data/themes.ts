import type { Theme } from "@/lib/types";

/** Liste fixe de thèmes, identique pour tous les partis pour rester comparable. */
export const THEMES = [
  { id: "economy", name: "Économie et emploi", color: "#1F4FD8" },
  { id: "social", name: "Social et solidarités", color: "#E07A1F" },
  { id: "health", name: "Santé", color: "#D64545" },
  { id: "housing", name: "Logement", color: "#C9A227" },
  { id: "ecology", name: "Écologie et énergie", color: "#1E9E6A" },
  { id: "transport", name: "Transports", color: "#4A9BD9" },
  { id: "agriculture", name: "Agriculture et alimentation", color: "#A0522D" },
  { id: "security", name: "Sécurité et justice", color: "#7A3FC4" },
  { id: "immigration", name: "Immigration", color: "#D13F6B" },
  { id: "education", name: "Éducation et culture", color: "#0E8FA8" },
  { id: "digital", name: "Numérique", color: "#3A3A9E" },
  { id: "international", name: "International et défense", color: "#8A6D1F" },
  { id: "institutions", name: "Institutions", color: "#5B6678" },
] as const satisfies readonly Theme[];

export type ThemeId = (typeof THEMES)[number]["id"];
