import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { LensEditor } from "@/components/admin/LensEditor";

export const dynamic = "force-dynamic";

export default async function AdminLensEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [lens, categories] = await Promise.all([
    prisma.lens.findUnique({
      where: { id },
      include: {
        variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.lensCategory.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  if (!lens) notFound();

  return <LensEditor lens={lens} categories={categories} />;
}
