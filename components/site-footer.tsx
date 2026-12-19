import Link from "next/link";
import { REPO_URL } from "@/lib/labels";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-x-8 gap-y-1.5 px-6 py-3 text-[13px] text-muted">
        <span>
          Données : Assemblée nationale (open data), programmes officiels,
          décisions de justice et presse de référence.
        </span>
        <span className="flex gap-3">
          <Link href="/report-error">Signaler une erreur</Link>
          <Link href="/legal-notice">Mentions légales</Link>
          <a href={REPO_URL}>Code source</a>
        </span>
      </div>
    </footer>
  );
}
