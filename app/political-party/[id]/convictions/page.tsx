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
      intro="Parlementaires et ministres, de 2002 à aujourd'hui. Seules les condamnations définitives sont comptées ; le parti indiqué est celui au moment des faits."
    >
      <ConvictionsExplorer data={data} />
    </Panel>
  );
}
