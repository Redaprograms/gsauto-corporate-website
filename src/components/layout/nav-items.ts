/** Primary navigation. `key` maps to `nav.<key>` in the message files. */
export const NAV_ITEMS = [
  { key: "vehicles", href: "/vehicles" },
  { key: "lease", href: "/lease" },
  { key: "bid", href: "/bid" },
  { key: "mall", href: "/mall" },
  { key: "services", href: "/services" },
  { key: "track", href: "/track" },
  { key: "global", href: "/global" },
  { key: "about", href: "/about" },
  { key: "news", href: "/news" },
] as const;

/** "Ways to buy" — the commercial sections, grouped in the footer and on the home page. */
export const BUY_ITEMS = NAV_ITEMS.slice(0, 4);
/** Company pages. */
export const COMPANY_ITEMS = [...NAV_ITEMS.slice(4), { key: "contact", href: "/contact" }] as const;

export type NavKey = (typeof NAV_ITEMS)[number]["key"] | "contact";
