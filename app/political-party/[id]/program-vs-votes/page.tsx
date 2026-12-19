import Link from "next/link";
import { getCoherenceOverview, getParty } from "@/lib/api";
import { programAnalysis } from "@/lib/program";
import { tint } from "@/lib/labels";
import { BriefBox } from "@/components/brief-box";
import { Panel } from "@/components/panel";
import { MIN_COUNTED_VOTES } from "@/pipeline/matching/build";

export default async function ProgramVsVotesPage({
  params,
}: PageProps<"/political-party/[id]/program-vs-votes">) {
  const { id } = await params;
  const [party, overview] = await Promise.all([
    getParty(id),
    getCoherenceOverview(id),
  ]);
  const analysis = programAnalysis(party!.program);
  const scored = overview.filter((t) => t.coherence?.score != null);
  return (
    <Panel
      title="Ce qu'il promet, ce qu'il vote"
      intro={`Pour chaque thème, part des votes du groupe qui vont dans le sens de son programme. Pas de score sous ${MIN_COUNTED_VOTES} votes liés au programme. Choisissez un thème pour voir les votes et le calcul.`}
    >
      {analysis !== "available" ? (
        <BriefBox>
          <div>
            {analysis === "pending"
              ? "Le programme de ce parti est publié mais pas encore analysé : la cohérence avec ses votes sera ajoutée dès son analyse."
              : "Le programme de ce parti n'est pas encore publié : la cohérence avec ses votes sera ajoutée dès sa publication."}
          </div>
        </BriefBox>
      ) : (
        <>
          {scored.length === 0 && (
            <BriefBox>
              <div>
                Le rapprochement entre le programme et les votes est en cours de
                relecture : aucun score n&apos;est encore publié.
              </div>
            </BriefBox>
          )}
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3">
            {overview.map(({ theme, measures, coherence }) => {
              const counted = coherence
                ? coherence.coherent + coherence.contrary
                : 0;
              return (
                <li key={theme.id}>
                  <Link
                    href={`/political-party/${id}/program-vs-votes/${theme.id}`}
                    className="flex h-full flex-col gap-2 rounded-[14px] border border-line bg-surface p-4 no-underline"
                    style={{ borderTop: `4px solid ${theme.color}` }}
                  >
                    <span className="text-[15px] font-medium text-ink">
                      {theme.name}
                    </span>
                    {coherence?.score != null ? (
                      <span
                        className="font-display text-[32px] font-medium"
                        style={{ color: theme.color }}
                      >
                        {coherence.score} %
                      </span>
                    ) : (
                      <span
                        className="rounded-lg px-2 py-1 text-sm text-muted"
                        style={{ background: tint(theme.color, 10) }}
                      >
                        Pas assez de votes liés
                      </span>
                    )}
                    <span className="text-[13px] text-muted">
                      {measures} mesures
                      {counted > 0 &&
                        ` · ${counted} vote${counted > 1 ? "s comptés" : " compté"}`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
}
