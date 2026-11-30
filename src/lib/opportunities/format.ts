import type { Locale } from "@/i18n/routing";

export const TASHKENT_TIME_ZONE = "Asia/Tashkent";

type ScheduleDay = { date: string; startTime: string; endTime: string };

function dayFormat(locale: Locale) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: TASHKENT_TIME_ZONE });
}

function timeFormat(locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: TASHKENT_TIME_ZONE,
  });
}

export function dateRangeLabel(startsAt: string, endsAt: string | null, locale: Locale): string {
  const day = dayFormat(locale);
  const start = new Date(startsAt);
  const end = endsAt ? new Date(endsAt) : null;
  if (!end || end <= start || day.format(start) === day.format(end)) {
    return `${day.format(start)}, ${timeFormat(locale).format(start)}`;
  }
  return day.formatRange(start, end);
}

export function dayAndTimeLabel(instant: string, locale: Locale): string {
  const moment = new Date(instant);
  return `${dayFormat(locale).format(moment)}, ${timeFormat(locale).format(moment)}`;
}

export type DailyTime =
  | { kind: "same"; time: string; days: number }
  | { kind: "varies"; days: number }
  | null;

export function dailyTime(schedule: readonly ScheduleDay[]): DailyTime {
  const first = schedule[0];
  if (!first) return null;
  const same = schedule.every((day) => day.startTime === first.startTime && day.endTime === first.endTime);
  return same
    ? { kind: "same", time: `${first.startTime}–${first.endTime}`, days: schedule.length }
    : { kind: "varies", days: schedule.length };
}

export function placeParts(parts: ReadonlyArray<string | null | undefined>): string {
  const kept: string[] = [];
  for (const part of parts) {
    const value = part?.trim();
    if (!value) continue;
    if (kept.some((existing) => existing.localeCompare(value, undefined, { sensitivity: "base" }) === 0)) continue;
    kept.push(value);
  }
  return kept.join(", ");
}

export function mapSearchUrl(place: string): string | null {
  const query = place.trim();
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .map((word) => Array.from(word.replace(/[^\p{L}\p{N}]/gu, ""))[0] ?? "")
    .filter(Boolean);
  return (letters.slice(0, 2).join("") || "•").toLocaleUpperCase();
}

export function plainExcerpt(value: string, max = 160): string {
  const flat = value.replace(/\s+/g, " ").trim();
  const characters = Array.from(flat);
  if (characters.length <= max) return flat;
  const cut = characters.slice(0, max - 1).join("");
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
