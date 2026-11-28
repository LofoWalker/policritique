import { getConvictions } from "@/lib/api";
import { ConvictionsExplorer } from "@/components/convictions-explorer";
import { Panel } from "@/components/panel";

export default async function ConvictionsPage({
  params,
}: PageProps<"/political-party/[id]/convictions">) {
  const { id } = await params;
  const data = await getConvictions(id);
  return (
    <Panel
      title="Condamnations"
      intro="Parlementaires et ministres, de 2002 à aujourd'hui. Seules les condamnations définitives sont comptées ; le parti indiqué est celui dont la personne est membre aujourd'hui, à la date de vérification."
    >
      <p className="mb-5 rounded-xl border border-dashed border-[#C98A1B] bg-[#FFFBF2] px-4 py-3 text-sm text-[#6B4100]">
        Données collectées par IA, relecture communautaire en cours. Les
        entrées marquées « Non relu » n&apos;ont pas encore été vérifiées par
        un humain : leurs points à vérifier sont indiqués dans « Détails et
        sources ».
      </p>
      <ConvictionsExplorer data={data} />
    </Panel>
  );
}
