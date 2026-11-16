import { notFound } from "next/navigation";
import { Phase7FixtureClient } from "./fixture-client";

export const dynamic = "force-dynamic";

export default function Phase7FixturePage() {
  if (process.env.NODE_ENV === "production" || process.env.ENABLE_PHASE7_FIXTURE !== "true") {
    notFound();
  }
  return <Phase7FixtureClient />;
}
