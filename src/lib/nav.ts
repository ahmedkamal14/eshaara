export type NavItem = { href: string; label: string; icon: string; mobile?: boolean };

export const NAV: NavItem[] = [
  { href: "/", label: "الرئيسية", icon: "home", mobile: true },
  { href: "/learn", label: "اتعلم", icon: "book", mobile: true },
  { href: "/dictionary", label: "القاموس", icon: "search", mobile: true },
  { href: "/practice", label: "اتدرب", icon: "dumbbell", mobile: true },
  { href: "/progress", label: "تقدمي", icon: "chart", mobile: true },
  { href: "/achievements", label: "الإنجازات", icon: "award" },
  { href: "/settings", label: "الإعدادات", icon: "settings" },
];
