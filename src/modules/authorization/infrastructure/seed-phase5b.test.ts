// @vitest-environment node
import { compare } from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { afterAll, describe, expect, it } from "vitest";
import {
  functionalRoles,
  orgUnits,
  positions,
  restrictedGroups,
  roles,
  userFunctionalRoleAssignments,
  userOrgAssignments,
  userRoles,
  users
} from "@/modules/database/schema";
import { KHDN_DEMO_USERS } from "./seed-data";

// This test checks the state left by scripts/seed-phase5b.ts; it does not seed by itself.
const SEED_HINT =
  "Pilot users are not fully seeded in this database (passwords / roles missing). Run: npm run db:seed:phase5b";

const databaseUrl = process.env.DATABASE_URL;
const databaseDescribe = databaseUrl ? describe : describe.skip;

databaseDescribe("Phase 5B Seed & Pilot Password Verification (DB Integration)", () => {
  const client = databaseUrl ? postgres(databaseUrl, { max: 1 }) : null;
  const db = client ? drizzle(client) : null;

  afterAll(async () => {
    if (client) {
      await client.end();
    }
  });

  it("seeds all 8 KHDN pilot users with valid bcrypt hashes for DemoOnly!2026", async () => {
    if (!db) throw new Error("DB not initialized");

    const pilotIds = KHDN_DEMO_USERS.map((u) => u.id);
    const dbUsers = await db
      .select({
        id: users.id,
        email: users.email,
        passwordHash: users.passwordHash,
        active: users.active
      })
      .from(users)
      .where(inArray(users.id, pilotIds));

    expect(dbUsers).toHaveLength(8);

    for (const expected of KHDN_DEMO_USERS) {
      const found = dbUsers.find((u) => u.id === expected.id);
      expect(found).toBeDefined();
      expect(found?.email).toBe(expected.email);
      expect(found?.active).toBe(true);
      expect(found?.passwordHash, SEED_HINT).toBeTruthy();

      const validPassword = await compare("DemoOnly!2026", found!.passwordHash!);
      expect(validPassword).toBe(true);
    }
  });

  it("assigns baseline EMPLOYEE role in user_roles for non-sysadmin pilot users", async () => {
    if (!db) throw new Error("DB not initialized");

    const [employeeRole] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.code, "EMPLOYEE"))
      .limit(1);
    expect(employeeRole).toBeDefined();

    const nonAdminPilotIds = KHDN_DEMO_USERS.filter(
      (u) => !u.functionalRoleCodes.includes("SYSTEM_ADMIN")
    ).map((u) => u.id);

    const assigned = await db
      .select({ userId: userRoles.userId, roleId: userRoles.roleId })
      .from(userRoles)
      .where(inArray(userRoles.userId, nonAdminPilotIds));

    expect(assigned, SEED_HINT).toHaveLength(nonAdminPilotIds.length);
    for (const row of assigned) {
      expect(row.roleId).toBe(employeeRole!.id);
    }
  });

  it("preserves idempotent Phase 5B enterprise authorization catalogs and V2 assignments", async () => {
    if (!db) throw new Error("DB not initialized");

    const [orgRows, posRows, roleRows, groupRows, orgAssignRows, funcAssignRows] =
      await Promise.all([
        db.select({ id: orgUnits.id }).from(orgUnits),
        db.select({ id: positions.id }).from(positions),
        db.select({ id: functionalRoles.id }).from(functionalRoles),
        db.select({ id: restrictedGroups.id }).from(restrictedGroups),
        db
          .select({ id: userOrgAssignments.id })
          .from(userOrgAssignments)
          .where(
            inArray(
              userOrgAssignments.userId,
              KHDN_DEMO_USERS.map((u) => u.id)
            )
          ),
        db
          .select({ id: userFunctionalRoleAssignments.id })
          .from(userFunctionalRoleAssignments)
          .where(
            inArray(
              userFunctionalRoleAssignments.userId,
              KHDN_DEMO_USERS.map((u) => u.id)
            )
          )
      ]);

    expect(orgRows).toHaveLength(32);
    expect(posRows).toHaveLength(13);
    expect(roleRows).toHaveLength(9);
    expect(groupRows).toHaveLength(4);
    expect(orgAssignRows).toHaveLength(8);
    expect(funcAssignRows).toHaveLength(7); // 7 pilot users have 1 functional role each; employee.khdn has 0
  });
});
