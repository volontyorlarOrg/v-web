import type { MetadataRoute } from "next";

import { defaultLocale, locales } from "@/i18n/routing";
import { getBlogList } from "@/lib/blog/blog.server";
import { fetchOpportunitySitemap } from "@/lib/opportunities/opportunities.server";
import { publicRoutes } from "@/lib/routing/routes";
import { hasVerifiedMarketingOrigin, marketingUrl } from "@/lib/seo/origin";
import { alternateUrls, localeUrl } from "@/lib/seo/urls";

export const dynamic = "force-dynamic";

async function articlePages(lastModified: Date): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [];
  try {
    let page = 1;
    let total = Infinity;
    while ((page - 1) * 24 < total && page <= 100) {
      const list = await getBlogList("uz", page, 24);
      total = list.total;
      for (const item of list.items) {
        const languages = Object.fromEntries(
          item.availableLocales.map((locale) => [
            locale,
            marketingUrl(`/${locale}/blog/${encodeURIComponent(item.slug)}`),
          ]),
        );
        for (const locale of item.availableLocales) {
          pages.push({
            url: marketingUrl(`/${locale}/blog/${encodeURIComponent(item.slug)}`),
            lastModified: item.publishedAt ? new Date(item.publishedAt) : lastModified,
            changeFrequency: "monthly",
            priority: 0.6,
            alternates: { languages },
          });
        }
      }
      if (!list.items.length) break;
      page += 1;
    }
    return pages;
  } catch {
    return [];
  }
}

async function opportunityPages(): Promise<MetadataRoute.Sitemap> {
  try {
    const entries = await fetchOpportunitySitemap();
    return entries.map((entry) => {
      const path = `/opportunities/${encodeURIComponent(entry.slug)}`;
      return {
        url: marketingUrl(`/${defaultLocale}${path}`),
        lastModified: new Date(entry.updatedAt),
        changeFrequency: "daily",
        priority: 0.8,
        alternates: {
          languages: {
            ...Object.fromEntries(locales.map((locale) => [locale, marketingUrl(`/${locale}${path}`)])),
            "x-default": marketingUrl(`/${defaultLocale}${path}`),
          },
        },
      };
    });
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!hasVerifiedMarketingOrigin()) return [];

  const lastModified = new Date();

  const staticPages = publicRoutes.flatMap((route) =>
    locales.map((locale) => ({
      url: localeUrl(locale, route.key),
      lastModified,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
      alternates: { languages: alternateUrls(route.key) },
    })),
  );
  const [articles, opportunities] = await Promise.all([articlePages(lastModified), opportunityPages()]);
  return [...staticPages, ...articles, ...opportunities];
}
