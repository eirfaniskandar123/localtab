import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ART } from "@/components/folder/art";
import { GuideBody, rich } from "@/components/guides/GuideBody";
import { ReadPage } from "@/components/read/ReadPage";
import { Button } from "@/components/ui/button";
import { ARTICLES } from "@/guides/articles";
import { getGuide, GUIDE_LIST, guideHref, GUIDES_HREF, longDate } from "@/guides/list";
import { ogImage } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getTool } from "@/tools/registry";
import { sectionOfHref } from "@/tools/sections";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => GUIDE_LIST.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getGuide((await params).slug)!;
  const image = ogImage(`guide-${g.slug}`, `${g.title} · ${SITE_NAME}`);
  return {
    title: g.title,
    description: g.line,
    alternates: { canonical: guideHref(g) },
    openGraph: { type: "article", title: g.title, description: g.line, url: guideHref(g), modifiedTime: g.updated, images: [image] },
    twitter: { card: "summary_large_image", title: g.title, description: g.line, images: [image.url] },
  };
}

export default async function Page({ params }: Props) {
  const g = getGuide((await params).slug)!;
  const a = ARTICLES[g.slug];
  const site = { "@type": "Organization", name: SITE_NAME, url: SITE_URL };
  const url = `${SITE_URL}${guideHref(g)}`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", headline: g.title, description: g.line, url, mainEntityOfPage: url, image: `${SITE_URL}/og/guide-${g.slug}.png`, datePublished: g.updated, dateModified: g.updated, author: site, publisher: site },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}${GUIDES_HREF}` },
          { "@type": "ListItem", position: 3, name: g.title, item: url },
        ],
      },
    ],
  };
  const tools = [...g.tools, ...(g.also ?? [])].map((t) => getTool(t)!);
  return (
    <ReadPage
      title={g.title}
      line={g.line}
      shade={sectionOfHref(`/${g.tools[0]}`)!.id}
      back={{ name: "Guides", href: GUIDES_HREF }}
      places={[{ id: "short", name: "The short answer" }, ...a.parts.map(({ id, h }) => ({ id, name: h })), { id: "tested", name: "How this was tested" }, { id: "tools", name: "Tools in this guide" }, { id: "next", name: "Read next" }]}
      top={
        <p className="rd-note rd-facts">
          <span>Updated {longDate(g.updated)}</span>
          <a href="#tested">{g.tested}</a>
        </p>
      }
    >
      <article className="rd-article">
        <section aria-labelledby="short" className="rd-short">
          <h2 id="short">The short answer</h2>
          {a.short.map((t) => (
            <p key={t}>{rich(t)}</p>
          ))}
          <Button asChild size="lg">
            <Link href={`/${a.button.tool}`}>
              {a.button.text} <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </section>
        <GuideBody parts={a.parts} />
        <section aria-labelledby="tested" className="rd-text">
          <h2 id="tested">How this was tested</h2>
          <p>{a.tested}</p>
        </section>
      </article>
      <section aria-labelledby="tools">
        <h2 id="tools">Tools in this guide</h2>
        <ul className="tf-others">
          {tools.map((t) => (
            <li key={t.slug}>
              <Link href={`/${t.slug}`}>
                <span className="fp-art" aria-hidden="true">
                  {ART[t.slug]}
                </span>
                <b>{t.name}</b>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="next">
        <h2 id="next">Read next</h2>
        <div className="fp-list">
          {a.next.map((slug) => {
            const n = getGuide(slug)!;
            return (
              <Link key={slug} href={guideHref(n)}>
                <div>
                  {n.title}
                  <span>{n.line}</span>
                </div>
                <ArrowRight aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    </ReadPage>
  );
}
