import Link from "next/link";
import type { Party } from "@/lib/types";
import { PartyLogo } from "@/components/party-logo";
import { CountUp } from "@/components/count-up";
import { programAnalysis } from "@/lib/program";

export function PartyCard({ party }: { party: Party }) {
  const analysis = programAnalysis(party.program);
  const incomplete = party.convictionsCoverage === "incomplete";
  // Rien de recensé et recensement inachevé : aucun chiffre, jamais « 0 condamnation ».
  const recorded =
    party.finalConvictionCount + party.nonFinalConvictionCount > 0 ||
    !incomplete;
  return (
    // Le conteneur est une grille et la carte une sous-grille de 5 lignes
    // (en-tête, candidat, statut, chiffres, bouton) : les lignes ont la même
    // hauteur d'une carte à l'autre, quelle que soit la longueur des textes.
    <div className="row-span-5 grid grid-rows-subgrid rounded-2xl border border-line bg-surface p-7">
      <div className="flex items-center gap-3.5">
        <PartyLogo party={party} width={96} height={56} />
        <div>
          <div className="font-display text-[22px] font-bold leading-tight">
            {party.name}
          </div>
          <div className="text-sm text-muted">
            {party.role === "majority" ? "Majorité en place" : "Opposition"}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 text-[15px]">
        <div className="text-muted">Candidat pour 2027</div>
        <div className="font-semibold">
          {party.candidate ?? "[Candidat déclaré ou « aucun à ce jour »]"}
        </div>
      </div>

      {analysis === "available" ? (
        <div className="rounded-[10px] bg-[#E3F3EF] px-3.5 py-2.5 text-sm font-semibold text-[#0B4F44]">
          Programme publié
        </div>
      ) : analysis === "pending" ? (
        <div className="rounded-[10px] bg-[#E8EEFC] px-3.5 py-2.5 text-sm font-semibold text-[#16379A]">
          Programme publié · analyse à venir
        </div>
      ) : (
        <div className="rounded-[10px] border border-dashed border-[#C98A1B] bg-[#FDF1DC] px-3.5 py-2.5 text-sm font-semibold text-[#6B4100]">
          Programme non publié à ce jour
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-line pt-[18px]">
        <Stat value={party.lawVoteCount} label="votes sur des lois analysés" />
        {recorded ? (
          <>
            <Stat
              value={party.finalConvictionCount}
              label={
                incomplete
                  ? "condamnations définitives recensées (liste non exhaustive)"
                  : "condamnations définitives depuis 2002"
              }
            />
            <Stat
              value={party.nonFinalConvictionCount}
              label="décisions non définitives recensées (non comptées)"
            />
          </>
        ) : (
          <Stat value={null} label="condamnations : recensement en cours" />
        )}
      </div>

      <Link
        href={`/political-party/${party.id}`}
        className="flex min-h-[46px] items-center justify-center rounded-[10px] bg-ink text-[15px] font-semibold !text-white no-underline"
      >
        Voir la fiche
      </Link>
    </div>
  );
}

/** Un chiffre à gauche (largeur fixe pour aligner les libellés) et son libellé à droite. */
function Stat({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className="w-[76px] shrink-0 font-display text-[36px] font-bold leading-none">
        {value === null ? "—" : <CountUp value={value} />}
      </div>
      <div className="text-[15px] leading-snug text-muted">{label}</div>
    </div>
  );
}
