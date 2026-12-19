import Link from "next/link";
import type { Metadata } from "next";
import { REPO_URL } from "@/lib/labels";

export const metadata: Metadata = { title: "Signaler une erreur" };

const NEW_ISSUE = `${REPO_URL}/issues/new?template=`;

export default function ReportErrorPage() {
  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-5 px-6 py-14 text-base leading-normal">
      <h1 className="font-display text-[40px] font-medium">
        Signaler une erreur
      </h1>
      <p>
        Les programmes et les condamnations sont collectés par IA et relus au
        fil de l&apos;eau. Une erreur reste possible : merci de la signaler,
        avec une source si vous en avez une.
      </p>
      <p>
        Les signalements passent par GitHub. Un compte gratuit est nécessaire,
        et le signalement est public.
      </p>
      <ul className="flex flex-col gap-3">
        <li>
          <a href={`${NEW_ISSUE}factual-error.yml`} className="font-medium">
            Signaler une erreur factuelle
          </a>
          <span className="text-muted">
            {" "}
            : un vote mal classé, une mesure absente ou déformée, une
            condamnation inexacte ou dont le statut a changé.
          </span>
        </li>
        <li>
          <a href={`${NEW_ISSUE}bug.yml`} className="font-medium">
            Signaler un problème sur le site
          </a>
          <span className="text-muted">
            {" "}
            : une page cassée, un affichage incorrect.
          </span>
        </li>
      </ul>
      <p className="text-muted">
        Une personne citée peut aussi demander une rectification ou exercer son
        droit de réponse : voir les{" "}
        <Link href="/legal-notice">mentions légales</Link>.
      </p>
    </main>
  );
}
