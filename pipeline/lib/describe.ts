import { textKey, textNameOf } from "./scrutin-text";
import type { Scrutin } from "../normalize";

/**
 * Présentation lisible d'un scrutin à partir de son intitulé officiel :
 * titre nettoyé, étiquettes de procédure expliquées, et explication toute
 * faite pour les motions (types peu nombreux, définitions stables).
 * Le résumé d'un texte de loi, lui, vient de pipeline/overrides/summaries.json.
 */
export type VoteDescription = {
  headline: string;
  tags: string[];
  /** Explication fixe (motions). Les résumés de lois sont ajoutés au build. */
  explanation: string | null;
  /** Clé du texte législatif concerné, pour retrouver son résumé. */
  textKey: string | null;
};

const CMP = /\s*\((?:texte de la commission mixte paritaire)\)/i;
const SENATE = /,?\s*adopt[ée]e? par le s[ée]nat/i;
const SECOND = /\s*\(seconde d[ée]lib[ée]ration\)/i;

const upperFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function textKind(name: string): string {
  const n = name.toLowerCase();
  if (n.startsWith("projet de loi organique")) return "Projet de loi organique";
  if (n.startsWith("proposition de loi organique"))
    return "Proposition de loi organique";
  if (n.startsWith("projet de loi")) return "Projet de loi";
  if (n.startsWith("proposition de loi")) return "Proposition de loi";
  if (n.includes("résolution")) return "Résolution";
  return "Texte";
}

/** Titre d'un texte sans mentions de procédure + étiquettes correspondantes. */
function cleanText(name: string): { title: string; tags: string[] } {
  const tags: string[] = [];
  if (CMP.test(name)) tags.push("Version commune Assemblée–Sénat");
  if (SENATE.test(name)) tags.push("Texte venu du Sénat");
  if (SECOND.test(name)) tags.push("Seconde délibération");
  const title = name
    .replace(CMP, "")
    .replace(SENATE, "")
    .replace(SECOND, "")
    .trim();
  return { title: upperFirst(title), tags };
}

const MOTION_EXPLANATION = {
  censure:
    "Vote qui peut faire tomber le gouvernement : si la majorité des députés vote pour, le gouvernement doit démissionner.",
  rejet:
    "Demande de rejeter le texte sans l'examiner en détail : si elle est adoptée, le texte s'arrête là.",
  renvoi:
    "Demande de renvoyer le texte en commission pour le réexaminer avant tout vote : si elle est adoptée, l'examen est suspendu.",
  irrecevabilite:
    "Demande de déclarer le texte contraire à la Constitution : si elle est adoptée, le texte est écarté.",
} as const;

export function describeScrutin(s: Scrutin): VoteDescription {
  if (s.kind === "ensemble" && s.textName) {
    const { title, tags } = cleanText(s.textName);
    return {
      headline: title,
      tags: ["Vote final sur le texte", textKind(s.textName), ...tags],
      explanation: null,
      textKey: textKey(s.textName),
    };
  }

  if (s.kind === "motion") {
    const t = s.title.toLowerCase();
    const target = textNameOf(s.title);
    const targetClean = target ? cleanText(target).title : null;
    const about = targetClean ? ` — ${targetClean}` : "";
    const common = { textKey: target ? textKey(target) : null };
    if (t.includes("motion de censure"))
      return {
        headline: "Motion de censure contre le gouvernement",
        tags: ["Motion"],
        explanation: MOTION_EXPLANATION.censure,
        textKey: null,
      };
    if (t.includes("rejet préalable"))
      return {
        headline: `Motion de rejet préalable${about}`,
        tags: ["Motion"],
        explanation: MOTION_EXPLANATION.rejet,
        ...common,
      };
    if (t.includes("renvoi en commission"))
      return {
        headline: `Motion de renvoi en commission${about}`,
        tags: ["Motion"],
        explanation: MOTION_EXPLANATION.renvoi,
        ...common,
      };
    if (t.includes("irrecevabilité"))
      return {
        headline: `Motion d'irrecevabilité${about}`,
        tags: ["Motion"],
        explanation: MOTION_EXPLANATION.irrecevabilite,
        ...common,
      };
  }

  return {
    headline: upperFirst(s.title),
    tags: [],
    explanation: null,
    textKey: s.textName ? textKey(s.textName) : null,
  };
}
