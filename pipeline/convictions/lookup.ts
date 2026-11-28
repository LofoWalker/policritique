import { loadActors } from "./office";

/**
 * Cherche un député dans l'open data de l'Assemblée pour obtenir son identifiant
 * (champ `anActorId` des condamnations). Plusieurs homonymes sont possibles :
 * choisir selon la date de naissance et les législatures, jamais au hasard.
 *
 *   npm run convictions:lookup -- "Nom"
 */
const query = process.argv.slice(2).join(" ").trim();
if (!query) {
  console.error('Usage : npm run convictions:lookup -- "Nom"');
  process.exit(1);
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

const matches = loadActors().filter((a) =>
  norm(a.fullName).includes(norm(query)),
);
if (matches.length === 0) {
  console.log(
    "Aucun député trouvé (sénateur, eurodéputé ou ministre : saisie manuelle).",
  );
}
for (const a of matches) {
  const mandates = a.deputyMandates
    .map(
      (m) =>
        `${m.legislature}e (${m.start.slice(0, 7)} → ${m.end ? m.end.slice(0, 7) : "en cours"})`,
    )
    .join(", ");
  console.log(
    `${a.id}  ${a.fullName}  né(e) le ${a.birthDate ?? "?"}  ${mandates || "aucun mandat de député"}`,
  );
}
