import type { Theme } from "@/lib/types";

/** Liste fixe de thèmes, identique pour tous les partis pour rester comparable. */
export const THEMES: Theme[] = [
  { id: "economy", name: "Économie et emploi", color: "#1F4FD8" },
  { id: "social", name: "Social et santé", color: "#E07A1F" },
  { id: "ecology", name: "Écologie et énergie", color: "#1E9E6A" },
  { id: "agriculture", name: "Agriculture et alimentation", color: "#A0522D" },
  { id: "security", name: "Sécurité et justice", color: "#7A3FC4" },
  { id: "immigration", name: "Immigration", color: "#D13F6B" },
  { id: "education", name: "Éducation et culture", color: "#0E8FA8" },
  { id: "international", name: "International et défense", color: "#8A6D1F" },
  { id: "institutions", name: "Institutions", color: "#5B6678" },
];
