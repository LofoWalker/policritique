import type { Metadata } from "next";
import { PARTIES } from "@/lib/data/parties";
import { readProgram } from "@/lib/data/programs";
import { readVotesMeta } from "@/lib/data/votes";
import { formatNumber } from "@/lib/labels";

export const metadata: Metadata = { title: "Sources" };

const H2 = "mt-6 font-display text-2xl font-medium";

const AN_DATASETS = [
  {
    name: "Scrutins publics",
    url: "https://data.assemblee-nationale.fr/travaux-parlementaires/votes",
  },
  {
    name: "Députés, mandats et groupes",
    url: "https://data.assemblee-nationale.fr/acteurs/deputes-en-exercice",
  },
];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { dateStyle: "long" });

export default function SourcesPage() {
  const meta = readVotesMeta();

  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-4 px-6 py-14 text-base leading-normal">
      <h1 className="font-display text-[40px] font-medium">Sources</h1>

      <h2 className={H2}>Votes</h2>
      <p>
        Open data de l&apos;Assemblée nationale, {meta.legislature}e
        législature, sous Licence Ouverte 2.0 :{" "}
        {formatNumber(meta.scrutinsInStore)} scrutins, du{" "}
        {formatDate(meta.period.from)} au {formatDate(meta.period.to)}. Mise à
        jour le {formatDate(meta.generatedAt)}.
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {AN_DATASETS.map((d) => (
          <li key={d.url}>
            <a href={d.url}>{d.name}</a>
          </li>
        ))}
      </ul>

      <h2 className={H2}>Programmes</h2>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {PARTIES.map((party) => {
          const program = readProgram(party.id);
          const first = program?.measures[0];
          const url = first?.sourceUrl ?? first?.archiveUrl;
          return (
            <li key={party.id}>
              <span className="font-medium">{party.name}</span> :{" "}
              {program && url ? (
                <>
                  <a href={url}>programme officiel</a>
                  <span className="text-muted">
                    {" "}
                    ({formatNumber(program.extractedMeasures)} mesures lues sur{" "}
                    {formatNumber(program.announcedMeasures)})
                  </span>
                </>
              ) : (
                <span className="text-muted">pas encore analysé</span>
              )}
            </li>
          );
        })}
      </ul>

      <h2 className={H2}>Condamnations</h2>
      <p>
        Presse nationale et régionale, sites juridiques et, quand elles sont
        publiées, décisions de justice. Wikidata sert à repérer les personnes à
        vérifier, jamais de preuve. Chaque condamnation affichée renvoie vers
        ses propres sources.
      </p>
    </main>
  );
}
