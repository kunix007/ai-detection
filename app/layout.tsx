import type { ReactNode } from "react";
import { Atkinson_Hyperlegible, Source_Serif_4 } from "next/font/google";
import { siteConfig } from "@/lib/site-config";
import AnalyticsTags from "@/components/AnalyticsTags";
import "./frame.css";
import "./globals.css";
import "./design.css";

const serif = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif-loaded",
});

const sans = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-sans-loaded",
});

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={siteConfig.language || "en"} className={`${serif.variable} ${sans.variable}`}>
      <body
        data-design-root
        data-composition="native-authored"
        style={
          {
            "--font-serif": `var(--font-serif-loaded), Georgia, serif`,
            "--font-sans": `var(--font-sans-loaded), system-ui, sans-serif`,
          } as React.CSSProperties
        }
      >
        <AnalyticsTags />
        {children}
      </body>
    </html>
  );
}
