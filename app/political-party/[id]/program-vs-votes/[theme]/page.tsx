import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getThemeVotes,
  getParty,
  getPropositions,
  getTheme,
  getThemes,
  getThemeShares,
} from "@/lib/api";
import { STATUS_LABEL, tint } from "@/lib/labels";
import type { PropositionStatus } from "@/lib/types";
import { BriefBox } from "@/components/brief-box";
import { PropositionList } from "@/components/proposition-list";
import { ScopedValue } from "@/components/scope";
import { programAnalysis } from "@/lib/program";
import { VotesByPosition } from "@/components/votes-by-position";

export async function generateStaticParams() {
  const themes = await getThemes();
  return themes.map((t) => ({ theme: t.id }));
}

export default async function ThemePage({
  params,
}: PageProps<"/political-party/[id]/program-vs-votes/[theme]">) {
  const { id, theme: themeId } = await params;
  const [party, theme] = await Promise.all([getParty(id), getTheme(themeId)]);
  if (!party || !theme) notFound();

  const [laws, all] = await Promise.all([
    getThemeShares(id, "laws"),
    getThemeShares(id, "all"),
  ]);
  const share = laws.find((s) => s.theme.id === theme.id)!;
  const shareAll = all.find((s) => s.theme.id === theme.id)!;
  const analysis = programAnalysis(party.program);
  const published = analysis === "available";
  const { propositions, sectionIntros } = published
    ? await getPropositions(id, theme.id)
    : { propositions: [], sectionIntros: {} };
  const themeVotes = await getThemeVotes(id, theme.id);

  const count = (s: PropositionStatus) =>
    propositions.filter((p) => p.status === s).length;
  const unmatched =
    propositions.length > 0 &&
    propositions.every((p) => p.status === "not-matched");
  const summary = unmatched
    ? `${propositions.length} mesures du programme sur ce thème (dont ${propositions.filter((p) => p.isKey).length} mesures phares). Le rapprochement avec les votes n'est pas encore réalisé.`
    : `${propositions.length} propositions analysées sur ce thème : ${count("voted-for")} votée, ${count("voted-against")} votée contre, ${count("proposed-rejected")} rejetée alors que le groupe la défendait, ${count("ambiguous")} ambiguë et ${count("no-vote")} sans vote correspondant.`;

  return (
    <div className="flex flex-col gap-8">
      <Link
        href={`/political-party/${id}/program-vs-votes`}
        className="text-[15px] font-medium"
      >
        ← Programme vs votes
      </Link>

      <section
        className="flex flex-wrap items-end justify-between gap-5 rounded-2xl p-6"
        style={{
          background: tint(theme.color, 14),
          border: `1px solid ${tint(theme.color, 40)}`,
        }}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
            <span
              className="size-4 rounded-full"
              style={{ background: theme.color }}
            />
            Thème · {party.name}
          </div>
          <h2 className="font-display text-[40px] font-medium leading-[1.1] tracking-[-0.02em]">
            {theme.name}
          </h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <Stat
            color={theme.color}
            value={
              share.programShare === null ? "—" : `${share.programShare} %`
            }
            label="du programme"
          />
          <Stat
            color={theme.color}
            value={
              <ScopedValue
                values={{
                  laws: `${share.voteShare} %`,
                  all: `${shareAll.voteShare} %`,
                }}
              />
            }
            label="des votes"
          />
        </div>
      </section>

      {published ? (
        <>
          <BriefBox background={tint(theme.color, 10)}>
            <div>{summary}</div>
          </BriefBox>
          <PropositionList
            propositions={propositions}
            sectionIntros={sectionIntros}
            themeColor={theme.color}
          />
        </>
      ) : (
        <BriefBox background={tint(theme.color, 10)}>
          <div>
            {analysis === "pending"
              ? "Le programme de ce parti est publié mais pas encore analysé : seuls ses votes sur ce thème sont affichés ci-dessous."
              : "Le programme de ce parti n'est pas encore publié : seuls ses votes sur ce thème sont affichés ci-dessous."}
          </div>
        </BriefBox>
      )}

      <section className="flex flex-col gap-4 border-t border-line pt-8">
        <div className="flex flex-col gap-1.5">
          <h2 className="flex items-center gap-3 font-display text-[28px] font-medium">
            <span
              className="h-7 w-1.5 rounded-full"
              style={{ background: theme.color }}
            />
            Les votes du groupe sur ce thème
          </h2>
          <p className="text-[15px] leading-normal text-muted">
            Position majoritaire du groupe sur l&apos;ensemble d&apos;un texte
            ou sur une motion, du plus récent au plus ancien. Les amendements et
            les articles ne sont pas listés ici. Données de l&apos;Assemblée
            nationale ; le rapprochement avec les propositions du programme
            n&apos;est pas encore automatisé.
          </p>
        </div>
        {themeVotes.length === 0 ? (
          <p className="text-[15px] text-muted">
            Aucun vote d&apos;ensemble sur ce thème dans la période couverte.
          </p>
        ) : (
          <VotesByPosition votes={themeVotes} />
        )}
      </section>

      <p className="max-w-[760px] text-[13px] leading-normal text-muted">
        Un vote contre un amendement ou un texte ne signifie pas toujours un
        rejet de l&apos;idée : les votes techniques, procéduraux ou budgétaires
        sont signalés comme « {STATUS_LABEL.ambiguous.toLowerCase()} ».{" "}
        <Link href="/methodology">Lire la méthodologie</Link>
      </p>
    </div>
  );
}

function Stat({
  value,
  label,
  color,
}: {
  value: React.ReactNode;
  label: string;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface px-5 py-3.5">
      <div className="font-display text-[28px] font-medium" style={{ color }}>
        {value}
      </div>
      <div className="text-[13px] text-muted">{label}</div>
    </div>
  );
}
