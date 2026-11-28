import type { LinkedVote, Proposition, PropositionStatus } from "@/lib/types";
import { THEMES } from "@/lib/data/themes";

/** DONNÉES FICTIVES : textes entre crochets, à remplacer par le pipeline. */

function vote(
  n: number,
  position: LinkedVote["position"],
  result: LinkedVote["result"],
  positionDetail?: string,
): LinkedVote {
  return {
    scrutinNumber: `[n°${n}]`,
    date: "[date]",
    title: "[Intitulé du texte ou de l'amendement]",
    position,
    positionDetail,
    result,
    url: "#",
  };
}

const TEMPLATES: {
  status: PropositionStatus;
  confidence: Proposition["matchConfidence"];
  votes: LinkedVote[];
}[] = [
  {
    status: "voted-for",
    confidence: "high",
    votes: [vote(1, "for", "adopted")],
  },
  {
    status: "voted-against",
    confidence: "medium",
    votes: [vote(2, "against", "rejected")],
  },
  {
    status: "ambiguous",
    confidence: "low",
    votes: [vote(3, "split", "adopted", "[x] pour, [y] contre")],
  },
  {
    status: "proposed-rejected",
    confidence: "high",
    votes: [vote(4, "for", "rejected")],
  },
  { status: "no-vote", confidence: null, votes: [] },
];

export function buildPropositions(
  partyId: string,
  themeId: string,
): Proposition[] {
  const theme = THEMES.find((t) => t.id === themeId);
  if (!theme) return [];
  return TEMPLATES.map((tpl, i) => ({
    id: `${partyId}-${themeId}-${i + 1}`,
    themeId,
    text: `[Proposition ${i + 1} du programme, thème « ${theme.name} »]`,
    sourceLabel: `Programme p. ${10 + i * 7}`,
    status: tpl.status,
    matchConfidence: tpl.confidence,
    linkedVotes: tpl.votes,
  }));
}
