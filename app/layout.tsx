import type { Metadata } from "next";
import "@/app/globals.css";
import "@/app/account-and-map.css";
import "@/app/admin-and-refinements.css";
import "leaflet/dist/leaflet.css";
import { SiteHeader } from "@/components/site-header";
import { MobileNav } from "@/components/mobile-nav";
import { SiteFooter } from "@/components/site-footer";
export const metadata: Metadata = {
  title: {
    default: "RailTrack UA — розклад приміських поїздів",
    template: "%s · RailTrack UA",
  },
  description:
    "Зручний пошук приміських поїздів, маршрути з пересадками, календарі курсування та зміни розкладу. Навчальний вебзастосунок.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <a className="skip-link" href="#main-content">
          Перейти до вмісту
        </a>
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="min-h-[60vh]">
          {children}
        </main>
        <SiteFooter />
        <MobileNav />
      </body>
    </html>
  );
}
