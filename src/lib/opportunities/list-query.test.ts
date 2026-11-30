import { describe, expect, it } from "vitest";

import { isFilteredQuery, LIST_MAX, listSearch, readListQuery } from "@/lib/opportunities/list-query";

describe("opportunity list query", () => {
  it("starts with six open and three finished, every kind", () => {
    expect(readListQuery({})).toEqual({ kind: null, q: "", open: 6, past: 3 });
  });

  it("reads a known kind, a trimmed search and bounded counts", () => {
    expect(readListQuery({ kind: "competition", q: "  Humo ", open: "12", past: "9" })).toEqual({
      kind: "competition",
      q: "Humo",
      open: 12,
      past: 9,
    });
    expect(readListQuery({ kind: "party", open: "999", past: "-1" })).toMatchObject({
      kind: null,
      open: LIST_MAX,
      past: 3,
    });
    expect(readListQuery({ open: "1" }).open).toBe(6);
    expect(readListQuery({ q: "a".repeat(400) }).q).toHaveLength(120);
  });

  it("writes only what differs from the start", () => {
    const start = readListQuery({});
    expect(listSearch(start)).toBe("");
    expect(listSearch(start, { kind: "volunteering", open: 12 })).toBe("?kind=volunteering&open=12");
    expect(listSearch({ ...start, q: "Humo" }, { past: 9 })).toBe("?q=Humo&past=9");
  });

  it("treats only a real filter, search or longer list as a filtered view", () => {
    expect(isFilteredQuery({})).toBe(false);
    expect(isFilteredQuery({ q: "" })).toBe(false);
    expect(isFilteredQuery({ kind: "competition" })).toBe(true);
    expect(isFilteredQuery({ utm_source: "telegram", open: "6" })).toBe(false);
    expect(isFilteredQuery({ past: "9" })).toBe(true);
  });
});
