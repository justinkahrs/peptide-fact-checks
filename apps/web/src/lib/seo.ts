export const siteName = "Peptide Fact Checks";
export const siteUrl = import.meta.env.PUBLIC_SITE_URL ?? "https://peptidefactchecks.com";
export const defaultDescription =
  "Peptide Fact Checks helps skeptical biohackers compare peptide claims against evidence, regulatory context, and vendor transparency signals.";

export type JsonLd = Record<string, unknown>;

export const absoluteUrl = (path = "/") => new URL(path, siteUrl).toString();

export const organizationJsonLd = (): JsonLd => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteName,
  url: absoluteUrl("/"),
  description: defaultDescription,
});

export const websiteJsonLd = (): JsonLd => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteName,
  url: absoluteUrl("/"),
  publisher: {
    "@type": "Organization",
    name: siteName,
  },
});

export const breadcrumbJsonLd = (items: Array<{name: string; path: string}>): JsonLd => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: absoluteUrl(item.path),
  })),
});

export const webpageJsonLd = ({
  title,
  description,
  path,
  type = "WebPage",
  dateModified,
}: {
  title: string;
  description: string;
  path: string;
  type?: "WebPage" | "CollectionPage" | "Article";
  dateModified?: string | null;
}): JsonLd => ({
  "@context": "https://schema.org",
  "@type": type,
  name: title,
  headline: title,
  description,
  url: absoluteUrl(path),
  ...(dateModified ? {dateModified} : {}),
  publisher: {
    "@type": "Organization",
    name: siteName,
    url: absoluteUrl("/"),
  },
});

export const formatMetaDate = (date?: string | null) => {
  if (!date) {
    return undefined;
  }

  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};
