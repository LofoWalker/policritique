import { redirect } from "next/navigation";

export default async function PartyIndexPage({
  params,
}: PageProps<"/political-party/[id]">) {
  const { id } = await params;
  redirect(`/political-party/${id}/program-vs-votes`);
}
