"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { AccountArea } from "../AccountArea";
import { SiteEvents } from "../SiteEvents";
import { OfferEvents } from "./OfferEvents";

function isCurrent(pathname: string, href: string) {
  const normalized = href.length > 1 ? href.replace(/\/$/, "") : href;
  return pathname === href || pathname === normalized;
}

/** The plan badge's words: a tier id from the pricing contract shown as the tier's own name. */
function planDisplayName(planId: string): string {
  const base = planId.replace(/-(yearly|annual)$/, "");
  const names: Record<string, string> = { free: "Free", pro: "Pro", teams: "Teams" };
  return names[base] ?? (planId === "free" ? "Free" : planId.charAt(0).toUpperCase() + planId.slice(1));
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname() || currentPath || "/";
  const [open, setOpen] = useState(false);
  const t = uiStringsFor(config.language);
  const navLinks = config.nav ?? [];
  const groupLinks = (config.navGroups ?? []).flatMap((group) => group.items);
  const desktopLinks = navLinks
    .filter((link) => link.href !== "/" && link.label !== config.brandName)
    .concat(groupLinks);
  const accountLabels: ComponentProps<typeof AccountArea>["labels"] = {
    signIn: t.signIn,
    comingSoon: t.comingSoon,
    signOut: t.signOut,
    manage: t.managePlan,
    upgrade: t.upgrade,
    account: t.accountMenu,
    plan: (name) => formatMessage(t.accountPlan, { name }),
  };

  return (
    <header className="site-header">
      <SiteEvents />
      <OfferEvents />
      <a className="skip-link" href="#main">
        {t.skipToTool}
      </a>
      <div className="header-bar">
        <Link className="brand" href="/">
          {config.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="brand-mark" src={config.brandLogo} alt="" width={26} height={26} />
          ) : null}
          <span className="brand-word">{config.brandName}</span>
        </Link>
        <nav className="header-nav" aria-label={config.brandName}>
          {desktopLinks.map((link) => {
            const current = isCurrent(pathname, link.href);
            return (
              <Link key={link.href} href={link.href} aria-current={current ? "page" : undefined}>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <AccountArea className="header-account" labels={accountLabels} planName={planDisplayName} />
        <button
          type="button"
          className="menu-button"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? t.menuClose : t.menuOpen}
        </button>
      </div>
      {open ? (
        <nav id="site-menu" className="header-drawer" aria-label={config.brandName}>
          {[...navLinks, ...groupLinks].map((link) => {
            const current = isCurrent(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}
          <AccountArea layout="list" className="header-account-list" labels={accountLabels} planName={planDisplayName} />
        </nav>
      ) : null}
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-about">
          <Link className="footer-brand" href="/">
            {config.brandName}
          </Link>
          <p className="footer-blurb">{t.footerBlurb}</p>
        </div>
        {(config.footerGroups ?? []).map((group) => (
          <nav key={group.title} className="footer-group" aria-label={group.title}>
            <p className="footer-title">{group.title}</p>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="footer-base">
        <p className="footer-copyright">© {config.brandName}</p>
        {config.footerNote ? <p className="footer-note">{config.footerNote}</p> : null}
        <p className="footer-credit">
          <a href="https://shipsite.ai" rel="noreferrer noopener">
            {t.builtWith}
          </a>
        </p>
      </div>
    </footer>
  );
}
