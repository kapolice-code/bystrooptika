"use client";

import Link from "next/link";
import { PdnConsentScreen } from "@/components/PdnConsentScreen";
import { setPrivacyConsent } from "@/lib/privacy-consent";
import { useRouter } from "next/navigation";

export function PdnConsentPageClient({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();

  async function acceptConsent() {
    const res = await fetch("/api/auth/consent", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error ?? "Не удалось сохранить согласие");
    }
    setPrivacyConsent("accepted");
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <PdnConsentScreen onAccepted={acceptConsent} />
        <p className="mt-4 text-center text-xs text-muted">
          <Link href="/login" className="text-brand-600 hover:underline">
            Выйти
          </Link>
        </p>
      </div>
    </div>
  );
}
