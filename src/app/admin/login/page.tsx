import { redirect } from "next/navigation";

type Props = {
  searchParams: Promise<{ from?: string }>;
};

export default async function AdminLoginPage({ searchParams }: Props) {
  const { from } = await searchParams;
  const target = from?.startsWith("/admin") ? from : "/admin";
  redirect(`/login?from=${encodeURIComponent(target)}`);
}
