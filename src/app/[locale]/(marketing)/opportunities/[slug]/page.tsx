import {
  Bookmark,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Flag,
  House,
  ImageIcon,
  MapPin,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { JsonLd } from "@/components/marketing/json-ld";
import {
  applyHref,
  opportunityCardLabels,
  opportunityCards,
  opportunityUrl,
} from "@/components/marketing/opportunities/cards.server";
import { OpportunityCard, PeopleDots } from "@/components/marketing/opportunities/opportunity-card";
import { RibbonBand } from "@/components/marketing/opportunities/ribbon-band";
import { ShareAction } from "@/components/marketing/opportunities/share-action";
import { Link } from "@/i18n/navigation";
import { defaultLocale, locales, type Locale } from "@/i18n/routing";
import { formatCount } from "@/lib/format";
import {
  dailyTime,
  dateRangeLabel,
  dayAndTimeLabel,
  initials,
  mapSearchUrl,
  placeParts,
  plainExcerpt,
} from "@/lib/opportunities/format";
import { opportunityJsonLd, trailJsonLd } from "@/lib/opportunities/json-ld";
import {
  fetchOpportunitiesOrNull,
  fetchOpportunity,
  type OpportunityDetail,
} from "@/lib/opportunities/opportunities.server";
import { navHref } from "@/lib/routing/routes";
import { appHref, hasVerifiedMarketingOrigin, marketingOrigin, marketingUrl } from "@/lib/seo/origin";
import { localeUrl } from "@/lib/seo/urls";
import { cn } from "@/lib/utils";

const SIMILAR_COUNT = 3;

function alternates(slug: string) {
  const languages = Object.fromEntries(locales.map((locale) => [locale, opportunityUrl(locale, slug)]));
  return { ...languages, "x-default": opportunityUrl(defaultLocale, slug) };
}

function description(opportunity: OpportunityDetail) {
  return plainExcerpt(opportunity.description || opportunity.title);
}

export async function generateMetadata({ params }: PageProps<"/[locale]/opportunities/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const opportunity = await fetchOpportunity(slug).catch(() => null);
  const t = await getTranslations({ locale, namespace: "opportunity" });
  if (!opportunity) return { robots: { index: false, follow: false } };
  const title = t("metaTitle", { title: opportunity.title });
  const canonical = opportunityUrl(defaultLocale, slug);
  const summary = description(opportunity);
  const images = [
    opportunity.imageUrl
      ? { url: opportunity.imageUrl, alt: opportunity.title }
      : { url: marketingUrl("/opengraph-image.png"), width: 1200, height: 630, alt: opportunity.title },
  ];
  return {
    metadataBase: new URL(marketingOrigin()),
    title: { absolute: title },
    description: summary,
    alternates: { canonical, languages: alternates(slug) },
    openGraph: {
      type: "website",
      siteName: "Volontyorlar",
      title,
      description: summary,
      url: opportunityUrl(locale as Locale, slug),
      images,
    },
    twitter: { card: "summary_large_image", title, description: summary, images },
    robots: {
      index: hasVerifiedMarketingOrigin() && locale === defaultLocale,
      follow: hasVerifiedMarketingOrigin(),
    },
  };
}

export default async function OpportunityPage({ params }: PageProps<"/[locale]/opportunities/[slug]">) {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);
  const opportunity = await fetchOpportunity(slug);
  if (!opportunity) notFound();

  const [t, nav, cards, regions, labels, others] = await Promise.all([
    getTranslations({ locale, namespace: "opportunity" }),
    getTranslations({ locale, namespace: "nav" }),
    getTranslations({ locale, namespace: "home.opportunities" }),
    getTranslations({ locale, namespace: "publicProfile.regions" }),
    opportunityCardLabels(locale),
    fetchOpportunitiesOrNull({ state: "open", limit: SIMILAR_COUNT + 1 }),
  ]);
  const similar = await opportunityCards(
    (others?.items ?? []).filter((item) => item.slug !== opportunity.slug).slice(0, SIMILAR_COUNT),
    locale,
  );

  const kindLabel = cards(`filters.${opportunity.kind}`);
  const region = regions.has(opportunity.region) ? regions(opportunity.region) : null;
  const remote = opportunity.format === "remote";
  const place = remote
    ? placeParts([opportunity.locationName, t("formats.remote")])
    : placeParts([opportunity.locationName, opportunity.city, region]);
  const map = remote ? null : mapSearchUrl(placeParts([opportunity.locationName, opportunity.city, region]));
  const daily = dailyTime(opportunity.schedule);
  const apply = applyHref(locale, opportunity.slug);
  const save = appHref(`/opportunities/${encodeURIComponent(opportunity.slug)}`);
  const url = opportunityUrl(locale, opportunity.slug);
  const deadline = dayAndTimeLabel(opportunity.applicationDeadline, locale);
  const hours =
    opportunity.hours === null ? null : cards("hours", { count: Math.round(opportunity.hours * 10) / 10 });
  const xp = opportunity.xp
    ? opportunity.xp.min === opportunity.xp.max
      ? cards(opportunity.kind === "volunteering" ? "xpUpTo" : "xp", {
          value: formatCount(opportunity.xp.max, locale),
        })
      : cards("xpRange", {
          min: formatCount(opportunity.xp.min, locale),
          max: formatCount(opportunity.xp.max, locale),
        })
    : opportunity.xpPerHour
      ? cards("xpPerHour", { value: opportunity.xpPerHour })
      : null;
  const paragraphs = opportunity.description
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <>
      <JsonLd
        data={opportunityJsonLd({
          opportunity,
          url: opportunityUrl(defaultLocale, opportunity.slug),
          applyUrl: apply.startsWith("http") ? apply : marketingUrl(apply),
          description: description(opportunity),
          region,
        })}
      />
      <JsonLd
        data={trailJsonLd([
          { name: nav("home"), url: localeUrl(locale, "home") },
          { name: nav("opportunities"), url: localeUrl(locale, "opportunities") },
          { name: opportunity.title, url },
        ])}
      />
      <RibbonBand />
      <div className="bg-fog-50 text-navy-900">
        <div className="mx-auto max-w-[1440px] px-5 pt-5 pb-10 min-[981px]:px-[132px] min-[981px]:pt-10 min-[981px]:pb-28">
          <nav aria-label={t("crumbLabel")} className="flex items-center gap-2 text-[15px] font-semibold text-fog-500">
            <Link href={navHref("opportunities")} className="rounded-sm transition-colors hover:text-navy-900">
              {nav("opportunities")}
            </Link>
            <ChevronRight aria-hidden="true" className="size-4 flex-none text-fog-400" strokeWidth={2} />
            <span aria-current="page" className="text-navy-900">
              {kindLabel}
            </span>
          </nav>

          <div className="mt-6 grid grid-cols-1 gap-y-7 [grid-template-areas:'head'_'side'_'body'] min-[981px]:grid-cols-[minmax(0,1fr)_384px] min-[981px]:gap-x-14 min-[981px]:gap-y-0 min-[981px]:[grid-template-areas:'head_side'_'body_side']">
            <div className="min-w-0 [grid-area:head]">
              <div
                className="relative flex aspect-video items-center justify-center overflow-hidden rounded-[18px] bg-tint-blue min-[981px]:rounded-[24px]"
              >
                {opportunity.imageUrl ? (
                  <Image
                    src={opportunity.imageUrl}
                    alt=""
                    width={1600}
                    height={900}
                    unoptimized
                    priority
                    className="size-full object-cover"
                  />
                ) : (
                  <ImageIcon aria-hidden="true" className="size-14 text-navy-900/26" strokeWidth={2} />
                )}
                <span
                  className={cn(
                    "absolute top-[18px] left-[18px] inline-flex h-8 items-center rounded-full px-3.5 text-sm font-bold text-knockout",
                    opportunity.kind === "volunteering" ? "bg-blue-600" : "bg-navy-900",
                  )}
                >
                  {kindLabel}
                </span>
              </div>
              <h1 className="mt-8 mb-0 text-[30px] leading-[1.08] font-extrabold tracking-[-0.035em] text-balance min-[981px]:text-[44px]">
                {opportunity.title}
              </h1>
              <div className="mt-5 flex items-center gap-3.5">
                {opportunity.organization.logoUrl ? (
                  <Image
                    src={opportunity.organization.logoUrl}
                    alt=""
                    width={44}
                    height={44}
                    unoptimized
                    className="size-11 flex-none rounded-xl bg-knockout object-contain"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-11 flex-none items-center justify-center rounded-xl bg-fog-150 text-sm font-extrabold text-fog-600"
                  >
                    {initials(opportunity.organization.name)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="m-0 text-base font-bold">{opportunity.organization.name}</p>
                  <p className="mt-0.5 mb-0 text-sm text-fog-500">{t("organizer")}</p>
                </div>
              </div>
            </div>

            <article className="min-w-0 [grid-area:body]">
              <div className="h-px bg-fog-200 min-[981px]:mt-9" />
              <h2 className="mt-9 mb-0 text-2xl font-extrabold tracking-[-0.02em]">{t("about")}</h2>
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="mt-3.5 mb-0 max-w-[64ch] text-[17px] leading-[1.65] whitespace-pre-line text-fog-700">
                  {paragraph}
                </p>
              ))}
              {opportunity.requirements.length ? (
                <>
                  <h3 className="mt-7 mb-0 text-[17px] font-bold">{t("requirements")}</h3>
                  <ul className="mt-3.5 grid gap-3 p-0 text-base text-fog-700">
                    {opportunity.requirements.map((requirement, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <Check aria-hidden="true" className="mt-0.5 size-5 flex-none text-success" strokeWidth={2} />
                        {requirement}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {opportunity.essayPrompt ? (
                <section aria-labelledby="question-title" className="mt-10 rounded-[20px] bg-blue-50 px-7 py-[26px]">
                  <h2 id="question-title" className="m-0 text-[15px] font-bold text-blue-ink">
                    {t("question")}
                  </h2>
                  <p className="mt-2.5 mb-0 text-xl leading-[1.4] font-bold tracking-[-0.01em] whitespace-pre-line">
                    {opportunity.essayPrompt}
                  </p>
                  <p className="mt-2.5 mb-0 text-[15px] leading-[1.55] text-fog-600">{t("questionNote")}</p>
                </section>
              ) : null}
            </article>

            <aside aria-label={t("factsLabel")} className="min-w-0 self-start [grid-area:side] min-[981px]:sticky min-[981px]:top-[116px]">
              <div className="rounded-[24px] border border-fog-200 bg-knockout p-7 shadow-[0_1px_2px_color-mix(in_srgb,var(--color-navy-900)_4%,transparent),0_24px_48px_-32px_color-mix(in_srgb,var(--color-navy-900)_28%,transparent)]">
                {hours || xp ? (
                  <div className="flex gap-2">
                    {hours ? (
                      <span className="inline-flex h-[30px] items-center rounded-lg bg-orange-50 px-3 text-sm font-extrabold text-orange-ink">
                        {hours}
                      </span>
                    ) : null}
                    {xp ? (
                      <span className="inline-flex h-[30px] items-center rounded-lg bg-blue-50 px-3 text-sm font-extrabold text-blue-ink">
                        {xp}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                <dl className={cn("grid gap-[18px]", hours || xp ? "mt-6" : "m-0")}>
                  <Fact icon={<CalendarDays strokeWidth={2} />} label={t("date")}>
                    {dateRangeLabel(opportunity.startsAt, opportunity.endsAt, locale)}
                  </Fact>
                  {daily ? (
                    <Fact icon={<Clock strokeWidth={2} />} label={t("dailyTime")}>
                      {daily.kind === "same" ? (daily.days > 1 ? t("eachDay", { time: daily.time }) : daily.time) : t("timesVary")}
                      {daily.days > 1 ? (
                        <span className="mt-0.5 block text-sm font-medium text-fog-500">
                          {opportunity.allDaysRequired ? t("allDays", { count: daily.days }) : t("someDays")}
                        </span>
                      ) : null}
                    </Fact>
                  ) : null}
                  {place ? (
                    <Fact icon={<MapPin strokeWidth={2} />} label={t("place")}>
                      {place}
                      {map ? (
                        <a
                          href={map}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 block text-sm font-bold text-blue-600 underline-offset-4 hover:underline"
                        >
                          {t("map")}
                        </a>
                      ) : null}
                    </Fact>
                  ) : null}
                  {opportunity.open && opportunity.capacity !== null && opportunity.spotsRemaining !== null ? (
                    <Fact
                      icon={<Users strokeWidth={2} />}
                      label={opportunity.kind === "volunteering" ? t("capacity") : t("capacityCompetition")}
                    >
                      {t("spotsOf", {
                        capacity: opportunity.capacity,
                        capacityLabel: formatCount(opportunity.capacity, locale),
                        spots: opportunity.spotsRemaining,
                        spotsLabel: formatCount(opportunity.spotsRemaining, locale),
                      })}
                    </Fact>
                  ) : null}
                  <Fact icon={<House strokeWidth={2} />} label={t("format")}>
                    {t(`formats.${opportunity.format}`)}
                  </Fact>
                  <Fact icon={<Flag strokeWidth={2} />} label={opportunity.open ? t("deadline") : t("closedOn")}>
                    <span className={opportunity.open ? "text-orange-ink" : undefined}>{deadline}</span>
                  </Fact>
                </dl>
                <div className="mt-6 flex items-center gap-2.5 border-t border-fog-200 pt-5">
                  <PeopleDots count={opportunity.applicantCount} large />
                  <span className="text-sm font-semibold text-fog-700">
                    {cards("applications", { count: opportunity.applicantCount })}
                  </span>
                </div>
                {opportunity.open ? (
                  <a
                    href={apply}
                    className="mt-5 flex h-14 items-center justify-center rounded-[14px] bg-orange-600 text-[17px] font-bold text-knockout transition-colors hover:bg-orange-700 max-[980px]:hidden"
                  >
                    {t("apply")}
                  </a>
                ) : (
                  <p className="mt-5 mb-0 flex h-14 items-center justify-center rounded-[14px] bg-fog-100 text-[17px] font-bold text-fog-500">
                    {t("finished")}
                  </p>
                )}
                <div className={cn("mt-2.5 grid gap-2.5", save && opportunity.open ? "grid-cols-2" : "grid-cols-1")}>
                  {save && opportunity.open ? (
                    <a
                      href={save}
                      className="flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-fog-300 bg-knockout text-[15px] font-bold text-navy-900 transition-colors hover:bg-fog-100"
                    >
                      <Bookmark aria-hidden="true" className="size-[18px] flex-none" strokeWidth={2} />
                      {t("save")}
                    </a>
                  ) : null}
                  <ShareAction url={url} title={opportunity.title} labels={{ share: t("share"), copied: t("copied") }} />
                </div>
                {opportunity.open && opportunity.acceptanceMode ? (
                  <p className="mt-4 mb-0 text-center text-[13px] leading-[1.5] text-fog-500">
                    {opportunity.acceptanceMode === "automatic" ? t("instantNote") : t("reviewNote")}
                  </p>
                ) : null}
              </div>
            </aside>
          </div>

          {similar.length ? (
            <section aria-labelledby="similar-title" className="mt-16 min-[981px]:mt-28">
              <div className="flex items-end justify-between gap-4">
                <h2 id="similar-title" className="m-0 text-[26px] font-extrabold tracking-[-0.03em] min-[981px]:text-[32px]">
                  {t("similar")}
                </h2>
                <Link href={navHref("opportunities")} className="text-[15px] font-bold whitespace-nowrap text-blue-600">
                  {t("seeAll")}
                </Link>
              </div>
              <ul role="list" className="mt-6 grid grid-cols-3 gap-6 max-[980px]:grid-cols-1 max-[980px]:[&>li:nth-child(n+2)]:hidden">
                {similar.map((card) => (
                  <li key={card.slug} className="flex flex-col">
                    <OpportunityCard card={card} labels={labels} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        {opportunity.open ? (
          <div className="sticky bottom-0 z-30 flex items-center gap-3.5 border-t border-fog-200 bg-knockout px-5 pt-3 pb-4 shadow-[0_-12px_32px_-24px_color-mix(in_srgb,var(--color-navy-900)_35%,transparent)] min-[981px]:hidden">
            <div className="flex-none">
              <p className="m-0 text-xs font-semibold text-fog-500">{t("deadline")}</p>
              <p className="mt-0.5 mb-0 text-[15px] font-bold text-orange-ink">{deadline}</p>
            </div>
            <a
              href={apply}
              className="flex h-[52px] flex-1 items-center justify-center rounded-[14px] bg-orange-600 text-base font-bold text-knockout transition-colors hover:bg-orange-700"
            >
              {t("apply")}
            </a>
          </div>
        ) : null}
      </div>
    </>
  );
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3.5">
      <span
        aria-hidden="true"
        className="flex size-9 flex-none items-center justify-center rounded-[10px] bg-blue-50 text-blue-600 [&>svg]:size-[18px]"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[13px] font-semibold text-fog-500">{label}</dt>
        <dd className="mt-0.5 ml-0 text-base font-bold text-navy-900">{children}</dd>
      </div>
    </div>
  );
}
