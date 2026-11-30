import { describe, expect, it } from "vitest";

import { opportunityJsonLd, trailJsonLd } from "@/lib/opportunities/json-ld";
import type { OpportunityDetail } from "@/lib/opportunities/opportunities.server";

const opportunity: OpportunityDetail = {
  slug: "library-day",
  title: "Library day",
  kind: "volunteering",
  organization: { name: "Volontyorlar", logoUrl: null, verified: true },
  region: "tashkent-city",
  city: "Tashkent",
  locationName: "Navoiy library",
  format: "onsite",
  startsAt: "2026-12-15T04:00:00.000Z",
  endsAt: "2026-12-15T08:00:00.000Z",
  applicationDeadline: "2026-12-10T18:59:00.000Z",
  imageUrl: "https://cdn.example/cover.webp",
  hours: 4,
  xp: { min: 40, max: 40 },
  xpPerHour: 10,
  applicantCount: 12,
  open: true,
  capacity: 20,
  spotsRemaining: 7,
  acceptanceMode: "manual",
  description: "Shelve books.",
  requirements: [],
  essayPrompt: null,
  schedule: [],
  allDaysRequired: true,
  publishedAt: "2026-11-20T10:00:00.000Z",
  updatedAt: "2026-11-25T10:00:00.000Z",
};

function build(change: Partial<OpportunityDetail> = {}) {
  return opportunityJsonLd({
    opportunity: { ...opportunity, ...change },
    url: "https://example.org/uz/opportunities/library-day",
    applyUrl: "https://app.example.org/opportunities/library-day",
    description: "Help readers",
    region: "Toshkent shahri",
  });
}

describe("opportunity structured data", () => {
  it("describes an in-person event at its place", () => {
    expect(build()).toMatchObject({
      "@type": "Event",
      name: "Library day",
      startDate: "2026-12-15T04:00:00.000Z",
      endDate: "2026-12-15T08:00:00.000Z",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: "Navoiy library",
        address: { addressLocality: "Tashkent", addressRegion: "Toshkent shahri", addressCountry: "UZ" },
      },
      image: ["https://cdn.example/cover.webp"],
      organizer: { "@type": "Organization", name: "Volontyorlar" },
      offers: { price: 0, availability: "https://schema.org/InStock" },
    });
  });

  it("puts a remote event online and offers nothing once applications close", () => {
    const data = build({ format: "remote", open: false });
    expect(data).toMatchObject({
      eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
      location: { "@type": "VirtualLocation" },
    });
    expect(data).not.toHaveProperty("offers");
  });

  it("numbers the breadcrumb trail", () => {
    expect(
      trailJsonLd([
        { name: "Home", url: "https://example.org/uz" },
        { name: "Library day", url: "https://example.org/uz/opportunities/library-day" },
      ]).itemListElement,
    ).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://example.org/uz" },
      { "@type": "ListItem", position: 2, name: "Library day", item: "https://example.org/uz/opportunities/library-day" },
    ]);
  });
});
