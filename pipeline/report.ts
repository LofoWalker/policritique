import path from "node:path";
import fs from "node:fs";
import { PATHS } from "./config";
import { ensureDir } from "./lib/io";
import type { NewClassification } from "./classify";
import type { NewSummary } from "./summarize";

export type RunReport = {
  scrutinsAdded: number;
  scrutinsTotal: number;
  textsClassified: NewClassification[];
  textsWithoutTheme: number;
  summariesCreated: NewSummary[];
  summariesPending: number;
};

export const REPORT_FILE = path.join(PATHS.work, "report.md");

const THEME_LABEL: Record<string, string> = {
  economy: "Économie et emploi",
  social: "Social et santé",
  ecology: "Écologie et énergie",
  security: "Sécurité et justice",
  immigration: "Immigration",
  education: "Éducation et culture",
  international: "International et défense",
  institutions: "Institutions",
};

/**
 * Rapport de l'exécution, utilisé comme description de la pull request :
 * ce qui a changé et, surtout, ce qu'un humain doit relire avant publication.
 */
export function writeReport(r: RunReport): string {
  const lines: string[] = [];
  lines.push("## Mise à jour automatique des votes", "");
  lines.push(
    `- **${r.scrutinsAdded}** nouveaux scrutins (${r.scrutinsTotal} au total)`,
  );
  lines.push(
    `- **${r.textsClassified.length}** nouveaux textes classés par thème`,
  );
  if (r.textsWithoutTheme > 0) {
    lines.push(
      `- ⚠️ **${r.textsWithoutTheme}** textes sans thème (à classer dans \`pipeline/overrides/themes.json\`)`,
    );
  }
  lines.push(
    `- **${r.summariesCreated.length}** nouveaux résumés générés par IA`,
  );
  if (r.summariesPending > 0) {
    lines.push(
      `- ⚠️ **${r.summariesPending}** textes toujours sans résumé (clé API absente ou limite atteinte)`,
    );
  }
  lines.push("");

  if (r.textsClassified.length > 0) {
    lines.push(
      "### Classement par thème à vérifier",
      "",
      "Classement automatique par mots-clés : corriger au besoin dans `pipeline/overrides/themes.json`.",
      "",
    );
    for (const t of r.textsClassified) {
      lines.push(
        `- [ ] **${t.themeId ? THEME_LABEL[t.themeId] : "sans thème"}** : ${t.name}`,
      );
    }
    lines.push("");
  }

  if (r.summariesCreated.length > 0) {
    lines.push(
      "### Résumés à relire",
      "",
      "Rédigés par un modèle d'après l'intitulé officiel, **non relus**. Vérifier qu'aucun détail ne dépasse l'intitulé et que le ton est neutre.",
      "",
    );
    for (const s of r.summariesCreated) {
      lines.push(`- [ ] **${s.title}**`, `  > ${s.summary}`);
    }
    lines.push("");
  }

  const text = lines.join("\n") + "\n";
  ensureDir(path.dirname(REPORT_FILE));
  fs.writeFileSync(REPORT_FILE, text);
  return text;
}
