import "server-only";

import { apiOrigin } from "@/lib/home/stats.server";
import { rootPublicUsername } from "@/lib/public-profiles/routing";

export const LEADERBOARD_REVALIDATE_SECONDS = 60;

const DISPLAY_NAME_MAX_LENGTH = 80;
const LEADERBOARD_MAX_ITEMS = 10;

export type PublicLeader = {
  rank: number;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  xp: number;
};

function readAvatarUrl(value: unknown): string | null | undefined {
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function readLeader(value: unknown): PublicLeader | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const { rank, displayName, username, xp } = item;
  const avatarUrl = readAvatarUrl(item.avatarUrl);
  if (typeof rank !== "number" || !Number.isSafeInteger(rank) || rank < 1) return null;
  if (typeof xp !== "number" || !Number.isSafeInteger(xp)) return null;
  if (typeof username !== "string" || rootPublicUsername(`/${username}`) !== username) return null;
  if (typeof displayName !== "string") return null;
  const name = displayName.trim();
  if (!name || name.length > DISPLAY_NAME_MAX_LENGTH) return null;
  if (avatarUrl === undefined) return null;
  return { rank, displayName: name, username, avatarUrl, xp };
}

export function readLeaders(body: unknown): PublicLeader[] | null {
  if (!body || typeof body !== "object") return null;
  const items = (body as { items?: unknown }).items;
  if (!Array.isArray(items)) return null;
  return items
    .slice(0, LEADERBOARD_MAX_ITEMS)
    .map(readLeader)
    .filter((leader): leader is PublicLeader => leader !== null)
    .sort((a, b) => a.rank - b.rank);
}

export async function fetchLeaders(): Promise<PublicLeader[]> {
  const origin = apiOrigin();
  if (!origin) return [];
  try {
    const response = await fetch(`${origin}/public/leaderboard`, {
      next: { revalidate: LEADERBOARD_REVALIDATE_SECONDS, tags: ["home-leaderboard"] },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return [];
    return readLeaders(await response.json()) ?? [];
  } catch {
    return [];
  }
}
