import { getThemeShares, getVoteTotals, getVotesMeta } from "@/lib/api";
import { votesBrief } from "@/lib/brief";
import { Panel } from "@/components/panel";
import { VotesView } from "@/components/votes-views";

export default async function VotesPage({
  params,
}: PageProps<"/political-party/[id]/votes">) {
  const { id } = await params;
  const [laws, all, totals, meta] = await Promise.all([
    getThemeShares(id, "laws"),
    getThemeShares(id, "all"),
    getVoteTotals(id),
    getVotesMeta(),
  ]);
  return (
    <Panel
      title="Les votes"
      intro="Répartition par thème des votes du groupe à l'Assemblée nationale."
    >
      <VotesView
        partyId={id}
        shares={{ laws, all }}
        briefs={{
          laws: votesBrief(laws, "laws", totals.laws),
          all: votesBrief(all, "all", totals.all),
        }}
        totals={totals}
        meta={meta}
      />
    </Panel>
  );
}
