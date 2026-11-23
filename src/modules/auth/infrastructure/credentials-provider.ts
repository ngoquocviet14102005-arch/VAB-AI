import "server-only";
import { compare } from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import { users } from "@/modules/database/schema";
import type { AuthProvider, AuthenticatedUser } from "../domain/types";
import { loadUserGrants } from "../application/user-grants";

// bcrypt (cost 12) of a throwaway string; compared against when no account matches, to equalize timing.
const TIMING_DUMMY_HASH = "$2b$12$CYUfqAVn/I8v6FIZMbWVGOc1ZB7usSHSed1BDdFhz4iMTfGgm8G6y";

const demoUsers: Record<string, AuthenticatedUser> = {
  "employee@demo.local": {
    id: "00000000-0000-4000-8000-000000000001",
    email: "employee@demo.local",
    firstName: "An",
    lastName: "Nguyễn",
    roles: ["EMPLOYEE"],
    departmentIds: ["10000000-0000-4000-8000-000000000001"],
    departmentCodes: ["OPERATIONS"]
  },
  "manager@demo.local": {
    id: "00000000-0000-4000-8000-000000000002",
    email: "manager@demo.local",
    firstName: "Minh",
    lastName: "Trần",
    roles: ["MANAGER"],
    departmentIds: ["10000000-0000-4000-8000-000000000001"],
    departmentCodes: ["OPERATIONS"]
  },
  "admin@demo.local": {
    id: "00000000-0000-4000-8000-000000000003",
    email: "admin@demo.local",
    firstName: "Linh",
    lastName: "Phạm",
    roles: ["ADMIN"],
    departmentIds: ["10000000-0000-4000-8000-000000000006"],
    departmentCodes: ["IT"]
  },
  "credit.employee@demo.local": {
    id: "00000000-0000-4000-8000-000000000004",
    email: "credit.employee@demo.local",
    firstName: "Hà",
    lastName: "Lê",
    roles: ["EMPLOYEE"],
    departmentIds: ["10000000-0000-4000-8000-000000000002"],
    departmentCodes: ["CREDIT"]
  },
  "sysadmin@demo.local": {
    id: "60000000-0000-4000-9000-000000000006",
    email: "sysadmin@demo.local",
    firstName: "Admin",
    lastName: "Hệ Thống",
    roles: ["SYSTEM_ADMIN"],
    departmentIds: [],
    departmentCodes: []
  }
};

export const credentialsProvider: AuthProvider = {
  async verify(rawEmail, password) {
    const email = rawEmail.trim().toLowerCase();
    if (process.env.ENABLE_DEMO_AUTH === "true" && process.env.NODE_ENV !== "production") {
      if (password !== "DemoOnly!2026") {
        return null;
      }
      const demoUser = demoUsers[email];
      if (!demoUser) {
        return null;
      }
      if (process.env.DATABASE_URL) {
        try {
          const db = getDb();
          const [dbRecord] = await db
            .select({
              sessionVersion: users.sessionVersion,
              active: users.active
            })
            .from(users)
            .where(eq(users.id, demoUser.id))
            .limit(1);
          if (dbRecord) {
            if (!dbRecord.active) {
              return null;
            }
            return {
              ...demoUser,
              sessionVersion: dbRecord.sessionVersion ?? 1
            };
          }
        } catch {
          // Fall back to demoUser if DB is unreachable in offline mode
        }
      }
      return demoUser;
    }

    const db = getDb();
    const [record] = await db
      .select()
      .from(users)
      .where(and(eq(users.email, email), eq(users.active, true)))
      .limit(1);
    if (!record?.passwordHash) {
      // Spend the same bcrypt time as a real check so response timing does not reveal which emails exist.
      await compare(password, TIMING_DUMMY_HASH);
      return null;
    }
    if (!(await compare(password, record.passwordHash))) return null;

    const grants = await loadUserGrants(db, record.id);

    return {
      id: record.id,
      email: record.email,
      firstName: record.firstName,
      lastName: record.lastName,
      ...grants,
      sessionVersion: record.sessionVersion ?? 1
    };
  }
};
