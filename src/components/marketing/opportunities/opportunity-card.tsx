import { CalendarDays, ImageIcon, MapPin } from "lucide-react";
import Image from "next/image";

import { ShareButton } from "@/components/marketing/home/share-button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type OpportunityCardTint = "blue" | "violet" | "sand";

export type OpportunityCardData = {
  slug: string;
  title: string;
  organizer: string;
  kind: "volunteering" | "competition";
  kindLabel: string;
  hoursLabel: string | null;
  xpLabel: string | null;
  dateLabel: string;
  place: string;
  peopleLabel: string;
  applicants: number;
  cover: { src: string; width: number; height: number } | null;
  tint: OpportunityCardTint;
  href: string;
  applyHref: string;
  shareUrl: string;
  finished: boolean;
};

export type OpportunityCardLabels = {
  apply: string;
  share: string;
  copied: string;
  finished: string;
};

const TINT: Record<OpportunityCardTint, string> = {
  blue: "bg-tint-blue",
  violet: "bg-tint-violet",
  sand: "bg-tint-sand",
};

const DOT_TONES = ["bg-fog-150", "bg-fog-350", "bg-fog-400"] as const;

export function PeopleDots({ count, large = false }: { count: number; large?: boolean }) {
  const shown = Math.max(0, Math.min(count, DOT_TONES.length));
  if (!shown) return null;
  return (
    <span aria-hidden="true" className="flex">
      {DOT_TONES.slice(0, shown).map((tone, index) => (
        <span
          key={tone}
          className={cn(
            "rounded-full shadow-[0_0_0_2px_var(--color-knockout)]",
            large ? "size-7" : "size-[26px]",
            index > 0 ? (large ? "-ml-[9px]" : "-ml-2") : null,
            tone,
          )}
        />
      ))}
    </span>
  );
}

export const CARD_TINTS: readonly OpportunityCardTint[] = ["blue", "violet", "sand"];

export function OpportunityCard({
  card,
  labels,
  headingLevel = 3,
}: {
  card: OpportunityCardData;
  labels: OpportunityCardLabels;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <article
      className={cn(
        "op-card relative flex h-full flex-col overflow-hidden rounded-[20px] border border-fog-200 bg-knockout",
        card.finished ? null : "op-card-live",
      )}
    >
      <div
        className={cn(
          "relative flex aspect-video items-center justify-center overflow-hidden",
          TINT[card.tint],
        )}
      >
        {card.cover ? (
          <Image
            src={card.cover.src}
            alt=""
            width={card.cover.width}
            height={card.cover.height}
            unoptimized
            className="size-full object-cover"
          />
        ) : (
          <ImageIcon aria-hidden="true" className="size-11 text-navy-900/28" strokeWidth={1.5} />
        )}
        <span
          className={cn(
            "absolute top-3.5 left-3.5 inline-flex h-7 items-center rounded-full px-3 text-[13px] font-bold text-knockout",
            card.kind === "volunteering" ? "bg-blue-600" : "bg-navy-900",
          )}
        >
          {card.kindLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-6 pt-5 pb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="m-0 min-w-0 truncate text-sm font-semibold text-fog-500">{card.organizer}</p>
          <div className="flex flex-none gap-1.5">
            {card.hoursLabel ? (
              <span className="inline-flex h-7 items-center rounded-lg bg-orange-50 px-2.5 text-[13px] font-extrabold text-orange-ink">
                {card.hoursLabel}
              </span>
            ) : null}
            {card.xpLabel ? (
              <span className="inline-flex h-7 items-center rounded-lg bg-blue-50 px-2.5 text-[13px] font-extrabold text-blue-ink">
                {card.xpLabel}
              </span>
            ) : null}
          </div>
        </div>
        <Heading className="mt-2.5 mb-0 line-clamp-2 text-[21px] leading-[1.25] font-bold tracking-[-0.02em] text-navy-900">
          <Link
            href={card.href}
            className="op-link rounded-sm transition-colors hover:text-blue-600 focus-visible:outline-blue-600"
          >
            {card.title}
          </Link>
        </Heading>
        <ul className="mt-4 grid gap-2 text-[15px] text-fog-700">
          <li className="flex items-start gap-2.5">
            <CalendarDays aria-hidden="true" className="mt-0.5 size-[17px] flex-none text-blue-600" strokeWidth={2} />
            {card.dateLabel}
          </li>
          {card.place ? (
            <li className="flex min-w-0 items-start gap-2.5">
              <MapPin aria-hidden="true" className="mt-0.5 size-[17px] flex-none text-blue-600" strokeWidth={2} />
              <span className="line-clamp-2">{card.place}</span>
            </li>
          ) : null}
        </ul>
        <div className="mt-auto flex items-center gap-2.5 pt-5">
          <PeopleDots count={card.applicants} />
          <span className="text-sm font-semibold text-fog-700">{card.peopleLabel}</span>
        </div>
        {card.finished ? (
          <p className="mt-4 mb-0 flex h-[50px] items-center justify-center rounded-xl bg-fog-100 text-base font-bold text-fog-500">
            {labels.finished}
          </p>
        ) : (
          <div className="op-raise mt-4 flex gap-2.5">
            <a
              href={card.applyHref}
              className="flex h-[50px] flex-1 items-center justify-center rounded-xl bg-orange-600 text-base font-bold text-knockout transition-colors hover:bg-orange-700"
            >
              {labels.apply}
            </a>
            <ShareButton url={card.shareUrl} title={card.title} labels={{ share: labels.share, copied: labels.copied }} />
          </div>
        )}
      </div>
    </article>
  );
}
