import Link from "next/link";
import type { Metadata } from "next";
import { REPO_URL } from "@/lib/labels";

export const metadata: Metadata = { title: "Mentions légales" };

export default function LegalNoticePage() {
  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-4 px-6 py-14 text-base leading-normal">
      <h1 className="font-display text-[40px] font-medium">Mentions légales</h1>

      <h2 className="mt-4 font-display text-2xl font-medium">Éditeur</h2>
      <p>
        Policritique est un site édité à titre non professionnel par un
        particulier. Conformément à l&apos;article 6, III, 2 de la loi n°
        2004-575 du 21 juin 2004 (LCEN), son identité a été communiquée à
        l&apos;hébergeur. Contact : par un{" "}
        <Link href="/report-error">signalement</Link>.
      </p>

      <h2 className="mt-4 font-display text-2xl font-medium">Hébergeur</h2>
      <p>
        OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Téléphone : +33 9 72
        10 10 07.
      </p>

      <h2 className="mt-4 font-display text-2xl font-medium">
        Droit de réponse et rectification
      </h2>
      <p>
        Toute personne nommée sur le site peut demander la rectification
        d&apos;une information inexacte ou exercer son droit de réponse (article
        6, IV de la LCEN) par un <Link href="/report-error">signalement</Link>.
        Une demande peut aussi être adressée à l&apos;hébergeur, qui la transmet
        à l&apos;éditeur.
      </p>

      <h2 className="mt-4 font-display text-2xl font-medium">
        Données personnelles
      </h2>
      <p>
        Le site ne dépose aucun cookie et ne mesure pas l&apos;audience.
        L&apos;hébergeur conserve des journaux techniques de connexion.
      </p>
      <p>
        Le site cite des responsables politiques, des votes publics et des
        condamnations publiées par la justice ou la presse, dans un but
        d&apos;information du public. Seules les condamnations définitives sont
        comptées. Vous pouvez exercer vos droits d&apos;accès, de rectification
        et d&apos;opposition par un{" "}
        <Link href="/report-error">signalement</Link>, et saisir la CNIL
        (cnil.fr).
      </p>

      <h2 className="mt-4 font-display text-2xl font-medium">
        Licences et sources
      </h2>
      <p>
        Le <a href={REPO_URL}>code source</a> est publié sous licence AGPL-3.0.
        Les données produites par le site sont publiées sous licence ODbL 1.0.
        Les données de l&apos;Assemblée nationale sont réutilisées sous Licence
        Ouverte 2.0. Les extraits de programmes sont de courtes citations de
        documents publics des partis.
      </p>

      <h2 className="mt-4 font-display text-2xl font-medium">Responsabilité</h2>
      <p>
        Le site est en version bêta. Les programmes et les condamnations sont
        collectés par IA, et leur relecture est en cours. Ces informations
        peuvent être incomplètes ou contenir des erreurs.
      </p>
    </main>
  );
}
