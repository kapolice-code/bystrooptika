"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CallCta } from "@/components/CallCta";
import { PrivacyConsent } from "@/components/PrivacyConsent";

/** Публичный layout — без шапки/подвала на страницах админки. */
export function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminArea = pathname.startsWith("/admin");

  if (isAdminArea) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
      <CallCta />
      <PrivacyConsent />
    </>
  );
}
