"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";

function pathOf(href: string) {
  return href.split("#")[0] || "/";
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor(config.language);
  const nav = config.nav ?? [];
  const pathname = usePathname() || currentPath || "/";
  return (
    <header className="site-header">
      <Container className="bar">
        <a className="skip" href={pathname === "/" ? "#draft-check" : "#main"}>
          {t.skip}
        </a>
        <Link className="brand" href="/">
          {config.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.brandLogo} alt="" width={28} height={28} />
          ) : null}
          <span>{config.brandName}</span>
        </Link>
        <nav className="desk-nav" aria-label={config.brandName}>
          {nav.map((item) => {
            const on = pathOf(item.href) === pathname;
            return (
              <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <details className="phone-nav">
          <summary>{t.navOpen}</summary>
          <div className="phone-panel">
            {nav.map((item) => {
              const on = pathOf(item.href) === pathname;
              return (
                <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined}>
                  {item.label}
                </Link>
              );
            })}
            </div>
        </details>
      </Container>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <Container className="foot-grid">
        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <p className="foot-title">{group.title}</p>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        {config.footerNote ? <p className="foot-note">{config.footerNote}</p> : null}
      </Container>
    </footer>
  );
}
