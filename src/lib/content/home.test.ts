import { describe, expect, it } from "vitest";

import {
  checkUsername,
  heroFaces,
  initialsOf,
  LEVEL_STEPS,
  normaliseUsername,
  PARTNER_LOGOS,
  podiumOf,
  SAMPLE_JOINERS,
  SAMPLE_OPPORTUNITIES,
  TEAM_ROWS,
} from "@/lib/content/home";

describe("username check on the landing page", () => {
  it("follows the backend rule of 5 to 32 lowercase letters, digits or underscores", () => {
    expect(checkUsername("")).toBe("empty");
    expect(checkUsername("abc")).toBe("short");
    expect(checkUsername("abcde")).toBe("ok");
    expect(checkUsername("vol_2026")).toBe("ok");
    expect(checkUsername("a".repeat(32))).toBe("ok");
    expect(checkUsername("a".repeat(33))).toBe("invalid");
    expect(checkUsername("dot.name")).toBe("invalid");
    expect(checkUsername("Upper")).toBe("invalid");
  });

  it("lowercases and strips spaces and a leading @ as the visitor types", () => {
    expect(normaliseUsername("@Ali Valiyev")).toBe("alivaliyev");
  });
});

const leader = (username: string, xp: number, avatarUrl: string | null = null, rank = 1) => ({
  rank,
  displayName: `${username[0].toUpperCase()}${username.slice(1)} Volunteer`,
  username,
  avatarUrl,
  xp,
});

describe("podium", () => {
  it("places the backend's ranks one to three and nobody else", () => {
    const podium = podiumOf([
      leader("aziza", 420, null, 1),
      leader("bekzod", 310, null, 2),
      leader("dilnoza", 250, null, 3),
      leader("sardor", 180, null, 4),
    ]);
    expect(podium.map((entry) => [entry.place, entry.username, entry.xp])).toEqual([
      [1, "aziza", 420],
      [2, "bekzod", 310],
      [3, "dilnoza", 250],
    ]);
  });

  it("never moves someone up a place when a rank is missing", () => {
    const podium = podiumOf([leader("bekzod", 310, null, 2), leader("dilnoza", 250, null, 3), leader("sardor", 180, null, 4)]);
    expect(podium.map((entry) => [entry.place, entry.username])).toEqual([
      [2, "bekzod"],
      [3, "dilnoza"],
    ]);
  });

  it("stays empty without live data instead of showing invented people", () => {
    expect(podiumOf([])).toEqual([]);
  });

  it("draws initials from letters, even in styled Unicode names", () => {
    expect(initialsOf("Abdulaziz Yusupaliev")).toBe("AY");
    expect(initialsOf("Parizoda")).toBe("P");
    expect(initialsOf("⋆𝑁𝑖𝑔𝑖𝑛𝑎")).toBe("N");
    expect(initialsOf("🙂 Aziza")).toBe("A");
    expect(initialsOf("2024Aziza Karimova")).toBe("AK");
    expect(initialsOf("2024")).toBe("2");
  });
});

describe("hero faces", () => {
  it("shows real volunteers, photos first", () => {
    const faces = heroFaces([
      leader("aziza", 420),
      leader("bekzod", 310, "https://cdn.example/b.webp"),
      leader("dilnoza", 250),
    ]);
    expect(faces.map((face) => [face.key, face.avatarUrl])).toEqual([
      ["bekzod", "https://cdn.example/b.webp"],
      ["aziza", null],
      ["dilnoza", null],
    ]);
    expect(faces[1].initials).toBe("AV");
  });

  it("keeps the sample initials until three real volunteers are listed", () => {
    expect(heroFaces([leader("aziza", 420), leader("bekzod", 310)])).toBe(SAMPLE_JOINERS);
  });
});

describe("levels", () => {
  it("match the backend's verified-hour thresholds", () => {
    expect(LEVEL_STEPS.map((step) => [step.id, step.hours])).toEqual([
      ["newcomer", 0],
      ["volunteer", 10],
      ["supervisor", 50],
      ["coordinator", 100],
      ["leader", 250],
    ]);
  });
});

describe("snapshot content", () => {
  it("shows volunteering XP as 10 per hour and competitions as a range", () => {
    for (const item of SAMPLE_OPPORTUNITIES) {
      if (item.kind === "volunteering") {
        expect(item.hours, item.slug).not.toBeNull();
        expect(item.xp.max, item.slug).toBe((item.hours ?? 0) * 10);
      } else {
        expect(item.hours, item.slug).toBeNull();
        expect(item.xp.min, item.slug).toBeLessThan(item.xp.max);
      }
    }
  });

  it("covers both kinds so every filter tab has cards", () => {
    const kinds = new Set(SAMPLE_OPPORTUNITIES.map((item) => item.kind));
    expect(kinds).toEqual(new Set(["volunteering", "competition"]));
  });

  it("serves every image from the site itself", () => {
    const sources = [
      ...SAMPLE_OPPORTUNITIES.map((item) => item.cover.src),
      ...PARTNER_LOGOS.map((logo) => logo.src),
      ...TEAM_ROWS.flat().map((photo) => photo.src),
    ];
    for (const source of sources) expect(source.startsWith("/"), source).toBe(true);
  });
});
