"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header, Footer } from "../Layout";
import { uiStringsFor } from "@/lib/ui-strings";

export type ChromeConfig = {
  brandName?: string;
  brandLogo?: string | null;
  nav?: { label: string; href: string }[];
  footerGroups?: Array<{ title: string; links: { label: string; href: string }[] }>;
  footerNote?: string;
};

/** "/pricing/" and "/pricing" are the same page to the visitor. */
function samePage(a: string, b: string): boolean {
  const tidy = (value: string) => (value.length > 1 ? value.replace(/\/+$/, "") : value);
  return tidy(a) === tidy(b);
}

/** A link in the header row: the site's own <a>, marked when it is the page the visitor is on. */
function NavLink({ item, here }: { item: { label: string; href: string }; here: string }) {
  return (
    <a className="nav-link" href={item.href} aria-current={samePage(item.href, here) ? "page" : undefined}>
      {item.label}
    </a>
  );
}

/**
 * The site's header: the brand, its links, and the way into the checker at the right end.
 * Below 1024px the links fold into one drawer while the brand and the action stay on the row (Layout.Header).
 * Which link is current comes from the router; a page may pass currentPath to be explicit.
 */
export function SiteHeader({
  config,
  language,
  skipHref = "#main",
  currentPath,
  current,
}: {
  config: ChromeConfig;
  language?: string;
  skipHref?: string;
  currentPath?: string;
  current?: string;
}) {
  const pathname = usePathname();
  const here = currentPath ?? current ?? pathname ?? "/";
  const nav = config.nav ?? [];
  const brandName = config.brandName ?? "AI Detection";
  const t = uiStringsFor(language ?? "en");
  const cta = t.headerCta;
  const skip = t.skipToContent;
  return (
    <>
      <a className="skip-link" href={skipHref}>{skip}</a>
      <Header
        menuLabel={t.menu}
        brand={
          <a className="brand-lockup" href="/" aria-label={brandName}>
            {config.brandLogo ? <img src={config.brandLogo} alt="" width={26} height={26} /> : null}
            <span>{brandName}</span>
          </a>
        }
        links={nav.map((item) => <NavLink key={item.href} item={item} here={here} />)}
        actions={<a className="header-cta" href="/#tool">{cta}</a>}
      />
    </>
  );
}

/** The site's footer: one column per group of links, every page somewhere in it, then the small print. */
export function SiteFooter({ config, language }: { config: ChromeConfig; language?: string }) {
  void language;
  const groups = config.footerGroups ?? [];
  const year = new Date().getFullYear();
  return (
    <Footer
      smallprint={
        <>
          <span>© {year} {config.brandName ?? "AI Detection"}</span>
          {config.footerNote ? <span>{config.footerNote}</span> : null}
        </>
      }
    >
      {groups.map((group) => (
        <nav key={group.title} aria-label={group.title} className="foot-group">
          <h2 className="foot-title">{group.title}</h2>
          {group.links.map((link) => (
            <a key={link.href} className="foot-link" href={link.href}>{link.label}</a>
          ))}
        </nav>
      ))}
    </Footer>
  );
}

/** Every page renders this: the header, the page itself, the footer. */
export function PageShell({
  config,
  language,
  current,
  currentPath,
  skipHref,
  children,
}: {
  config: ChromeConfig;
  language?: string;
  current?: string;
  currentPath?: string;
  skipHref?: string;
  children: ReactNode;
}) {
  return (
    <div className="page">
      <SiteHeader config={config} language={language} current={current} currentPath={currentPath} skipHref={skipHref} />
      {children}
      <SiteFooter config={config} language={language} />
    </div>
  );
}
