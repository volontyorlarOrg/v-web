import { describe, expect, it } from "vitest";

import {
  dailyTime,
  dateRangeLabel,
  initials,
  mapSearchUrl,
  placeParts,
  plainExcerpt,
} from "@/lib/opportunities/format";

describe("opportunity formatting", () => {
  it("shows one day with its Tashkent start time", () => {
    expect(dateRangeLabel("2026-12-15T04:00:00.000Z", "2026-12-15T08:00:00.000Z", "en")).toBe("December 15, 09:00");
  });

  it("shows a range across days", () => {
    expect(dateRangeLabel("2026-12-15T04:00:00.000Z", "2026-12-17T08:00:00.000Z", "en")).toMatch(/^December 15\s–\s17$/u);
  });

  it("reads one shared daily time, or says the times vary", () => {
    expect(
      dailyTime([
        { date: "2026-12-15", startTime: "09:00", endTime: "13:00" },
        { date: "2026-12-16", startTime: "09:00", endTime: "13:00" },
      ]),
    ).toEqual({ kind: "same", time: "09:00–13:00", days: 2 });
    expect(
      dailyTime([
        { date: "2026-12-15", startTime: "09:00", endTime: "13:00" },
        { date: "2026-12-16", startTime: "10:00", endTime: "13:00" },
      ]),
    ).toEqual({ kind: "varies", days: 2 });
    expect(dailyTime([])).toBeNull();
  });

  it("joins place parts once each, ignoring case and blanks", () => {
    expect(placeParts(["Navoiy library", " ", "Toshkent", "toshkent", null])).toBe("Navoiy library, Toshkent");
  });

  it("builds a map search only for a real place", () => {
    expect(mapSearchUrl("Humo Arena, Toshkent")).toBe(
      "https://www.google.com/maps/search/?api=1&query=Humo%20Arena%2C%20Toshkent",
    );
    expect(mapSearchUrl("  ")).toBeNull();
  });

  it("takes two initials from an organiser name", () => {
    expect(initials("Youth Volunteer Club")).toBe("YV");
    expect(initials("«Oʻzbekiston» jamgʻarmasi")).toBe("OJ");
  });

  it("cuts a long description at a word", () => {
    const text = "word ".repeat(60);
    const excerpt = plainExcerpt(text, 40);
    expect(excerpt.endsWith("…")).toBe(true);
    expect(Array.from(excerpt).length).toBeLessThanOrEqual(40);
    expect(plainExcerpt("Short\n\ntext")).toBe("Short text");
  });
});
