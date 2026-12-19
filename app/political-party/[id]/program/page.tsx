import Link from "next/link";
import { getParty, getProgramInfo, getThemeShares } from "@/lib/api";
import { programAnalysis } from "@/lib/program";
import { programBrief } from "@/lib/brief";
import { BriefBox } from "@/components/brief-box";
import { Panel } from "@/components/panel";
import { SingleExplorer } from "@/components/single-explorer";

export default async function ProgramPage({
  params,
}: PageProps<"/political-party/[id]/program">) {
  const { id } = await params;
  const [party, shares, info] = await Promise.all([
    getParty(id),
    getThemeShares(id),
    getProgramInfo(id),
  ]);
  const { program } = party!;
  const analysis = programAnalysis(program);

  return (
    <Panel
      title="Le programme"
      intro="Répartition des propositions du programme par thème."
    >
      {analysis === "available" ? (
        <>
          <BriefBox>
            <div>{programBrief(shares)}</div>
          </BriefBox>
          <SingleExplorer partyId={id} shares={shares} kind="program" />
          {info && (
            <p className="text-[13px] leading-normal text-muted">
              {info.edition}, d&apos;après les copies archivées du site du
              parti. {info.note} Les mesures sont classées par thème
              automatiquement
              {info.reviewed ? "." : ", sans relecture."}
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#B5BCC9] px-6 py-12 text-center">
          <div className="font-display text-2xl font-medium">
            {analysis === "pending"
              ? "Programme publié, analyse à venir"
              : "Pas encore de programme"}
          </div>
          <div className="max-w-[480px] text-[15px] leading-normal text-muted">
            {analysis === "pending"
              ? "Le programme est publié mais nous ne l'avons pas encore analysé : la répartition par thème sera ajoutée prochainement. En attendant, ses votes sont consultables."
              : "Ce parti n'a pas publié son programme pour 2027. Nous l'ajouterons dès sa publication ; en attendant, ses votes sont consultables."}
          </div>
          {program.status === "published" && program.url && (
            <a
              href={program.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[15px] font-medium"
            >
              Lire le programme officiel
            </a>
          )}
          <Link
            href={`/political-party/${id}/votes`}
            className="mt-2 flex min-h-11 items-center rounded-[10px] bg-ink px-5 text-[15px] font-medium !text-white no-underline"
          >
            Voir les votes
          </Link>
        </div>
      )}
    </Panel>
  );
}
