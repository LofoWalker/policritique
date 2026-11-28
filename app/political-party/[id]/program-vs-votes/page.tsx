import {
  getParty,
  getThemeShares,
  getVoteTotals,
  getVotesMeta,
} from "@/lib/api";
import { programAnalysis } from "@/lib/program";
import { compareBrief } from "@/lib/brief";
import { Panel } from "@/components/panel";
import { CompareView } from "@/components/votes-views";

export default async function ProgramVsVotesPage({
  params,
}: PageProps<"/political-party/[id]/program-vs-votes">) {
  const { id } = await params;
  const party = await getParty(id);
  const analysis = party ? programAnalysis(party.program) : "unpublished";
  const [laws, all, totals, meta] = await Promise.all([
    getThemeShares(id, "laws"),
    getThemeShares(id, "all"),
    getVoteTotals(id),
    getVotesMeta(),
  ]);
  return (
    <Panel
      title="Ce qu'il promet, ce qu'il vote"
      intro="Part de chaque thème dans le programme et dans les votes à l'Assemblée nationale. Survolez une part, ou une ligne du tableau, pour comparer."
    >
      <CompareView
        partyId={id}
        shares={{ laws, all }}
        briefs={{
          laws: compareBrief(laws, "laws", totals.laws, analysis),
          all: compareBrief(all, "all", totals.all, analysis),
        }}
        totals={totals}
        meta={meta}
        analysis={analysis}
      />
    </Panel>
  );
}
