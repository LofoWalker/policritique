import type { VotesMeta } from "@/lib/data/votes";
import type { VoteScope } from "@/lib/types";

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** Provenance, fraîcheur et périmètre des votes, sous les vues qui les utilisent. */
export function VotesSourceNote({
  meta,
  scope,
}: {
  meta: VotesMeta;
  scope: VoteScope;
}) {
  return (
    <p className="text-[13px] leading-normal text-muted">
      Votes : Assemblée nationale (open data), {meta.legislature}
      <sup>e</sup> législature, du {fmt(meta.period.from)} au{" "}
      {fmt(meta.period.to)} · mis à jour le {fmt(meta.generatedAt)}.{" "}
      {scope === "laws"
        ? "Seuls les votes sur l'ensemble d'une loi sont comptés."
        : "Tous les scrutins sont comptés, amendements compris."}{" "}
      Part de chaque thème calculée sur les votes classés ; le classement par
      thème est automatique et peut se tromper.
    </p>
  );
}
