import { useTranslations } from "next-intl";

import { OpportunityBoard } from "@/components/marketing/home/opportunity-board";
import type { OpportunityCardData } from "@/components/marketing/opportunities/opportunity-card";
import { Link } from "@/i18n/navigation";
import { navHref } from "@/lib/routing/routes";

const GHOST_TINTS = ["bg-tint-blue", "bg-tint-violet", "bg-tint-sand"] as const;

export function OpportunitiesSection({ cards }: { cards: readonly OpportunityCardData[] }) {
  const t = useTranslations("home.opportunities");
  const page = useTranslations("opportunitiesPage");

  return (
    <section
      id="imkoniyatlar"
      aria-labelledby="opportunities-title"
      className="scroll-mt-4 bg-fog-50 px-5 pt-[72px] pb-20 text-navy-900 min-[981px]:px-[132px] min-[981px]:pt-28 min-[981px]:pb-[104px]"
    >
      <div className="mx-auto max-w-[1176px]">
        <h2 id="opportunities-title" className="m-0 text-[40px] leading-[1.02] font-extrabold tracking-[-0.04em] min-[981px]:text-[56px]">
          {t("title")}
        </h2>
        <p className="mt-4 mb-0 text-[19px] leading-[1.5] text-fog-600">{t("lead")}</p>

        {cards.length ? (
          <OpportunityBoard
          cards={cards}
          labels={{
            filter: t("filterLabel"),
            filters: {
              all: t("filters.all"),
              volunteering: t("filters.volunteering"),
              competition: t("filters.competition"),
            },
            apply: t("apply"),
            share: t("share"),
            copied: t("copied"),
            finished: t("finished"),
            }}
          />
        ) : (
          <p className="mt-10 mb-0 text-[17px] leading-[1.55] text-fog-600">{page("emptyOpen")}</p>
        )}

        <div className="relative mt-6">
          <div
            aria-hidden="true"
            className="op-more pointer-events-none grid h-[250px] grid-cols-3 gap-6 overflow-hidden max-[980px]:grid-cols-1"
          >
            {GHOST_TINTS.map((tint, index) => (
              <div
                key={tint}
                className={`overflow-hidden rounded-[20px] border border-fog-200 bg-knockout ${index > 0 ? "max-[980px]:hidden" : ""}`}
              >
                <div className={`aspect-video ${tint}`} />
                <div className="px-6 py-[22px]">
                  <div className="h-3 w-2/5 rounded-md bg-fog-200" />
                  <div className="mt-3.5 h-[18px] w-[85%] rounded-md bg-fog-150" />
                </div>
              </div>
            ))}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex justify-center">
            <Link
              href={navHref("opportunities")}
              className="inline-flex h-[52px] items-center rounded-xl border-[1.5px] border-navy-900 bg-fog-50 px-7 text-base font-bold text-navy-900 transition-colors hover:bg-navy-900 hover:text-knockout"
            >
              {t("all")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
