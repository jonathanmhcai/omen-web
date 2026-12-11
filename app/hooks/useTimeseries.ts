"use client";

export type TimeseriesInterval = "1m" | "1h" | "6h" | "1d" | "1w" | "max";

export interface TimeseriesPoint {
  t: number;
  p: number;
}

export interface TimeseriesResponse {
  history: TimeseriesPoint[];
}

export interface UseTimeseriesOptions {
  startTs?: number;
  endTs?: number;
  interval?: TimeseriesInterval;
  /** Bucket size in minutes. */
  fidelity?: number;
}

// An `interval` URL is served up to 10 minutes stale; a `start` on the minute is a new URL each minute.
const START_WINDOW_SECONDS: Partial<Record<TimeseriesInterval, number>> = {
  "1h": 60 * 60,
  "6h": 6 * 60 * 60,
};

interface PricesHistoryPage {
  data: { timestamp: number; price: number }[] | null;
  pagination: { has_more: boolean; next_cursor: string | null };
}

export async function fetchTimeseries(
  tokenId: string,
  options: UseTimeseriesOptions = {}
): Promise<TimeseriesResponse> {
  const params = new URLSearchParams({ token_id: tokenId });

  const windowSeconds =
    options.interval && START_WINDOW_SECONDS[options.interval];
  if (windowSeconds) {
    const minute = Math.floor(Date.now() / 60_000) * 60;
    params.set("start", (minute - windowSeconds).toString());
  } else if (options.interval) {
    params.set("interval", options.interval);
  } else {
    if (options.startTs !== undefined) {
      params.set("start", options.startTs.toString());
    }
    if (options.endTs !== undefined) {
      params.set("end", options.endTs.toString());
    }
  }

  if (options.fidelity !== undefined) {
    params.set("bucket_seconds", (options.fidelity * 60).toString());
  }

  const history: TimeseriesPoint[] = [];
  let cursor: string | null = null;
  do {
    if (cursor) params.set("cursor", cursor);
    const res = await fetch(`/api/timeseries?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`Failed to fetch price history for token ${tokenId}: ${res.status}`);
    }

    const page: PricesHistoryPage = await res.json();
    for (const { timestamp, price } of page.data ?? []) {
      history.push({ t: timestamp, p: price });
    }
    cursor = page.pagination.has_more ? page.pagination.next_cursor : null;
  } while (cursor);

  return { history };
}

export function timeseriesQueryOptions(
  tokenId: string,
  options: UseTimeseriesOptions = {}
) {
  return {
    queryKey: ["timeseries", tokenId, options] as const,
    queryFn: () => fetchTimeseries(tokenId, options),
    staleTime: (options.fidelity ?? 60) * 1000,
  };
}
