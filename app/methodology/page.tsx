import type { Metadata } from "next";
import Link from "next/link";
import { THEMES } from "@/lib/data/themes";
import { MIN_COUNTED_VOTES } from "@/pipeline/matching/build";

export const metadata: Metadata = { title: "Méthodologie" };

const H2 = "mt-6 font-display text-2xl font-medium";

export default function MethodologyPage() {
  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-4 px-6 py-14 text-base leading-normal">
      <h1 className="font-display text-[40px] font-medium">Méthodologie</h1>
      <p>
        Le site mesure, pour chaque parti, si les votes de son groupe à
        l&apos;Assemblée nationale vont dans le sens de son programme. Il
        recense aussi les condamnations définitives de ses membres actuels.
      </p>

      <h2 className={H2}>Les {THEMES.length} thèmes</h2>
      <p>{THEMES.map((t) => t.name).join(" · ")}.</p>

      <h2 className={H2}>Votes</h2>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        <li>
          Les votes sont ceux du groupe parlementaire du parti. Un groupe peut
          réunir des députés d&apos;autres partis : c&apos;est indiqué sur la
          page du parti.
        </li>
        <li>
          Un scrutin compte pour un groupe si au moins un de ses députés a voté
          pour, contre ou s&apos;est abstenu.
        </li>
        <li>
          Le thème est attribué au texte de loi, pas à chaque scrutin : un texte
          regroupe souvent des centaines d&apos;amendements. Un classement
          manuel prime sur un classement par IA, qui prime sur un classement par
          mots-clés.
        </li>
        <li>
          Les motions de censure sont classées en « Institutions ». Les scrutins
          impossibles à classer sont comptés à part et n&apos;entrent pas dans
          les parts.
        </li>
      </ul>

      <h2 className={H2}>Programmes</h2>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        <li>
          Chaque mesure du programme officiel est extraite, puis classée dans un
          thème par IA. Ce classement n&apos;est pas encore relu.
        </li>
        <li>
          La part d&apos;un thème est son nombre de mesures divisé par le nombre
          total de mesures lues.
        </li>
        <li>
          Un parti sans programme analysé affiche « — ». Aucune donnée
          n&apos;est estimée.
        </li>
      </ul>

      <h2 className={H2}>Programme et votes</h2>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        <li>
          Pour chaque mesure du programme, une IA cherche les lois et les
          amendements votés qui agissent dessus, puis indique s&apos;ils vont
          dans son sens ou contre. Chaque lien est relu avant publication.
        </li>
        <li>
          Un vote est cohérent quand le groupe vote pour un texte qui va dans le
          sens de la mesure, ou contre un texte qui va contre. Le score
          d&apos;un thème est le nombre de votes cohérents divisé par le nombre
          de votes cohérents et contraires.
        </li>
        <li>
          Ne sont comptés que les votes sur l&apos;ensemble d&apos;une loi et
          sur les amendements d&apos;autres groupes ou du gouvernement, quand le
          texte agit directement sur la mesure. Un groupe vote presque toujours
          pour ses propres amendements : ils sont affichés sans être comptés,
          comme les abstentions.
        </li>
        <li>
          Pas de score sous {MIN_COUNTED_VOTES} votes comptés. Le score mesure
          la cohérence des votes, pas le respect de toutes les promesses.
        </li>
      </ul>

      <h2 className={H2}>Condamnations</h2>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        <li>
          Seules les condamnations définitives sont comptées : plus aucun
          recours n&apos;est possible. Les autres sont affichées avec leur
          statut (première instance, appel, cassation).
        </li>
        <li>
          Une condamnation est définitive seulement si une décision de justice,
          ou deux médias distincts, le prouvent. Sans preuve, elle reste non
          définitive, même ancienne.
        </li>
        <li>
          Une personne est rattachée au parti dont elle est membre
          aujourd&apos;hui. Les anciens membres ne sont pas comptés.
        </li>
        <li>Les décisions rendues avant 2002 ne sont pas recensées.</li>
        <li>
          Le recensement est fait par IA à partir de sources publiques. Il est
          incomplet.
        </li>
      </ul>

      <h2 className={H2}>Limites</h2>
      <p>
        Le site est en version bêta. Une erreur ?{" "}
        <Link href="/report-error">Signalez-la</Link>. Le{" "}
        <Link href="/sources">détail des sources</Link> est public, comme le
        code.
      </p>
    </main>
  );
}
