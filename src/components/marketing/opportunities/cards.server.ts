import "server-only";

import { getTranslations } from "next-intl/server";

import {
  CARD_TINTS,
  type OpportunityCardData,
  type OpportunityCardLabels,
} from "@/components/marketing/opportunities/opportunity-card";
import type { Locale } from "@/i18n/routing";
import { joinDestination } from "@/lib/content/cta";
import { SAMPLE_OPPORTUNITIES } from "@/lib/content/home";
import { formatCount } from "@/lib/format";
import { dateRangeLabel, placeParts } from "@/lib/opportunities/format";
import { fetchOpportunitiesOrNull, type OpportunitySummary } from "@/lib/opportunities/opportunities.server";
import { navHref } from "@/lib/routing/routes";
import { appHref, marketingUrl } from "@/lib/seo/origin";

export function opportunityPath(slug: string): string {
  return `/opportunities/${encodeURIComponent(slug)}`;
}

export function opportunityUrl(locale: Locale, slug: string): string {
  return marketingUrl(`/${locale}${opportunityPath(slug)}`);
}

export function applyHref(locale: Locale, slug: string): string {
  const app = appHref(opportunityPath(slug));
  if (app) return app;
  const join = joinDestination();
  return join.external ? join.href : `/${locale}${join.href}`;
}

export async function opportunityCardLabels(locale: Locale): Promise<OpportunityCardLabels> {
  const t = await getTranslations({ locale, namespace: "home.opportunities" });
  return { apply: t("apply"), share: t("share"), copied: t("copied"), finished: t("finished") };
}

export async function opportunityCards(
  items: readonly OpportunitySummary[],
  locale: Locale,
): Promise<OpportunityCardData[]> {
  const t = await getTranslations({ locale, namespace: "home.opportunities" });
  const regions = await getTranslations({ locale, namespace: "publicProfile.regions" });
  const formats = await getTranslations({ locale, namespace: "opportunity.formats" });

  return items.map((item, index) => {
    const xpLabel = item.xp
      ? item.xp.min === item.xp.max
        ? t(item.kind === "volunteering" ? "xpUpTo" : "xp", { value: formatCount(item.xp.max, locale) })
        : t("xpRange", { min: formatCount(item.xp.min, locale), max: formatCount(item.xp.max, locale) })
      : item.xpPerHour
        ? t("xpPerHour", { value: item.xpPerHour })
        : null;
    const region = regions.has(item.region) ? regions(item.region) : null;
    const place =
      item.format === "remote"
        ? placeParts([item.locationName, formats("remote")])
        : placeParts([item.locationName, item.city, region]);
    return {
      slug: item.slug,
      title: item.title,
      organizer: item.organization.name,
      kind: item.kind,
      kindLabel: t(`filters.${item.kind}`),
      hoursLabel: item.hours === null ? null : t("hours", { count: Math.round(item.hours * 10) / 10 }),
      xpLabel,
      dateLabel: dateRangeLabel(item.startsAt, item.endsAt, locale),
      place,
      peopleLabel: t("applications", { count: item.applicantCount }),
      applicants: item.applicantCount,
      cover: item.imageUrl ? { src: item.imageUrl, width: 1600, height: 900 } : null,
      tint: CARD_TINTS[index % CARD_TINTS.length] ?? "blue",
      href: opportunityPath(item.slug),
      applyHref: applyHref(locale, item.slug),
      shareUrl: opportunityUrl(locale, item.slug),
      finished: !item.open,
    };
  });
}

export async function snapshotCards(locale: Locale): Promise<OpportunityCardData[]> {
  const t = await getTranslations({ locale, namespace: "home.opportunities" });
  return SAMPLE_OPPORTUNITIES.map((item) => ({
    slug: item.slug,
    title: item.title,
    organizer: item.organizer,
    kind: item.kind,
    kindLabel: t(`filters.${item.kind}`),
    hoursLabel: item.hours === null ? null : t("hours", { count: item.hours }),
    xpLabel:
      item.xp.min === item.xp.max
        ? t(item.kind === "volunteering" ? "xpUpTo" : "xp", { value: formatCount(item.xp.max, locale) })
        : t("xpRange", { min: formatCount(item.xp.min, locale), max: formatCount(item.xp.max, locale) }),
    dateLabel: dateRangeLabel(item.startsAt, item.endsAt, locale),
    place: item.place,
    peopleLabel: t("applications", { count: item.applications }),
    applicants: item.applications,
    cover: item.cover,
    tint: item.tint,
    href: navHref("opportunities"),
    applyHref: applyHref(locale, item.slug),
    shareUrl: marketingUrl(`/${locale}${navHref("opportunities")}`),
    finished: Date.parse(item.endsAt) < Date.now(),
  }));
}

export const HOME_OPPORTUNITY_COUNT = 6;

export async function homeOpportunityCards(locale: Locale): Promise<OpportunityCardData[]> {
  const [open, past] = await Promise.all([
    fetchOpportunitiesOrNull({ state: "open", limit: HOME_OPPORTUNITY_COUNT }),
    fetchOpportunitiesOrNull({ state: "past", limit: HOME_OPPORTUNITY_COUNT }),
  ]);
  if (!open) return snapshotCards(locale);
  return opportunityCards([...open.items, ...(past?.items ?? [])], locale);
}
