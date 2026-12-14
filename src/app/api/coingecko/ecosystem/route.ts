import { NextResponse } from "next/server";
import { getSolanaEcosystemAnalytics } from "@/lib/coingecko-media";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";

  const payload = await getSolanaEcosystemAnalytics({ forceRefresh });

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
