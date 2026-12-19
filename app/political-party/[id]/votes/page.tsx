import { getScopedShares } from "@/lib/api";
import { votesBrief } from "@/lib/brief";
import { Panel } from "@/components/panel";
import { VotesView } from "@/components/votes-views";

export default async function VotesPage({
  params,
}: PageProps<"/political-party/[id]/votes">) {
  const { id } = await params;
  const { shares, totals, meta } = await getScopedShares(id);
  return (
    <Panel
      title="Les votes"
      intro="Répartition par thème des votes du groupe à l'Assemblée nationale."
    >
      <VotesView
        partyId={id}
        shares={shares}
        briefs={{
          laws: votesBrief(shares.laws, "laws", totals.laws),
          all: votesBrief(shares.all, "all", totals.all),
        }}
        totals={totals}
        meta={meta}
      />
    </Panel>
  );
}
