import path from "node:path";

const ROOT = process.cwd();

export const PATHS = {
  raw: path.join(ROOT, "pipeline/raw"),
  work: path.join(ROOT, "pipeline/work"),
  overrides: path.join(ROOT, "pipeline/overrides"),
  generated: path.join(ROOT, "data/generated"),
};

export const LEGISLATURE = 17;

/** Sources open data de l'Assemblée nationale (législature en cours). */
export const SOURCES = {
  scrutins: {
    id: "scrutins",
    url: `https://data.assemblee-nationale.fr/static/openData/repository/${LEGISLATURE}/loi/scrutins/Scrutins.json.zip`,
    file: "scrutins.zip",
  },
  organes: {
    id: "organes",
    url: `https://data.assemblee-nationale.fr/static/openData/repository/${LEGISLATURE}/amo/deputes_actifs_mandats_actifs_organes/AMO10_deputes_actifs_mandats_actifs_organes.json.zip`,
    file: "organes.zip",
  },
  // Historique de tous les acteurs et mandats (députés depuis la XIe législature) :
  // sert à savoir si une personne condamnée est toujours députée.
  acteurs: {
    id: "acteurs",
    url: `https://data.assemblee-nationale.fr/static/openData/repository/${LEGISLATURE}/amo/tous_acteurs_mandats_organes_xi_legislature/AMO30_tous_acteurs_tous_mandats_tous_organes_historique.json.zip`,
    file: "acteurs.zip",
  },
} as const;

/**
 * Correspondance parti du site → groupe parlementaire (identifiant d'organe AN).
 * Le groupe peut réunir plusieurs partis (ex. EPR) : c'est la maille des votes.
 */
export const PARTY_GROUPS: Record<string, { groupId: string; note?: string }> =
  {
    renaissance: {
      groupId: "PO845407", // Ensemble pour la République (EPR)
      note: "Le groupe EPR réunit aussi des députés d'autres partis alliés.",
    },
    "rassemblement-national": { groupId: "PO845401" }, // Rassemblement National
    "la-france-insoumise": { groupId: "PO845413" }, // LFI - Nouveau Front Populaire
    "les-ecologistes": { groupId: "PO845439" }, // Écologiste et Social
    "parti-socialiste": {
      groupId: "PO845419", // Socialistes et apparentés
      note: "Le groupe Socialistes et apparentés réunit le PS et des apparentés, dont Place publique.",
    },
    horizons: {
      groupId: "PO845470", // Horizons & Indépendants
      note: "Le groupe Horizons & Indépendants réunit aussi des députés non membres d'Horizons.",
    },
    "les-republicains": {
      groupId: "PO845425", // Droite Républicaine
      note: "Le groupe Droite Républicaine réunit les députés LR et apparentés.",
    },
  };
