import React from "react";
import { getSolanaEcosystemAnalytics } from "@/lib/coingecko-media";
import { SolBriefWorkspace } from "@/components/SolBriefWorkspace";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await getSolanaEcosystemAnalytics();
  return <SolBriefWorkspace initialData={initialData} />;
}
