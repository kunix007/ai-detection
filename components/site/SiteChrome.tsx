"use client";

// The site's own chrome: header, footer and skip link, in the indigo margin
// desk design. Every page renders <SiteHeader/> at the top and <SiteFooter/>
// at the bottom. The header renders config.nav with aria-current and the
// brand from config.brandLogo (no account area: this site launches free
// first, with no sign-in anywhere); the footer renders config.footerGroups
// and config.footerNote.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SiteEvents } from "@/components/SiteEvents";
import { formatMessage, uiStringsFor } from "@/lib/ui-strings";
import type { Route, SiteConfig } from "@/lib/site-config";

type ChromeProps = {
  config: SiteConfig;
  route?: Route;
  language?: string;
  // Optional: FrozenCopy and NativeToolHome pass it, but aria-current is
  // derived from usePathname so a page that omits it still marks the current link.
  currentPath?: string;
};

export function SkipLink({ label, target }: { label: string; target: string }) {
  return (
    <a className="skip-link" href={target}>
      {label}
    </a>
  );
}

export function SiteHeader({ config, route, language, currentPath }: ChromeProps) {
  const s = uiStringsFor(language);
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const nav = config.nav ?? [];
  const here = pathname || currentPath || route?.path || "";
  const isActive = (href: string) => here === href || (href !== "/" && here.startsWith(href));

  const linkProps = (href: string) => ({
    "aria-current": isActive(href) ? ("page" as const) : undefined,
    onClick: () => setOpen(false),
  });

  return (
    <header className="ss-header ss-lines" ref={headerRef}>
      <SiteEvents />
      <SkipLink label={s.skipToContent} target="#main" />
      <div className="ss-header-row">
        <Link className="ss-brand" href="/" aria-label={s.brandName}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.brandLogo ?? undefined} alt="" width={28} height={28} />
          <span>{s.brandName}</span>
        </Link>
        <nav className="ss-nav" aria-label={s.primaryNav}>
          {nav.map((item) => (
            <Link key={item.href} href={item.href} {...linkProps(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          className="ss-menu-btn"
          aria-expanded={open}
          aria-controls="ss-mobile-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? s.closeMenu : s.openMenu}
        </button>
      </div>
      <div className="ss-menu" id="ss-mobile-menu" data-open={open}>
        <div className="ss-menu-inner">
          <ul>
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} {...linkProps(item.href)}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ config, language }: ChromeProps) {
  const s = uiStringsFor(language);
  const year = new Date().getFullYear();

  return (
    <footer className="ss-footer ss-lines">
      <SiteEvents />
      <div className="ss-footer-grid">
        <div>
          <div className="ss-footer-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={config.brandLogo ?? undefined} alt="" width={28} height={28} />
            <span>{s.brandName}</span>
          </div>
        </div>
        {(config.footerGroups ?? []).map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="ss-footer-title">{group.title}</h2>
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
      <div className="ss-footer-small">
        <p>{config.footerNote}</p>
        <p>{formatMessage(s.copyright, { year })}</p>
      </div>
    </footer>
  );
}
