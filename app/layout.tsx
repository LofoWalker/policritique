import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://policritique.fr"),
  title: {
    default: "Policritique — les faits, votre esprit critique",
    template: "%s · Policritique",
  },
  description:
    "Pour chaque parti : la répartition thématique du programme, celle des votes à l'Assemblée nationale et les condamnations définitives.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${figtree.variable} ${bricolage.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-4 focus:py-2"
        >
          Aller au contenu
        </a>
        <div className="bg-ink px-6 py-2 text-center text-[13px] text-white">
          Version bêta — votes : données de l&apos;Assemblée nationale ·
          programmes et condamnations : collectés par IA, relecture en cours
        </div>
        <SiteHeader />
        <div id="main" className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
