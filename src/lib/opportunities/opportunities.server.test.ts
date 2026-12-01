import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  fetchOpportunities,
  fetchOpportunity,
  fetchOpportunitySitemap,
  opportunityListPath,
  readOpportunityDetail,
  readOpportunityPage,
  readOpportunitySitemap,
  readOpportunitySummary,
} from "@/lib/opportunities/opportunities.server";

const summary = {
  slug: "library-day",
  title: " Library day ",
  kind: "volunteering",
  organization: { name: "Volontyorlar", logoUrl: "https://cdn.example/logo.png", verified: true },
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
};

const detail = {
  ...summary,
  description: "Shelve books.",
  requirements: ["Age 14+", " ", 7],
  essayPrompt: "Why this library?",
  schedule: [
    { date: "2026-12-16", startTime: "09:00", endTime: "13:00" },
    { date: "2026-12-15", startTime: "09:00", endTime: "13:00" },
    { date: "soon", startTime: "09:00", endTime: "13:00" },
  ],
  allDaysRequired: false,
  publishedAt: "2026-11-20T10:00:00.000Z",
  updatedAt: "2026-11-25T10:00:00.000Z",
};

function respond(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe("public opportunities contract", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("keeps a well-formed card and trims its title", () => {
    expect(readOpportunitySummary(summary)).toEqual({ ...summary, title: "Library day" });
  });

  it.each([
    ["a slug with a slash", { slug: "library/../admin" }],
    ["an uppercase slug", { slug: "Library-Day" }],
    ["an unknown kind", { kind: "party" }],
    ["an unknown format", { format: "space" }],
    ["a missing title", { title: "  " }],
    ["a broken start", { startsAt: "tomorrow" }],
    ["a missing organiser", { organization: null }],
  ])("drops a card with %s", (_label, change) => {
    expect(readOpportunitySummary({ ...summary, ...change })).toBeNull();
  });

  it.each([
    ["an http cover", "http://cdn.example/a.webp"],
    ["a script cover", "javascript:alert(1)"],
    ["a cover with credentials", "https://user:pass@cdn.example/a.webp"],
  ])("keeps the card without %s", (_label, imageUrl) => {
    expect(readOpportunitySummary({ ...summary, imageUrl })?.imageUrl).toBeNull();
  });

  it("drops an XP range that runs backwards and a negative applicant count", () => {
    const item = readOpportunitySummary({ ...summary, xp: { min: 50, max: 10 }, applicantCount: -3 });
    expect(item?.xp).toBeNull();
    expect(item?.applicantCount).toBe(0);
  });

  it("reads places and acceptance mode, and reports unknown ones as missing", () => {
    expect(readOpportunitySummary({ ...summary, capacity: null, spotsRemaining: null })).toMatchObject({
      capacity: null,
      spotsRemaining: null,
    });
    expect(readOpportunitySummary({ ...summary, spotsRemaining: -1 })?.spotsRemaining).toBeNull();
    expect(readOpportunitySummary({ ...summary, spotsRemaining: 99 })?.spotsRemaining).toBe(20);
    expect(readOpportunitySummary({ ...summary, acceptanceMode: undefined })?.acceptanceMode).toBe("manual");
    expect(readOpportunitySummary({ ...summary, acceptanceMode: "lottery" })?.acceptanceMode).toBeNull();
  });

  it("gives a competition no XP per hour", () => {
    expect(readOpportunitySummary({ ...summary, kind: "competition" })?.xpPerHour).toBeNull();
  });

  it("reads the detail with clean requirements and a sorted, valid schedule", () => {
    expect(readOpportunityDetail(detail)).toMatchObject({
      requirements: ["Age 14+"],
      essayPrompt: "Why this library?",
      schedule: [
        { date: "2026-12-15", startTime: "09:00", endTime: "13:00" },
        { date: "2026-12-16", startTime: "09:00", endTime: "13:00" },
      ],
      allDaysRequired: false,
      updatedAt: "2026-11-25T10:00:00.000Z",
    });
  });

  it("skips bad cards in a page and keeps the total", () => {
    expect(readOpportunityPage({ items: [summary, { slug: "x" }], total: 9 })).toEqual({
      items: [{ ...summary, title: "Library day" }],
      total: 9,
    });
    expect(readOpportunityPage({ nope: true })).toBeNull();
  });

  it("keeps only well-formed sitemap entries", () => {
    expect(
      readOpportunitySitemap({
        items: [
          { slug: "library-day", updatedAt: "2026-11-25T10:00:00.000Z" },
          { slug: "../etc", updatedAt: "2026-11-25T10:00:00.000Z" },
          { slug: "riverbank", updatedAt: "never" },
        ],
      }),
    ).toEqual([{ slug: "library-day", updatedAt: "2026-11-25T10:00:00.000Z" }]);
  });

  it("sends only the parameters the backend accepts", () => {
    expect(opportunityListPath({ state: "past", kind: "competition", q: "  Navoiy ", page: 2, pageSize: 6 })).toBe(
      "/public/opportunities?state=past&kind=competition&q=Navoiy&page=2&pageSize=6",
    );
    expect(opportunityListPath({ state: "open", page: 1, pageSize: 3 })).toBe(
      "/public/opportunities?state=open&page=1&pageSize=3",
    );
  });

  it("reads more than one backend page when asked for more than a page holds", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "https://api.example");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: Array.from({ length: 24 }, (_, i) => ({ ...summary, slug: `a-${i}` })), total: 30 })),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: Array.from({ length: 6 }, (_, i) => ({ ...summary, slug: `b-${i}` })), total: 30 })),
      );
    vi.stubGlobal("fetch", fetchMock);
    const result = await fetchOpportunities({ state: "open", limit: 30 });
    expect(result.items).toHaveLength(30);
    expect(result.total).toBe(30);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("https://api.example/public/opportunities?state=open&page=2&pageSize=24");
  });

  it("answers null for an unknown or malformed slug", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "https://api.example");
    const fetchMock = respond({ code: "opportunityNotFound" }, 404);
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchOpportunity("missing-day")).resolves.toBeNull();
    await expect(fetchOpportunity("../admin")).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("treats a page as missing when no backend is configured", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchOpportunity("library-day")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads a missing list route as an empty list, not an outage", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "https://api.example");
    vi.stubGlobal("fetch", respond({ message: "Not found" }, 404));
    await expect(fetchOpportunities({ state: "open", limit: 6 })).resolves.toEqual({ items: [], total: 0 });
  });

  it("fails loudly when the backend is down, so the page is not cached as missing", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "https://api.example");
    vi.stubGlobal("fetch", respond({}, 503));
    await expect(fetchOpportunity("broken-day")).rejects.toThrow();
  });

  it("reads the sitemap list", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "https://api.example");
    vi.stubGlobal("fetch", respond({ items: [{ slug: "library-day", updatedAt: "2026-11-25T10:00:00.000Z" }] }));
    await expect(fetchOpportunitySitemap()).resolves.toEqual([
      { slug: "library-day", updatedAt: "2026-11-25T10:00:00.000Z" },
    ]);
  });
});
