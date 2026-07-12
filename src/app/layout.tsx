import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CallCta } from "@/components/CallCta";
import { PrivacyConsent } from "@/components/PrivacyConsent";
import { getSiteCss } from "@/lib/get-site-css";
import { SITE_NAME } from "@/lib/site-config";
import "./tailwind.css";
import "./site.css";

export const metadata: Metadata = {
  title: `${SITE_NAME} — сервис по установке линз в вашу или нашу оправу`,
  description: `${SITE_NAME} — сервис по установке линз в вашу или нашу оправу. Доставка по России, СДЭК · Яндекс · Почта.`,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteCss = getSiteCss();
  return (
    <html lang="ru">
      <head>
        <style dangerouslySetInnerHTML={{ __html: siteCss }} />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <CallCta />
        <PrivacyConsent />
      </body>
    </html>
  );
}
