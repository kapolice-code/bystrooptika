import { prisma } from "@/lib/db";
import { NewLensForm } from "@/components/admin/NewLensForm";

export const dynamic = "force-dynamic";

export default async function NewLensPage() {
  const categories = await prisma.lensCategory.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, title: true },
  });

  return <NewLensForm categories={categories} />;
}
