import type { ReactNode } from "react";
import { Besley, Public_Sans } from "next/font/google";
import { siteConfig } from "@/lib/site-config";
import AnalyticsTags from "@/components/AnalyticsTags";
import "./frame.css";
import "./globals.css";
import "./design.css";

const serif = Besley({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif-loaded",
});

const sans = Public_Sans({
  subsets: ["latin"],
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
