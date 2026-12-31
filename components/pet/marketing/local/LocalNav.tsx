"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { siteAbout, siteFeature, siteHome, sitePricing, siteSetup, type MarketingSite } from "@/app/lib/marketing";
import { legalLinks } from "@/app/lib/legal";

/*
 * Menu and footer on a translated pet grooming site (/fr/toilettage,
 * /es/estetica-canina). SalesNavbar and MarketingFooter hand over to these
 * on those paths. The free tools are English and say so.
 */

const ENGLISH_HOME = "/pet-grooming";

export function LocalNavbar({ site }: { site: MarketingSite }) {
  const t = site.ui;
  const [open, setOpen] = useState(false);

  // The root layout renders <html lang="en"> on the main domain.
  useEffect(() => {
    const root = document.documentElement;
    const before = { lang: root.lang, dir: root.dir };
    root.lang = site.htmlLang;
    root.dir = site.dir ?? "ltr";
    return () => {
      root.lang = before.lang || "en";
      root.dir = before.dir || "ltr";
    };
  }, [site.htmlLang, site.dir]);

  const menu = [
    { href: `${siteHome(site)}#top-features`, label: t.navFeatures },
    { href: sitePricing(site), label: t.navPricing },
    { href: siteAbout(site), label: t.navAbout },
    { href: "/pet-grooming/tools", label: t.navTools },
  ];
  const english = (
    <Link href={ENGLISH_HOME} hrefLang="en" className="whitespace-nowrap text-sm font-medium text-gray-500 hover:text-black">
      {site.englishLabel}
    </Link>
  );

  return (
    <nav lang={site.htmlLang} dir={site.dir} className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur border-b">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Link href={siteHome(site)} className="text-xl font-extrabold text-gray-900">
            Simple<span className="text-indigo-600">BookMe</span>
          </Link>
          <Link
            href={siteHome(site)}
            className="hidden whitespace-nowrap rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 sm:inline"
          >
            {t.footerProduct}
          </Link>
        </div>

        <div className="hidden lg:flex items-center gap-6 xl:gap-8">
          {menu.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap text-sm font-medium text-gray-700 hover:text-black">
              {item.label}
            </Link>
          ))}
          {english}
          <Link
            href={siteSetup(site)}
            className="whitespace-nowrap bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition"
          >
            {t.getStarted}
          </Link>
        </div>

        <button
          className="lg:hidden flex items-center justify-center w-10 h-10 rounded-lg border"
          onClick={() => setOpen(!open)}
          aria-label="Menu"
          aria-expanded={open}
        >
          <span className="text-xl">☰</span>
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t bg-white px-4 py-4 flex flex-col gap-4">
          {menu.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="py-3 text-base font-medium text-start">
              {item.label}
            </Link>
          ))}
          <Link href={ENGLISH_HOME} hrefLang="en" onClick={() => setOpen(false)} className="py-3 text-base font-medium text-start text-gray-500">
            {site.englishLabel}
          </Link>
          <Link
            href={siteSetup(site)}
            onClick={() => setOpen(false)}
            className="py-3 text-base font-medium text-center bg-indigo-600 text-white rounded-lg"
          >
            {t.getStarted}
          </Link>
        </div>
      )}
    </nav>
  );
}

export function LocalFooter({ site }: { site: MarketingSite }) {
  const t = site.ui;
  const columns = [
    {
      title: t.footerProduct,
      links: [
        { href: siteHome(site), label: t.footerProduct },
        { href: sitePricing(site), label: t.navPricing },
        { href: siteSetup(site), label: t.getStarted },
      ],
    },
    {
      title: t.footerFeatures,
      links: site.features.slice(0, 4).map((f) => ({ href: siteFeature(site, f.slug), label: f.title })),
    },
    {
      title: " ",
      links: site.features.slice(4).map((f) => ({ href: siteFeature(site, f.slug), label: f.title })),
    },
    {
      title: t.footerCompany,
      links: [
        { href: siteAbout(site), label: t.navAbout },
        { href: "/support", label: t.support },
        { href: "/pet-grooming/tools", label: t.navTools },
        { href: ENGLISH_HOME, label: site.englishLabel },
      ],
    },
  ];

  return (
    <footer lang={site.htmlLang} dir={site.dir} className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {columns.map((column, i) => (
            <nav key={i} aria-label={column.title.trim() || t.footerFeatures}>
              <h2 className="text-sm font-semibold text-slate-900">{column.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-slate-600 hover:text-indigo-600">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-sm text-slate-500 sm:flex-row">
          <Link href={siteHome(site)} className="font-extrabold text-slate-900">
            Simple<span className="text-indigo-600">BookMe</span>
          </Link>
          <p>
            © {new Date().getFullYear()} SimpleBookMe. {t.rights}
          </p>
        </div>
        <div className="mt-4 text-sm text-slate-500">
          <nav aria-label="Legal" className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            {legalLinks(site.legalLang).map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-indigo-600">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
