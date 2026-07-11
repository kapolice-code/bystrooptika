import { notFound } from "next/navigation";
import { getLensById } from "@/lib/catalog";
import { LensDetailClient } from "@/components/LensDetailClient";

export const dynamic = "force-dynamic";

export default async function LensDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lens = await getLensById(id);
  if (!lens) notFound();
  return <LensDetailClient lens={lens} />;
}
