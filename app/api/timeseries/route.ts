import { NextRequest, NextResponse } from "next/server";

const PRICES_HISTORY_URL = "https://data-api.polymarket.com/v2/prices-history";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams.toString();
  const res = await fetch(`${PRICES_HISTORY_URL}?${searchParams}`);

  if (!res.ok) {
    return NextResponse.json(
      { error: `Polymarket price history error: ${res.status}` },
      { status: res.status }
    );
  }

  const data = await res.json();
  return NextResponse.json(data);
}
