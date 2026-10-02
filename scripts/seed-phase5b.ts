import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { seedAllPhase5B } from "../src/modules/authorization/infrastructure/seed-data";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required to run Phase 5B seed.");
  }

  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  try {
    console.log("Seeding Phase 5B: Official VAB Skeleton + KHDN Pilot...");
    const results = await seedAllPhase5B(db);
    console.log("Phase 5B seed completed successfully:", results);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Phase 5B seed failed:", err);
  process.exit(1);
});
