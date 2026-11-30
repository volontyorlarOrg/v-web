export const OPEN_STEP = 6;
export const PAST_STEP = 3;
export const PAST_MORE_STEP = 6;
export const LIST_MAX = 96;
const SEARCH_MAX_LENGTH = 120;

export type ListKind = "volunteering" | "competition";

export type ListQuery = {
  kind: ListKind | null;
  q: string;
  open: number;
  past: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function amount(value: string, base: number): number {
  if (!/^\d{1,3}$/.test(value)) return base;
  const parsed = Number(value);
  return Math.min(LIST_MAX, Math.max(base, parsed));
}

export function readListQuery(params: RawParams): ListQuery {
  const kind = first(params.kind);
  return {
    kind: kind === "volunteering" || kind === "competition" ? kind : null,
    q: Array.from(first(params.q)).slice(0, SEARCH_MAX_LENGTH).join("").trim(),
    open: amount(first(params.open), OPEN_STEP),
    past: amount(first(params.past), PAST_STEP),
  };
}

export function isFilteredQuery(params: RawParams): boolean {
  const query = readListQuery(params);
  return query.kind !== null || query.q !== "" || query.open !== OPEN_STEP || query.past !== PAST_STEP;
}

export function listSearch(query: ListQuery, change: Partial<ListQuery> = {}): string {
  const next = { ...query, ...change };
  const params = new URLSearchParams();
  if (next.kind) params.set("kind", next.kind);
  if (next.q) params.set("q", next.q);
  if (next.open > OPEN_STEP) params.set("open", String(Math.min(next.open, LIST_MAX)));
  if (next.past > PAST_STEP) params.set("past", String(Math.min(next.past, LIST_MAX)));
  const search = params.toString();
  return search ? `?${search}` : "";
}
