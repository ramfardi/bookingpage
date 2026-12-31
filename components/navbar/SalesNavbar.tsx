"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useIndustryContext } from "@/components/navbar/useIndustryContext";
import { LocalNavbar } from "@/components/pet/marketing/local/LocalNav";
import { MARKETING_SITES, marketingSiteFromPath } from "@/app/lib/marketing";

/* Setup in French / Spanish (app/setup/SetupClient.tsx) announces its language with this event. */
export const SETUP_LANG_EVENT = "sbm-setup-lang";
import {
  getIndustry,
  aboutHref,
  pricingHref,
  setupHref,
  toolsHref,
} from "@/app/lib/industries";

/*
 * Real <a href> links (not router.push buttons), so search engines
 * can follow the menu. Navbar.tsx already hides this on customer
 * subdomains; the path guard below covers /site/{id} previews.
 */
const MENU: { href: string; label: string; free?: boolean }[] = [
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/support", label: "Support" },
  { href: "/guide", label: "Business Guide", free: true },
  { href: "/tools", label: "Tools", free: true },
];

/* Small "Free" pill after Business Guide and Tools. */
function FreeBadge() {
  return (
    <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-emerald-800">
      Free
    </span>
  );
}

export default function SalesNavbar() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);

  // /setup from the French / Spanish site (?lang=fr|es): that site's menu, following
  // the English / Français switch at the top of setup.
  const [setupLang, setSetupLang] = useState<string | null>(null);
  const [setupIndustry, setSetupIndustry] = useState<string | null>(null);
  useEffect(() => {
    if (!pathname.startsWith("/setup")) {
      setSetupLang(null);
      return;
    }
    const p = new URLSearchParams(window.location.search);
    setSetupLang(p.get("lang") ?? (p.get("src") === "es" ? "es" : null));
    setSetupIndustry(p.get("industry"));
    const onLang = (e: Event) => setSetupLang((e as CustomEvent<string>).detail);
    window.addEventListener(SETUP_LANG_EVENT, onLang);
    return () => window.removeEventListener(SETUP_LANG_EVENT, onLang);
  }, [pathname]);

  // Arrived from an industry landing page (/detailing, /pet-grooming...):
  // Pricing and Get started keep going to that industry's pricing and
  // setup, also on shared pages like /tools and /guide.
  const industry = useIndustryContext(pathname) ?? (pathname.startsWith("/setup") ? getIndustry(setupIndustry) : null);
  const menu = industry
    ? MENU.map((item) =>
        item.href === "/pricing"
          ? { ...item, href: pricingHref(industry) }
          : item.href === "/tools"
            ? { ...item, href: toolsHref(industry) }
            : item.href === "/about"
              ? { ...item, href: aboutHref(industry) }
              : item
      )
    : MENU;
  const getStartedHref = industry ? setupHref(industry) : "/setup";

  /* --------------------------------------------------
   * 🔒 HARD GUARD
   * Never render SalesNavbar on client / preview routes
   * -------------------------------------------------- */
  // Shared pet profile: the client sees their groomer's page, not our menu.
  if (pathname.startsWith("/site/") || pathname.startsWith("/pet-profile") || pathname.startsWith("/today/")) {
    return null;
  }

  // Translated pet grooming sites (/fr/toilettage, /es/estetica-canina) have their own menu.
  const localSite =
    marketingSiteFromPath(pathname) ??
    (setupLang === "fr" || setupLang === "es" ? Object.values(MARKETING_SITES).find((s) => s.clientLang === setupLang) ?? null : null);
  if (localSite) return <LocalNavbar site={localSite} />;

  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur border-b">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <Link href="/" className="text-xl font-extrabold text-gray-900">
            Simple<span className="text-indigo-600">BookMe</span>
          </Link>
          {industry && (
            <Link
              href={industry.path}
              className={`hidden whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold sm:inline ${industry.accent.soft} ${industry.accent.softText}`}
            >
              for {industry.shortName}
            </Link>
          )}
        </div>

        {/* Desktop menu */}
        <div className="hidden lg:flex items-center gap-6 xl:gap-8">
          {menu.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-sm font-medium text-gray-700 hover:text-black"
            >
              {item.label}
              {item.free && <FreeBadge />}
            </Link>
          ))}

          <Link
            href={getStartedHref}
            className="whitespace-nowrap bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition"
          >
            Get started
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          className="lg:hidden flex items-center justify-center w-10 h-10 rounded-lg border"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          <span className="text-xl">☰</span>
        </button>
      </div>

      {/* Mobile dropdown */}
      {open && (
        <div className="lg:hidden border-t bg-white px-4 py-4 flex flex-col gap-4">
          {menu.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="py-3 text-base font-medium text-left"
            >
              {item.label}
              {item.free && <FreeBadge />}
            </Link>
          ))}

          <Link
            href={getStartedHref}
            onClick={() => setOpen(false)}
            className="py-3 text-base font-medium text-center bg-indigo-600 text-white rounded-lg"
          >
            Get started
          </Link>
        </div>
      )}
    </nav>
  );
}
