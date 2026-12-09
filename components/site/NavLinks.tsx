"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { label: string; href: string };

function normalize(path: string) {
  if (!path) return "/";
  const clean = path.split("?")[0].split("#")[0];
  return clean.endsWith("/") ? clean : `${clean}/`;
}

export function NavLinks({ nav, layout = "row" }: { nav: NavItem[]; layout?: "row" | "list" }) {
  const pathname = usePathname();
  const current = normalize(pathname || "/");
  return (
    <ul className={layout === "row" ? "nav-row" : "nav-list"}>
      {nav.map((item) => {
        const active = normalize(item.href) === current;
        return (
          <li key={`${item.href}-${item.label}`}>
            <Link href={item.href} aria-current={active ? "page" : undefined}>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default NavLinks;
