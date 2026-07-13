import type { Metadata, Viewport } from "next";
import { LayoutShell } from "@/components/LayoutShell";
import { getSiteCss } from "@/lib/get-site-css";
import { SITE_NAME } from "@/lib/site-config";
import "./tailwind.css";
import "./site.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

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
        <LayoutShell>{children}</LayoutShell>
      </body>
    </html>
  );
}
