import "server-only";

import { cache } from "react";

import { apiOrigin } from "@/lib/home/stats.server";

export const OPPORTUNITIES_REVALIDATE_SECONDS = 15;
export const OPPORTUNITY_PAGE_SIZE_MAX = 24;
export const OPPORTUNITY_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MAX_LENGTH = 200;
const TEXT_MAX_LENGTH = 20_000;
const SEARCH_MAX_LENGTH = 120;

export const OPPORTUNITY_KINDS = ["volunteering", "competition"] as const;
export type OpportunityKind = (typeof OPPORTUNITY_KINDS)[number];
export const OPPORTUNITY_FORMATS = ["onsite", "remote", "hybrid"] as const;
export type OpportunityFormat = (typeof OPPORTUNITY_FORMATS)[number];
export type OpportunityState = "open" | "past";

export type OpportunitySummary = {
  slug: string;
  title: string;
  kind: OpportunityKind;
  organization: { name: string; logoUrl: string | null; verified: boolean };
  region: string;
  city: string | null;
  locationName: string | null;
  format: OpportunityFormat;
  startsAt: string;
  endsAt: string | null;
  applicationDeadline: string;
  imageUrl: string | null;
  hours: number | null;
  xp: { min: number; max: number } | null;
  xpPerHour: number | null;
  applicantCount: number;
  open: boolean;
  capacity: number | null;
  spotsRemaining: number | null;
  acceptanceMode: "manual" | "automatic" | null;
};

export type ScheduleDay = { date: string; startTime: string; endTime: string };

export type OpportunityDetail = OpportunitySummary & {
  description: string;
  requirements: string[];
  essayPrompt: string | null;
  schedule: ScheduleDay[];
  allDaysRequired: boolean;
  publishedAt: string | null;
  updatedAt: string;
};

export type OpportunityPage = { items: OpportunitySummary[]; total: number };

export class OpportunityLoadError extends Error {}

type JsonObject = Record<string, unknown>;

function isRecord(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown, max = TEXT_MAX_LENGTH): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const characters = Array.from(trimmed);
  return characters.length > max ? `${characters.slice(0, max - 1).join("").trimEnd()}…` : trimmed;
}

function instant(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

function count(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function spotsLeft(capacity: number | null, spots: number | null): number | null {
  if (capacity === null || spots === null) return null;
  return Math.min(spots, capacity);
}

export function isOpportunitySlug(value: string): boolean {
  return value.length <= SLUG_MAX_LENGTH && OPPORTUNITY_SLUG.test(value);
}

function readXp(value: unknown): { min: number; max: number } | null {
  if (!isRecord(value)) return null;
  const min = count(value.min);
  const max = count(value.max);
  return min === null || max === null || min > max ? null : { min, max };
}

export function readOpportunitySummary(value: unknown): OpportunitySummary | null {
  if (!isRecord(value) || !isRecord(value.organization)) return null;
  const slug = typeof value.slug === "string" && isOpportunitySlug(value.slug) ? value.slug : null;
  const title = text(value.title, 200);
  const organizer = text(value.organization.name, 120);
  const kind = OPPORTUNITY_KINDS.find((candidate) => candidate === value.kind);
  const format = OPPORTUNITY_FORMATS.find((candidate) => candidate === value.format);
  const startsAt = instant(value.startsAt);
  const applicationDeadline = instant(value.applicationDeadline);
  const region = typeof value.region === "string" && /^[a-z-]{2,40}$/.test(value.region) ? value.region : null;
  if (!slug || !title || !organizer || !kind || !format || !startsAt || !applicationDeadline || !region) {
    return null;
  }
  const hours =
    typeof value.hours === "number" && Number.isFinite(value.hours) && value.hours > 0 ? value.hours : null;
  return {
    slug,
    title,
    kind,
    organization: {
      name: organizer,
      logoUrl: httpsUrl(value.organization.logoUrl),
      verified: value.organization.verified === true,
    },
    region,
    city: text(value.city, 120),
    locationName: text(value.locationName, 200),
    format,
    startsAt,
    endsAt: instant(value.endsAt),
    applicationDeadline,
    imageUrl: httpsUrl(value.imageUrl),
    hours,
    xp: readXp(value.xp),
    xpPerHour: kind === "volunteering" ? count(value.xpPerHour) : null,
    applicantCount: count(value.applicantCount) ?? 0,
    open: value.open === true,
    capacity: count(value.capacity),
    spotsRemaining: spotsLeft(count(value.capacity), count(value.spotsRemaining)),
    acceptanceMode:
      value.acceptanceMode === undefined
        ? "manual"
        : value.acceptanceMode === "manual" || value.acceptanceMode === "automatic"
          ? value.acceptanceMode
          : null,
  };
}

function readSchedule(value: unknown): ScheduleDay[] {
  if (!Array.isArray(value)) return [];
  return value
    .flatMap((day) => {
      if (!isRecord(day)) return [];
      const { date, startTime, endTime } = day;
      if (
        typeof date !== "string" ||
        typeof startTime !== "string" ||
        typeof endTime !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !/^\d{2}:\d{2}$/.test(startTime) ||
        !/^\d{2}:\d{2}$/.test(endTime)
      ) {
        return [];
      }
      return [{ date, startTime, endTime }];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function readOpportunityDetail(value: unknown): OpportunityDetail | null {
  const summary = readOpportunitySummary(value);
  if (!summary || !isRecord(value)) return null;
  return {
    ...summary,
    description: text(value.description) ?? "",
    requirements: Array.isArray(value.requirements)
      ? value.requirements.flatMap((item) => text(item, 400) ?? []).slice(0, 30)
      : [],
    essayPrompt: text(value.essayPrompt, 1000),
    schedule: readSchedule(value.schedule),
    allDaysRequired: value.allDaysRequired !== false,
    publishedAt: instant(value.publishedAt),
    updatedAt: instant(value.updatedAt) ?? summary.startsAt,
  };
}

export function readOpportunityPage(body: unknown): OpportunityPage | null {
  if (!isRecord(body) || !Array.isArray(body.items)) return null;
  const items = body.items
    .map(readOpportunitySummary)
    .filter((item): item is OpportunitySummary => item !== null);
  return { items, total: count(body.total) ?? items.length };
}

export function readOpportunitySitemap(body: unknown): { slug: string; updatedAt: string }[] {
  if (!isRecord(body) || !Array.isArray(body.items)) return [];
  return body.items.flatMap((item) => {
    if (!isRecord(item) || typeof item.slug !== "string" || !isOpportunitySlug(item.slug)) return [];
    const updatedAt = instant(item.updatedAt);
    return updatedAt ? [{ slug: item.slug, updatedAt }] : [];
  });
}

async function getJson(path: string, timeout = 6000): Promise<unknown | null> {
  const origin = apiOrigin();
  if (!origin) throw new OpportunityLoadError("notConfigured");
  let response: Response;
  try {
    response = await fetch(`${origin}${path}`, {
      next: { revalidate: OPPORTUNITIES_REVALIDATE_SECONDS, tags: ["opportunities"] },
      signal: AbortSignal.timeout(timeout),
    });
  } catch (cause) {
    throw new OpportunityLoadError("unavailable", { cause });
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new OpportunityLoadError("unavailable");
  return response.json() as Promise<unknown>;
}

export type OpportunityQuery = {
  state: OpportunityState;
  kind?: OpportunityKind;
  q?: string;
  limit: number;
};

export function opportunityListPath({
  state,
  kind,
  q,
  page,
  pageSize,
}: Omit<OpportunityQuery, "limit"> & { page: number; pageSize: number }): string {
  const params = new URLSearchParams({ state });
  if (kind) params.set("kind", kind);
  const search = q?.trim().slice(0, SEARCH_MAX_LENGTH);
  if (search) params.set("q", search);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  return `/public/opportunities?${params.toString()}`;
}

export async function fetchOpportunities(query: OpportunityQuery): Promise<OpportunityPage> {
  const limit = Math.max(1, Math.min(query.limit, OPPORTUNITY_PAGE_SIZE_MAX * 4));
  const pageSize = Math.min(limit, OPPORTUNITY_PAGE_SIZE_MAX);
  const items: OpportunitySummary[] = [];
  let total = 0;
  for (let page = 1; items.length < limit; page += 1) {
    const body = await getJson(opportunityListPath({ ...query, page, pageSize }));
    if (body === null) break;
    const result = readOpportunityPage(body);
    if (!result) throw new OpportunityLoadError("unavailable");
    total = result.total;
    items.push(...result.items);
    if (page * pageSize >= total || !result.items.length) break;
  }
  return { items: items.slice(0, limit), total };
}

export async function fetchOpportunitiesOrNull(query: OpportunityQuery): Promise<OpportunityPage | null> {
  try {
    return await fetchOpportunities(query);
  } catch {
    return null;
  }
}

export const fetchOpportunity = cache(async (slug: string): Promise<OpportunityDetail | null> => {
  if (!isOpportunitySlug(slug) || !apiOrigin()) return null;
  const body = await getJson(`/public/opportunities/${encodeURIComponent(slug)}`);
  if (body === null) return null;
  const detail = readOpportunityDetail(body);
  if (!detail) throw new OpportunityLoadError("unavailable");
  return detail;
});

export async function fetchOpportunitySitemap(): Promise<{ slug: string; updatedAt: string }[]> {
  return readOpportunitySitemap(await getJson("/public/opportunity-sitemap", 10_000));
}
