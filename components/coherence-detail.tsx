import type { MeasureCoherence } from "@/lib/api";
import {
  MIN_COUNTED_VOTES,
  type CoherenceVerdict,
  type ThemeCoherence,
} from "@/pipeline/matching/build";

const VERDICTS: { verdict: CoherenceVerdict; title: string }[] = [
  { verdict: "coherent", title: "Votes dans le sens du programme" },
  { verdict: "contrary", title: "Votes contraires au programme" },
  { verdict: "abstention", title: "Abstentions (non comptées)" },
  {
    verdict: "own-amendment",
    title: "Amendements déposés par le groupe (non comptés)",
  },
  {
    verdict: "not-counted",
    title: "Liens partiels ou incertains (non comptés)",
  },
];

const POSITION: Record<string, string> = {
  pour: "a voté pour",
  contre: "a voté contre",
  abstention: "s'est abstenu",
};

export function CoherenceDetail({
  theme,
  measures,
  themeColor,
}: {
  theme: ThemeCoherence;
  measures: MeasureCoherence[];
  themeColor: string;
}) {
  const counted = theme.coherent + theme.contrary;
  return (
    <section
      id="coherence"
      className="flex flex-col gap-4 border-t border-line pt-8"
    >
      <h2 className="flex items-center gap-3 font-display text-[28px] font-medium">
        <span
          className="h-7 w-1.5 rounded-full"
          style={{ background: themeColor }}
        />
        Cohérence entre le programme et les votes : {theme.score} %
      </h2>
      <p className="text-[15px] leading-normal">
        Sur ce thème, le groupe a voté {theme.coherent} fois dans le sens de son
        programme et {theme.contrary} fois contre, soit {theme.coherent} votes
        cohérents sur {counted} votes comptés.
      </p>
      <details className="rounded-xl border border-line bg-surface p-4 text-[15px]">
        <summary className="min-h-11 cursor-pointer font-medium">
          Voir les votes et le calcul
        </summary>
        <div className="mt-3 flex flex-col gap-5 leading-normal">
          <p className="text-sm text-muted">
            Calcul : votes cohérents ÷ (votes cohérents + votes contraires) ={" "}
            {theme.coherent} ÷ {counted} = {theme.score} %. Ne sont comptés que
            les votes sur l&apos;ensemble d&apos;une loi et sur les amendements
            d&apos;autres groupes ou du gouvernement, quand le texte agit
            directement sur la mesure. Un groupe vote presque toujours pour ses
            propres amendements : ils sont listés sans être comptés. Les liens
            entre mesures et votes sont proposés par IA puis relus avant
            publication. Pas de score sous {MIN_COUNTED_VOTES} votes comptés.
          </p>
          {VERDICTS.map(({ verdict, title }) => {
            const rows = measures.flatMap((m) =>
              m.votes
                .filter((v) => v.verdict === verdict)
                .map((v) => ({ m, v })),
            );
            if (!rows.length) return null;
            return (
              <div key={verdict} className="flex flex-col gap-2">
                <h3 className="font-semibold">
                  {title} ({rows.length})
                </h3>
                <ul className="flex flex-col gap-3">
                  {rows.map(({ m, v }) => (
                    <li
                      key={`${m.measureId}-${v.label}`}
                      className="rounded-lg bg-ground p-3 text-sm"
                    >
                      <p className="font-medium">Mesure : {m.text}</p>
                      <p>
                        {v.url ? <a href={v.url}>{v.label}</a> : v.label}
                        {v.position && ` — le groupe ${POSITION[v.position]}`}
                        {v.date &&
                          ` (${new Date(v.date).toLocaleDateString("fr-FR")})`}
                      </p>
                      <p className="text-muted">
                        {v.stance === "supports"
                          ? "Va dans le sens de la mesure"
                          : "Va contre la mesure"}{" "}
                        : {v.rationale}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </details>
    </section>
  );
}
