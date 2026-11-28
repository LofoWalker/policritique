import { getParties } from "@/lib/api";
import { PartyCard } from "@/components/party-card";

export default async function HomePage() {
  const parties = await getParties();
  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-12 px-6 pb-[72px] pt-14">
      <section className="flex max-w-[760px] flex-col gap-4">
        <h1 className="font-display text-[52px] font-bold leading-[1.05] tracking-[-0.02em]">
          Ce qu&apos;ils promettent.
          <br />
          Ce qu&apos;ils votent.
        </h1>
        <p className="text-[19px] leading-normal text-muted">
          Pour chaque parti : la répartition thématique de son programme, celle
          de ses votes à l&apos;Assemblée nationale, et l&apos;historique de ses
          condamnations définitives. Des faits sourcés, sans score ni jugement.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h2 className="font-display text-[26px] font-bold">
            Les trois premiers partis
          </h2>
          <span className="text-sm text-muted">
            Les autres partis seront ajoutés ensuite.
          </span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
          {parties.map((party) => (
            <PartyCard key={party.id} party={party} />
          ))}
        </div>
      </section>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5 border-t border-line pt-10">
        {[
          [
            "1 · Le programme",
            "Chaque proposition est extraite du programme officiel, classée par thème, avec renvoi à la page source.",
          ],
          [
            "2 · Les votes",
            "Les scrutins publics de l'Assemblée nationale, rattachés au groupe du parti, avec le lien vers chaque scrutin.",
          ],
          [
            "3 · Les condamnations",
            "Seules les condamnations définitives sont comptées. Les procédures en appel sont affichées à part.",
          ],
        ].map(([title, text]) => (
          <div key={title} className="flex flex-col gap-2">
            <div className="font-display text-lg font-bold">{title}</div>
            <div className="text-[15px] leading-normal text-muted">{text}</div>
          </div>
        ))}
      </section>
    </main>
  );
}
