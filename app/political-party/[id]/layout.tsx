import Link from "next/link";
import { notFound } from "next/navigation";
import { getParties, getParty } from "@/lib/api";
import { PartyLogo } from "@/components/party-logo";
import { TabNav } from "@/components/tab-nav";

export async function generateStaticParams() {
  const parties = await getParties();
  return parties.map((p) => ({ id: p.id }));
}

export default async function PartyLayout({
  children,
  params,
}: LayoutProps<"/political-party/[id]">) {
  const { id } = await params;
  const party = await getParty(id);
  if (!party) notFound();

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-5 px-6 pb-14 pt-6">
      <Link href="/" className="text-[15px] font-medium">
        ← Tous les partis
      </Link>

      <section className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <PartyLogo party={party} width={120} height={72} />
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[40px] font-bold leading-[1.1] tracking-[-0.02em]">
              {party.name}
            </h1>
            <div className="text-base text-muted">
              {party.role === "majority" ? "Majorité en place" : "Opposition"}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-start gap-2.5">
          <div className="text-[15px]">
            <span className="text-muted">Candidat pour 2027 : </span>
            <strong>
              {party.candidate ?? "[Candidat déclaré ou « aucun à ce jour »]"}
            </strong>
          </div>
          {party.program.status === "published" ? (
            <div
              className={`rounded-[10px] px-3.5 py-2.5 text-sm font-semibold ${
                party.program.analysis === "available"
                  ? "bg-[#E3F3EF] text-[#0B4F44]"
                  : "bg-[#E8EEFC] text-[#16379A]"
              }`}
            >
              Programme publié : {party.program.publishedAt}
              {party.program.analysis === "pending" && " · analyse à venir"}
              {party.program.url && (
                <>
                  {" · "}
                  <a
                    href={party.program.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="!text-inherit underline"
                  >
                    Lire le programme
                  </a>
                </>
              )}
            </div>
          ) : (
            <div className="rounded-[10px] border border-dashed border-[#C98A1B] bg-[#FDF1DC] px-3.5 py-2.5 text-sm font-semibold text-[#6B4100]">
              Programme non publié à ce jour · dernière vérification le{" "}
              {party.program.lastCheckedAt}
            </div>
          )}
        </div>
      </section>

      <TabNav
        partyId={party.id}
        convictionCount={
          party.convictionsCoverage === "incomplete" &&
          party.finalConvictionCount === 0
            ? null
            : party.finalConvictionCount
        }
      />
      {children}

      <p className="text-[13px] leading-normal text-muted">
        Une erreur ? <Link href="/methodology">Signalez-la</Link> : chaque
        information est sourcée et corrigée après vérification.
      </p>
    </main>
  );
}
