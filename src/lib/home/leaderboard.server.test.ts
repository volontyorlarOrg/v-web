import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { fetchLeaders, readLeaders } from "@/lib/home/leaderboard.server";

const aziza = {
  rank: 1,
  displayName: " Aziza Karimova ",
  username: "aziza_uz",
  avatarUrl: "https://cdn.example/avatars/aziza.webp",
  xp: 420,
};

describe("public leaderboard", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("keeps a well-formed entry and trims the name", () => {
    expect(readLeaders({ items: [aziza] })).toEqual([{ ...aziza, displayName: "Aziza Karimova" }]);
  });

  it.each([
    ["a reserved username", { username: "about" }],
    ["a username with a slash", { username: "aziza/../admin" }],
    ["an uppercase username", { username: "Aziza_uz" }],
    ["a fractional XP", { xp: 1.5 }],
    ["a zero rank", { rank: 0 }],
  ])("drops an entry with %s", (_label, change) => {
    expect(readLeaders({ items: [{ ...aziza, ...change }] })).toEqual([]);
  });

  it.each([
    ["an http photo", "http://cdn.example/a.webp"],
    ["a script photo", "javascript:alert(1)"],
    ["a photo with credentials", "https://user:pass@cdn.example/a.webp"],
    ["a missing photo", undefined],
  ])("keeps the volunteer but shows initials for %s", (_label, avatarUrl) => {
    expect(readLeaders({ items: [{ ...aziza, avatarUrl }] })?.[0]).toMatchObject({
      username: "aziza_uz",
      avatarUrl: null,
    });
  });

  it("falls back to the username for a blank name and shortens an overlong one", () => {
    expect(readLeaders({ items: [{ ...aziza, displayName: "   " }] })?.[0].displayName).toBe("aziza_uz");
    const long = readLeaders({ items: [{ ...aziza, displayName: "𝑁".repeat(120) }] })?.[0].displayName ?? "";
    expect(Array.from(long)).toHaveLength(80);
    expect(long.endsWith("…")).toBe(true);
  });

  it("orders by rank before keeping ten, so the top places are never cut", () => {
    const items = Array.from({ length: 12 }, (_, index) => ({
      ...aziza,
      rank: 12 - index,
      username: `volunteer_${index}`,
    }));
    const leaders = readLeaders({ items });
    expect(leaders).toHaveLength(10);
    expect(leaders?.map((leader) => leader.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(readLeaders({ items: "nope" })).toBeNull();
    expect(readLeaders(null)).toBeNull();
  });

  it("asks nothing when no backend is configured", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    expect(await fetchLeaders()).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("reads the backend's public leaderboard route", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "https://api.example.org/v1");
    const fetchSpy = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [aziza] })));
    vi.stubGlobal("fetch", fetchSpy);
    expect(await fetchLeaders()).toHaveLength(1);
    expect(fetchSpy.mock.calls[0][0]).toBe("https://api.example.org/public/leaderboard");
  });

  it("shows nobody when the backend fails", async () => {
    vi.stubEnv("VOLONTYORLAR_API_URL", "https://api.example.org");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await fetchLeaders()).toEqual([]);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 503 })));
    expect(await fetchLeaders()).toEqual([]);
  });
});
