import type { Metadata } from "next";
import Link from "next/link";

import {
  CONTACT_EMAIL,
  LANG_NAMES,
  LEGAL,
  LEGAL_LABELS,
  LEGAL_PATHS,
  LEGAL_UPDATED,
  type LegalKind,
  type LegalLang,
} from "@/app/lib/legal";

/*
 * Terms / Privacy / Responsible disclosure (app/lib/legal), one page per
 * language. Plain server-rendered text; links to the same page in the
 * other languages.
 */

const BASE = "https://simplebookme.com";
const HTML_LANG: Record<LegalLang, string> = { en: "en", fr: "fr-CA", es: "es" };

export function legalMetadata(kind: LegalKind, lang: LegalLang): Metadata {
  const doc = LEGAL[lang][kind];
  const title = `${doc.title} | SimpleBookMe`;
  const url = `${BASE}${LEGAL_PATHS[lang][kind]}`;
  return {
    title,
    description: doc.description,
    // Not the root layout's English keywords and share texts.
    keywords: null,
    openGraph: { title, description: doc.description, url, siteName: "SimpleBookMe", type: "website" },
    twitter: { card: "summary", title, description: doc.description },
    alternates: {
      canonical: url,
      languages: {
        en: `${BASE}${LEGAL_PATHS.en[kind]}`,
        "fr-CA": `${BASE}${LEGAL_PATHS.fr[kind]}`,
        fr: `${BASE}${LEGAL_PATHS.fr[kind]}`,
        es: `${BASE}${LEGAL_PATHS.es[kind]}`,
        "x-default": `${BASE}${LEGAL_PATHS.en[kind]}`,
      },
    },
  };
}

function formatDate(lang: LegalLang) {
  return new Date(`${LEGAL_UPDATED}T12:00:00Z`).toLocaleDateString(HTML_LANG[lang], {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/* Turns the contact email in the text into a mailto link. */
function withEmail(text: string) {
  const parts = text.split(CONTACT_EMAIL);
  return parts.map((part, i) => (
    <span key={i}>
      {part}
      {i < parts.length - 1 && (
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-indigo-700 underline">
          {CONTACT_EMAIL}
        </a>
      )}
    </span>
  ));
}

export default function LegalPage({ kind, lang }: { kind: LegalKind; lang: LegalLang }) {
  const doc = LEGAL[lang][kind];
  const labels = LEGAL_LABELS[lang];
  const others = (Object.keys(LEGAL_PATHS) as LegalLang[]).filter((l) => l !== lang);

  return (
    <div lang={HTML_LANG[lang]} className="bg-white">
      <article className="mx-auto max-w-3xl px-6 py-14 text-slate-700">
        <nav aria-label={labels.terms} className="mb-8 flex flex-wrap gap-2 text-sm">
          {(["terms", "privacy", "security"] as LegalKind[]).map((k) => (
            <Link
              key={k}
              href={LEGAL_PATHS[lang][k]}
              aria-current={k === kind ? "page" : undefined}
              className={`rounded-full border px-3 py-1 ${k === kind ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 hover:border-indigo-400"}`}
            >
              {labels[k]}
            </Link>
          ))}
        </nav>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">{doc.title}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {labels.updated}: {formatDate(lang)} ·{" "}
          {labels.otherLangs}{" "}
          {others.map((l, i) => (
            <span key={l}>
              {i > 0 && ", "}
              <Link href={LEGAL_PATHS[l][kind]} hrefLang={HTML_LANG[l]} className="underline">
                {LANG_NAMES[l]}
              </Link>
            </span>
          ))}
        </p>

        <div className="mt-6 space-y-4 text-base leading-relaxed">
          {doc.intro.map((p, i) => (
            <p key={i}>{withEmail(p)}</p>
          ))}
        </div>

        {doc.sections.map((s, i) => (
          <section key={i} className={s.h ? "mt-8" : "mt-3"}>
            {s.h && <h2 className="text-xl font-semibold text-slate-900">{s.h}</h2>}
            {s.p?.map((p, j) => (
              <p key={j} className="mt-3 leading-relaxed">
                {withEmail(p)}
              </p>
            ))}
            {s.list && (
              <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed">
                {s.list.map((item, j) => (
                  <li key={j}>{withEmail(item)}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </div>
  );
}
