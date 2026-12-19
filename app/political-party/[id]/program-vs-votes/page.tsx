import { getParty, getScopedShares } from "@/lib/api";
import { programAnalysis } from "@/lib/program";
import { compareBrief } from "@/lib/brief";
import { Panel } from "@/components/panel";
import { CompareView } from "@/components/votes-views";

export default async function ProgramVsVotesPage({
  params,
}: PageProps<"/political-party/[id]/program-vs-votes">) {
  const { id } = await params;
  const [party, { shares, totals, meta }] = await Promise.all([
    getParty(id),
    getScopedShares(id),
  ]);
  const analysis = programAnalysis(party!.program);
  return (
    <Panel
      title="Ce qu'il promet, ce qu'il vote"
      intro="Part de chaque thème dans le programme et dans les votes à l'Assemblée nationale. Survolez une part, ou une ligne du tableau, pour comparer."
    >
      <CompareView
        partyId={id}
        shares={shares}
        briefs={{
          laws: compareBrief(shares.laws, "laws", totals.laws, analysis),
          all: compareBrief(shares.all, "all", totals.all, analysis),
        }}
        totals={totals}
        meta={meta}
        analysis={analysis}
      />
    </Panel>
  );
}
