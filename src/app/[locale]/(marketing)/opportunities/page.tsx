import { Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/marketing/json-ld";
import {
  opportunityCardLabels,
  opportunityCards,
  opportunityUrl,
} from "@/components/marketing/opportunities/cards.server";
import { OpportunityCard } from "@/components/marketing/opportunities/opportunity-card";
import { RibbonBand } from "@/components/marketing/opportunities/ribbon-band";
import { PageBreadcrumbJsonLd } from "@/components/marketing/page-breadcrumb-json-ld";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { opportunityListDestination } from "@/lib/content/cta";
import {
  isFilteredQuery,
  listSearch,
  OPEN_STEP,
  PAST_MORE_STEP,
  readListQuery,
} from "@/lib/opportunities/list-query";
import { fetchOpportunitiesOrNull } from "@/lib/opportunities/opportunities.server";
import { localePath, navHref } from "@/lib/routing/routes";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

const KIND_TABS = ["all", "volunteering", "competition"] as const;

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/opportunities">): Promise<Metadata> {
  const { locale } = await params;
  const metadata = await buildPageMetadata({
    locale: locale as Locale,
    route: "opportunities",
    namespace: "opportunitiesPage",
  });
  return isFilteredQuery(await searchParams) ? { ...metadata, robots: { index: false, follow: true } } : metadata;
}

export default async function OpportunitiesPage({ params, searchParams }: PageProps<"/[locale]/opportunities">) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);
  const query = readListQuery(await searchParams);
  const filter = { kind: query.kind ?? undefined, q: query.q || undefined };

  const [open, past, t, cards, labels] = await Promise.all([
    fetchOpportunitiesOrNull({ state: "open", limit: query.open, ...filter }),
    fetchOpportunitiesOrNull({ state: "past", limit: query.past, ...filter }),
    getTranslations({ locale, namespace: "opportunitiesPage" }),
    getTranslations({ locale, namespace: "home.opportunities" }),
    opportunityCardLabels(locale),
  ]);
  const [openCards, pastCards] = await Promise.all([
    opportunityCards(open?.items ?? [], locale),
    opportunityCards(past?.items ?? [], locale),
  ]);
  const unavailable = !open && !past;
  const app = opportunityListDestination(locale);
  const base = navHref("opportunities");

  return (
    <>
      <PageBreadcrumbJsonLd locale={locale} route="opportunities" />
      {openCards.length ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: openCards.map((card, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: opportunityUrl(locale, card.slug),
              name: card.title,
            })),
          }}
        />
      ) : null}
      <RibbonBand />
      <div className="bg-fog-50 text-navy-900">
        <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-20 min-[981px]:px-[132px] min-[981px]:pt-20 min-[981px]:pb-28">
          <h1 className="m-0 text-[40px] leading-[1.02] font-extrabold tracking-[-0.04em] min-[981px]:text-[56px]">
            {t("title")}
          </h1>
          <p className="mt-4 mb-0 text-[19px] leading-[1.5] text-fog-600">{t("lead")}</p>

          <div className="mt-10 flex items-center justify-between gap-5 max-[980px]:flex-col max-[980px]:items-stretch">
            <nav
              aria-label={cards("filterLabel")}
              className="inline-flex self-start rounded-[14px] border border-fog-200 bg-knockout p-1"
            >
              {KIND_TABS.map((id) => {
                const kind = id === "all" ? null : id;
                const current = query.kind === kind;
                return (
                  <Link
                    key={id}
                    href={`${base}${listSearch({ ...query, open: OPEN_STEP, past: 0 }, { kind })}`}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "inline-flex h-11 items-center rounded-[10px] px-[18px] text-[15px] font-bold transition-colors",
                      current ? "bg-navy-900 text-knockout" : "text-fog-600 hover:text-navy-900",
                    )}
                  >
                    {cards(`filters.${id}`)}
                  </Link>
                );
              })}
            </nav>
            <Form action={localePath(locale, "opportunities")} role="search" className="min-[981px]:w-[360px]">
              {query.kind ? <input type="hidden" name="kind" value={query.kind} /> : null}
              <label className="flex h-[52px] items-center gap-2.5 rounded-[14px] border border-fog-200 bg-knockout pr-1.5 pl-4 text-fog-500 transition-[border-color,box-shadow] focus-within:border-blue-600 focus-within:ring-3 focus-within:ring-blue-600/15">
                <Search aria-hidden="true" className="size-[19px] flex-none" strokeWidth={2} />
                <span className="sr-only">{t("searchLabel")}</span>
                <input
                  type="search"
                  name="q"
                  defaultValue={query.q}
                  maxLength={120}
                  placeholder={t("searchPlaceholder")}
                  className="h-full min-w-0 flex-1 border-0 bg-transparent text-[15px] text-navy-900 outline-none placeholder:text-fog-placeholder"
                />
                <button
                  type="submit"
                  className="h-10 flex-none rounded-[10px] bg-navy-900 px-4 text-sm font-bold text-knockout transition-colors hover:bg-navy-800"
                >
                  {t("searchSubmit")}
                </button>
              </label>
            </Form>
          </div>

          {unavailable ? (
            <div role="status" className="mt-14 rounded-[20px] border border-fog-200 bg-knockout p-8">
              <p className="m-0 text-[17px] leading-[1.55] text-fog-700">{t("unavailable")}</p>
              {app ? (
                <a
                  href={app.href}
                  className="mt-5 inline-flex h-[52px] items-center rounded-xl bg-orange-600 px-7 text-base font-bold text-knockout transition-colors hover:bg-orange-700"
                >
                  {t("openInApp")}
                </a>
              ) : null}
            </div>
          ) : (
            <>
              <section aria-labelledby="open-title" className="mt-14">
                <h2 id="open-title" className="m-0 text-[28px] font-extrabold tracking-[-0.03em]">
                  {t("open")}
                </h2>
                {openCards.length ? (
                  <ul role="list" className="mt-6 grid grid-cols-3 gap-6 max-[980px]:grid-cols-1">
                    {openCards.map((card) => (
                      <li key={card.slug} className="flex flex-col">
                        <OpportunityCard card={card} labels={labels} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyNote
                    message={query.q ? t("emptySearch", { query: query.q }) : t("emptyOpen")}
                    clear={
                      query.q
                        ? {
                            href: `${base}${listSearch(query, { q: "", open: OPEN_STEP, past: 0 })}`,
                            label: t("clearSearch"),
                          }
                        : null
                    }
                  />
                )}
                {open && open.total > openCards.length ? (
                  <MoreLink href={`${base}${listSearch(query, { open: query.open + OPEN_STEP })}`} label={t("more")} />
                ) : null}
              </section>

              {pastCards.length ? (
                <section aria-labelledby="past-title" className="mt-24 border-t border-fog-200 pt-14">
                  <h2 id="past-title" className="m-0 text-[28px] font-extrabold tracking-[-0.03em]">
                    {t("past")}
                  </h2>
                  <ul role="list" className="mt-6 grid grid-cols-3 gap-6 max-[980px]:grid-cols-1">
                    {pastCards.map((card) => (
                      <li key={card.slug} className="flex flex-col">
                        <OpportunityCard card={card} labels={labels} />
                      </li>
                    ))}
                  </ul>
                  {past && past.total > pastCards.length ? (
                    <MoreLink
                      href={`${base}${listSearch(query, { past: query.past + PAST_MORE_STEP })}`}
                      label={t("more")}
                    />
                  ) : null}
                </section>
              ) : null}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function MoreLink({ href, label }: { href: string; label: string }) {
  return (
    <div className="mt-8 flex justify-center">
      <Link
        href={href}
        scroll={false}
        className="inline-flex h-[52px] items-center rounded-xl border-[1.5px] border-navy-900 px-7 text-base font-bold text-navy-900 transition-colors hover:bg-navy-900 hover:text-knockout"
      >
        {label}
      </Link>
    </div>
  );
}

function EmptyNote({ message, clear }: { message: string; clear: { href: string; label: string } | null }) {
  return (
    <p className="mt-6 mb-0 text-[17px] leading-[1.55] text-fog-600">
      {message}
      {clear ? (
        <>
          {" "}
          <Link href={clear.href} className="font-bold text-blue-600 underline-offset-4 hover:underline">
            {clear.label}
          </Link>
        </>
      ) : null}
    </p>
  );
}
