"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({
  items,
  label,
  direction = "col",
}: {
  items: { href: string; label: string }[];
  label: string;
  direction?: "col" | "row";
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className={direction === "row" ? "flex flex-wrap items-center gap-1" : "grid gap-1"}>
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={active ? "nav-link nav-link-active" : "nav-link"}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
