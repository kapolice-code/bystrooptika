import { redirect } from "next/navigation";
import { getUserSessionFromCookies } from "@/lib/user-session";
import { prisma } from "@/lib/db";
import { PdnConsentPageClient } from "@/components/auth/PdnConsentPageClient";

type Props = {
  searchParams: Promise<{ from?: string }>;
};

export default async function PdnConsentPage({ searchParams }: Props) {
  const session = await getUserSessionFromCookies();
  if (!session) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { consentGiven: true },
  });

  const { from } = await searchParams;
  const safeFrom =
    from?.startsWith("/") && !from.startsWith("//") && !from.startsWith("/admin")
      ? from
      : "/account";

  if (user?.consentGiven) {
    redirect(safeFrom);
  }

  return <PdnConsentPageClient redirectTo={safeFrom} />;
}
