import type {APIRoute} from "astro";
import {getArticles, getPeptides, getPublishedClaims, getVendors} from "../lib/data";
import {absoluteUrl} from "../lib/seo";

type SitemapEntry = {
  path: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: string;
  lastmod?: string | null;
};

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const toDate = (value?: string | null) => {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
};

export const GET: APIRoute = async () => {
  const [peptides, claims, vendors, articles] = await Promise.all([
    getPeptides(),
    getPublishedClaims(),
    getVendors(),
    getArticles(),
  ]);

  const staticEntries: SitemapEntry[] = [
    {path: "/", changefreq: "daily", priority: "1.0"},
    {path: "/claims", changefreq: "daily", priority: "0.9"},
    {path: "/peptides", changefreq: "weekly", priority: "0.8"},
    {path: "/posts", changefreq: "weekly", priority: "0.8"},
    {path: "/methodology", changefreq: "monthly", priority: "0.7"},
    {path: "/disclosures", changefreq: "monthly", priority: "0.6"},
    {path: "/best/peptide-testing-checklist", changefreq: "monthly", priority: "0.8"},
    {path: "/privacy", changefreq: "monthly", priority: "0.3"},
    {path: "/terms", changefreq: "monthly", priority: "0.3"},
  ];

  const dynamicEntries: SitemapEntry[] = [
    ...claims.map((claim) => ({
      path: `/claims/${claim.slug}`,
      changefreq: "weekly" as const,
      priority: "0.8",
      lastmod: claim.last_reviewed,
    })),
    ...peptides.map((peptide) => ({
      path: `/peptides/${peptide.slug}`,
      changefreq: "weekly" as const,
      priority: "0.7",
      lastmod: peptide.last_reviewed,
    })),
    ...vendors
      .filter((vendor) => vendor.risk_label !== "resource_only")
      .map((vendor) => ({
        path: `/vendors/${vendor.slug}`,
        changefreq: "monthly" as const,
        priority: "0.5",
        lastmod: vendor.last_reviewed,
      })),
    ...articles.map((article) => ({
      path: `/posts/${article.slug}`,
      changefreq: "monthly" as const,
      priority: "0.7",
      lastmod: article.last_reviewed,
    })),
  ];

  const urlset = [...staticEntries, ...dynamicEntries]
    .map((entry) => {
      const lastmod = toDate(entry.lastmod);
      return [
        "  <url>",
        `    <loc>${escapeXml(absoluteUrl(entry.path))}</loc>`,
        lastmod ? `    <lastmod>${lastmod}</lastmod>` : "",
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        "  </url>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlset}\n</urlset>\n`, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
    },
  });
};
