/** Primary navigation. `key` maps to `nav.<key>` in the message files. */
export const NAV_ITEMS = [
  { key: "vehicles", href: "/vehicles" },
  { key: "services", href: "/services" },
  { key: "global", href: "/global" },
  { key: "about", href: "/about" },
  { key: "news", href: "/news" },
  { key: "contact", href: "/contact" },
] as const;

export type NavKey = (typeof NAV_ITEMS)[number]["key"];
