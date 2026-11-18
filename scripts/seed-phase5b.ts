import { hash } from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { roles, userRoles, users } from "../src/modules/database/schema";
import {
  KHDN_DEMO_USERS,
  seedAllPhase5B
} from "../src/modules/authorization/infrastructure/seed-data";

async function main() {
  // Synthetic demo accounts share a well-known password; never seed them into a production runtime.
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEV_SEED !== "true") {
    throw new Error("Refusing to seed synthetic demo accounts when NODE_ENV=production.");
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required to run Phase 5B seed.");
  }

  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  try {
    console.log("Seeding Phase 5B: Official VAB Skeleton + KHDN Pilot...");
    const results = await seedAllPhase5B(db);

    // Hash DemoOnly!2026 using bcryptjs with cost 12 (matching scripts/seed.ts)
    const passwordHash = await hash("DemoOnly!2026", 12);
    const pilotIds = KHDN_DEMO_USERS.map((u) => u.id);

    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(inArray(users.id, pilotIds));

    // Grant baseline EMPLOYEE workspace role to non-sysadmin pilot users so they can access /api/chat
    const [employeeRole] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.code, "EMPLOYEE"))
      .limit(1);

    if (employeeRole) {
      const nonAdminPilotIds = KHDN_DEMO_USERS.filter(
        (u) => !u.functionalRoleCodes.includes("SYSTEM_ADMIN")
      ).map((u) => u.id);

      if (nonAdminPilotIds.length > 0) {
        await db
          .insert(userRoles)
          .values(nonAdminPilotIds.map((userId) => ({ userId, roleId: employeeRole.id })))
          .onConflictDoNothing();
      }
    }

    console.log("Phase 5B seed completed successfully:", {
      ...results,
      pilotPasswordsUpdated: pilotIds.length
    });
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Phase 5B seed failed:", err);
  process.exit(1);
});
