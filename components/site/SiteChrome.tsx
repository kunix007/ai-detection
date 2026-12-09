import type { ReactNode } from "react";
import { Header, Footer } from "../Layout";
import { uiStringsFor } from "@/lib/ui-strings";

type NavItem = { label: string; href: string; current?: boolean };

export type ChromeConfig = {
  brandName?: string;
  brandLogo?: string | null;
  nav?: NavItem[];
  footerGroups?: Array<{ title: string; links: NavItem[] }>;
  footerNote?: string;
};

/** A link in the header row: the site's own <a>, marked when it is the page the visitor is on. */
function NavLink({ item }: { item: NavItem }) {
  return (
    <a className="nav-link" href={item.href} aria-current={item.current ? "page" : undefined}>
      {item.label}
    </a>
  );
}

/**
 * The site's header: the brand, the two links the visitor needs, and the way into the checker at the right end.
 * Below 1024px the links fold into one drawer while the brand and the action stay on the row (Layout.Header).
 */
export function SiteHeader({ config, language, skipHref = "#main", current }: { config: ChromeConfig; language?: string; skipHref?: string; current?: string }) {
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
        links={nav.map((item) => <NavLink key={item.href} item={{ ...item, current: item.href === current }} />)}
        actions={<a className="header-cta" href="/#tool">{cta}</a>}
      />
    </>
  );
}

/** The site's footer: one column per group of links, every page somewhere in it, then the small print. */
export function SiteFooter({ config, language }: { config: ChromeConfig; language?: string }) {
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
export function PageShell({ config, language, current, skipHref, children }: { config: ChromeConfig; language?: string; current?: string; skipHref?: string; children: ReactNode }) {
  return (
    <div className="page">
      <SiteHeader config={config} language={language} current={current} skipHref={skipHref} />
      {children}
      <SiteFooter config={config} language={language} />
    </div>
  );
}
