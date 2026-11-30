"use client";

import { useState } from "react";

import {
  OpportunityCard,
  type OpportunityCardData,
  type OpportunityCardLabels,
} from "@/components/marketing/opportunities/opportunity-card";

type Filter = "all" | OpportunityCardData["kind"];

export function OpportunityBoard({
  cards,
  labels,
  limit = 3,
}: {
  cards: readonly OpportunityCardData[];
  limit?: number;
  labels: OpportunityCardLabels & {
    filter: string;
    filters: Record<Filter, string>;
  };
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = cards.filter((card) => filter === "all" || card.kind === filter).slice(0, limit);

  return (
    <>
      <div className="mt-10 flex items-center justify-between gap-5 max-[980px]:flex-col max-[980px]:items-start">
        <div
          role="group"
          aria-label={labels.filter}
          className="inline-flex rounded-[14px] border border-fog-200 bg-knockout p-1"
        >
          {(["all", "volunteering", "competition"] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className="h-11 rounded-[10px] px-[18px] text-[15px] font-bold text-fog-600 transition-colors hover:text-navy-900 aria-pressed:bg-navy-900 aria-pressed:text-knockout"
            >
              {labels.filters[id]}
            </button>
          ))}
        </div>
      </div>

      <ul role="list" className="mt-7 grid grid-cols-3 gap-6 max-[980px]:grid-cols-1">
        {shown.map((card) => (
          <li key={card.slug} className="flex flex-col">
            <OpportunityCard card={card} labels={labels} />
          </li>
        ))}
      </ul>
    </>
  );
}
