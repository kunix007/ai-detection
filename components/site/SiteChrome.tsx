import Link from "next/link";
import { AccountArea } from "@/components/AccountArea";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

function pathOf(href: string) {
  return href.split("#")[0] || "/";
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath: string }) {
  const t = uiStringsFor(config.language);
  const nav = config.nav ?? [];
  return (
    <header className="site-header">
      <a className="skip" href="#draft-check">
        {t.skip}
      </a>
      <div className="bar">
        <Link className="brand" href="/">
          {config.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.brandLogo} alt="" width={28} height={28} />
          ) : null}
          <span>{config.brandName}</span>
        </Link>
        <nav className="desk-nav" aria-label={config.brandName}>
          {nav.map((item) => {
            const on = pathOf(item.href) === currentPath;
            return (
              <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="bar-end">
          <AccountArea />
        </div>
        <details className="phone-nav">
          <summary>{t.navOpen}</summary>
          <div className="phone-panel">
            {nav.map((item) => {
              const on = pathOf(item.href) === currentPath;
              return (
                <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined}>
                  {item.label}
                </Link>
              );
            })}
            <AccountArea layout="list" />
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <div className="foot-grid">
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
      </div>
      {config.footerNote ? <p className="foot-note">{config.footerNote}</p> : null}
    </footer>
  );
}
