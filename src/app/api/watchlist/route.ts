import { NextResponse } from "next/server";
import {
  mergeWatchlistRecords,
  WatchlistRecord,
  WatchlistRequestSchema,
} from "@/lib/watchlist/schema";

type WatchlistServerState = {
  records: Map<string, WatchlistRecord>;
};

const globalForWatchlist = globalThis as typeof globalThis & {
  watchlistServerState?: WatchlistServerState;
};

const state =
  globalForWatchlist.watchlistServerState ??
  (globalForWatchlist.watchlistServerState = { records: new Map() });

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ records: Array.from(state.records.values()) });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = WatchlistRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid watchlist update", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const records = parsed.data.records.map((incoming) => {
    const existing = state.records.get(incoming.actorId);
    const merged = existing
      ? mergeWatchlistRecords(existing, incoming)
      : incoming;
    state.records.set(incoming.actorId, merged);
    return merged;
  });

  return NextResponse.json({ records });
}

export async function DELETE() {
  if (process.env.WATCHLIST_E2E !== "1") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  state.records.clear();
  return NextResponse.json({ records: [] });
}
