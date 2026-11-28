# Pipeline des votes

Récupère les scrutins publics de l'Assemblée nationale (open data, législature 17),
les classe par thème et produit les JSON lus par le site.

```bash
npm run pipeline                 # tout ; télécharge seulement si la source a changé
npm run pipeline -- --force      # force le téléchargement
npm run pipeline -- --offline    # retraite le brut déjà présent, sans réseau
```

## Étapes

| Étape     | Fichier        | Entrée → sortie                                                                              |
| --------- | -------------- | -------------------------------------------------------------------------------------------- |
| fetch     | `fetch.ts`     | sources AN → `pipeline/raw/*.zip` + `manifest.json` (ETag, empreinte SHA-256)                |
| normalize | `normalize.ts` | zip → `pipeline/work/scrutins.json` (incrémental : seuls les nouveaux scrutins sont ajoutés) |
| classify  | `classify.ts`  | texte législatif → thème → `data/generated/text-themes.json`                                 |
| build     | `build.ts`     | agrégation par parti → `data/generated/votes/<parti>.json` + `meta.json`                     |

`pipeline/raw/` et `pipeline/work/` sont ignorés par git (volumineux, reconstructibles).
`data/generated/` est versionné : chaque mise à jour des données se relit comme un diff.

## Choix à connaître

- **Maille = groupe parlementaire.** `config.ts` relie chaque parti du site à un groupe AN
  (`PARTY_GROUPS`). Le groupe EPR réunit aussi d'autres partis que Renaissance.
- **Un scrutin compte** pour un groupe s'il a au moins une voix exprimée (pour, contre, abstention).
- **Classement par texte, pas par scrutin** : un texte regroupe des centaines d'amendements.
  Priorité : `manual` > `llm` > `keywords`. Un classement manuel ou LLM n'est jamais écrasé
  par les mots-clés.
- **Corriger un classement** : ajouter `{ "<clé du texte>": "<themeId>" }` dans
  `pipeline/overrides/themes.json` (la clé figure dans `data/generated/text-themes.json`),
  puis relancer `npm run pipeline -- --offline`.
- **Scrutins sans texte** : motions → `institutions`, autres → mots-clés sur l'intitulé.
- Les parts de votes sont calculées sur les scrutins **classés** ; les autres sont comptés à part
  (`totals.unclassified`).

## Automatisation (GitHub Actions)

`.github/workflows/update-data.yml` tourne chaque nuit (04:17 UTC) et à la demande
(onglet Actions → « Mise à jour des votes » → Run workflow) :

1. `npm run pipeline` : récupère les nouveaux scrutins, les classe, résume les nouveaux textes.
2. `npm run build` : vérifie que le site se construit avec les nouvelles données.
3. Ouvre (ou met à jour) une **pull request** `data/auto-update` avec le diff de `data/generated/`
   et de `pipeline/overrides/summaries.json`. **Rien n'est publié sans relecture** : le site ne
   change qu'à la fusion de la PR.

La description de la PR (`pipeline/work/report.md`) liste ce qu'il faut relire : nouveaux textes
classés par mots-clés et nouveaux résumés générés par IA, avec une case à cocher chacun.
Quand les données n'ont pas changé, `meta.json` reste identique et aucune PR n'est ouverte.

### Mise en place

- Pousser le dépôt sur GitHub.
- Réglages → Secrets and variables → Actions → ajouter le secret **`ANTHROPIC_API_KEY`**
  (facultatif : sans clé, les nouveaux textes restent sans résumé, ce que signale la PR).
- Réglages → Actions → General → « Allow GitHub Actions to create and approve pull requests ».

### Résumés générés par IA (`pipeline/summarize.ts`)

- Modèle `claude-opus-5-5`, sortie structurée (JSON validé), effort `low`, 20 textes par requête.
- Garde-fous : 80 résumés au plus par exécution, résumé rejeté s'il est vide ou dépasse ~45 mots,
  sauvegarde à chaque lot, arrêt propre si la limite de débit est atteinte.
- Chaque résumé est enregistré avec `method`, `model`, `generatedAt` et `reviewed: false`.
  Pour valider ou corriger : modifier le texte dans `pipeline/overrides/summaries.json` et
  passer `method` à `"manual"`, `reviewed` à `true`. Le site affiche « Résumé automatique, non relu »
  pour tout résumé de méthode `llm-assisted`.
- Les motions ont une explication fixe (`pipeline/lib/describe.ts`), sans IA.

### Limite connue

Les PR créées avec le `GITHUB_TOKEN` ne déclenchent pas d'autres workflows : le contrôle
de construction est donc fait dans le workflow de mise à jour lui-même, pas par `ci.yml`.

## Condamnations

Une condamnation nomme une personne. Les entrées collectées par IA sont publiées avec la mention
« Non relu par un humain » et leurs points à vérifier (`reviewNotes`) ; la relecture communautaire
remplace `verifiedBy: "[à valider]"` par le nom du relecteur.

| Étape      | Commande                                               | Rôle                                                                                                                                                                                        |
| ---------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Candidats  | `npm run convictions:candidates`                       | Interroge Wikidata et écrit `pipeline/work/conviction-candidates.md` : pistes à vérifier, **jamais publiées** (Wikidata ne donne ni la peine ni le caractère définitif et peut se tromper). |
| Saisie     | à la main                                              | Un cas par entrée dans `data/curated/convictions/<parti>.json`.                                                                                                                             |
| Validation | `npm run convictions` (inclus dans `npm run pipeline`) | Vérifie le format et les règles ci-dessous, puis écrit `data/generated/convictions/<parti>.json`. Échoue si une entrée est invalide.                                                        |

Règles imposées par `pipeline/convictions/schema.ts` :

- au moins une **source** par cas ; une condamnation **définitive** exige une décision de justice
  ou deux médias distincts ;
- décision datée **à partir de 2002** ;
- `partyId` = parti dont la personne est **membre aujourd'hui**, même si les faits sont antérieurs à son adhésion ;
  une source de moins de 12 mois doit établir cette appartenance (date dans `verifiedAt`) ; à défaut de presse,
  une page Wikipédia modifiée depuis moins de 12 mois est acceptée, signalée dans les notes de relecture ;
- `procedure` : `final` (seule comptée) ou non définitive, affichée à part avec son statut et la mention
  de présomption d'innocence : `first-instance`, `appeal-court`, `appeal-pending`, `cassation-pending`.
  Une décision non définitive exige au moins une source ; `procedureNote` précise le statut connu
  (ex. « appel annoncé par l'intéressé ») et `verifiedAt` indique à quelle date il a été vérifié ;
- `verifiedAt` et `verifiedBy` obligatoires.

### Propositions à relire

`data/curated/convictions/proposals/<parti>.json` contient des entrées **préparées mais non publiées**
(ce dossier n'est pas lu par le build). Chaque entrée porte des `reviewNotes` : ce qui n'a pas pu être
confirmé. Pour publier : relire les sources, corriger, remplacer `verifiedBy` par son nom, puis copier
l'entrée dans `data/curated/convictions/<parti>.json`. La clé `excluded` liste les pistes écartées faute
de source.

### « Toujours en place ? » (automatique pour les députés)

Pour un député, renseigner `anActorId` (identifiant `PA…` de l'Assemblée) : le statut est alors
**calculé** d'après ses mandats (open data, archive `acteurs.zip`) et réactualisé à chaque exécution.
Trouver l'identifiant : `npm run convictions:lookup -- "Nom"` (affiche date de naissance et
législatures : en cas d'homonymes, choisir sur ces éléments).

Garde-fous : le build échoue si l'identifiant est inconnu, si le nom saisi ne correspond pas à celui
de l'Assemblée, ou si la personne n'a jamais été députée. Sénateurs, eurodéputés et ministres :
pas de source ouverte branchée, saisir `stillInOffice` et `stillInOfficeNote` à la main
(affiché comme saisi à la main, sans la mention « Source : Assemblée nationale »).

`coverage: "incomplete"` (valeur par défaut) fait afficher « Recensement en cours » : une liste
vide n'est **jamais** présentée comme « aucune condamnation ». Ne passer à `"complete"` qu'après
avoir examiné tous les candidats du parti.

## Programmes

Un programme est analysé en trois temps, **à la demande** (pas dans la mise à jour nocturne :
un programme change rarement et son analyse n'est pas gratuite).

| Étape        | Commande                 | Rôle                                                                                                                                                                              |
| ------------ | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Récupération | `npm run programs:lfi`   | Lit les pages du programme et extrait chaque mesure (`pipeline/work/programs/<parti>-measures.json`, non versionné). `-- --offline` réextrait depuis les pages déjà téléchargées. |
| Classement   | à la main / modèle       | Un thème par mesure dans `data/curated/programs/<parti>.themes.json` (`reviewed: false` tant qu'un humain n'a pas relu).                                                          |
| Assemblage   | `npm run programs:build` | Valide (aucune mesure sans thème, aucun classement orphelin) et écrit `data/generated/programs/<parti>.json`, lu par le site.                                                     |

**LFI** : « L'Avenir en commun », édition 2025. Le site officiel a retiré ses pages pendant la
réactualisation (une nouvelle édition 2027 est annoncée) ; l'extraction passe par les copies de
l'Internet Archive (`pipeline/programs/archive.ts`), lues poliment (une requête toutes les ~0,7 s).
Chaque mesure garde l'adresse d'origine et celle de la copie. **745 des 831 mesures annoncées**
sont lues : certaines sections ne figurent pas dans les copies archivées.

Quand l'édition 2027 sera lisible : relancer `npm run programs:lfi`, reclasser les nouvelles
mesures, `npm run programs:build`.

Le rapprochement mesure ↔ vote n'est **pas encore réalisé** : les mesures ont le statut
« Rapprochement à venir ».
