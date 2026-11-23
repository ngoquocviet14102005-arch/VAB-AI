// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken, readSessionToken } from "./token";
import { validateSessionUser, revokeUserSessions } from "./session";

const state = vi.hoisted(() => ({
  select: vi.fn(),
  update: vi.fn()
}));
vi.mock("@/modules/database/client", () => ({ getDb: () => state }));

function chain<T>(rows: T[]) {
  const result: Record<string, unknown> & { then: typeof Promise.prototype.then } = {
    then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject)
  };
  for (const method of ["from", "where", "leftJoin", "innerJoin", "limit", "orderBy", "set"]) {
    result[method] = () => result;
  }
  return result;
}

describe("authentication sessions", () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret-that-is-longer-than-thirty-two-chars";
    vi.unstubAllEnvs();
    state.select.mockReset();
    state.update.mockReset();
  });

  const user = {
    id: "user-1",
    email: "employee@demo.local",
    firstName: "An",
    lastName: "Nguyễn",
    roles: ["EMPLOYEE" as const],
    departmentIds: ["ops"],
    departmentCodes: ["OPERATIONS"],
    sessionVersion: 1
  };

  it("round-trips a signed session", async () => {
    expect(await readSessionToken(await createSessionToken(user))).toMatchObject(user);
  });

  it("rejects a modified token", async () => {
    expect(await readSessionToken("not-a-valid-token")).toBeNull();
  });

  it("invalidates session when user is deactivated in database", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
    state.select.mockReturnValueOnce(chain([{ id: user.id, active: false, sessionVersion: 1 }]));
    const result = await validateSessionUser(user);
    expect(result).toBeNull();
  });

  it("invalidates session when sessionVersion has been bumped (revoked)", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
    state.select.mockReturnValueOnce(chain([{ id: user.id, active: true, sessionVersion: 2 }]));
    const result = await validateSessionUser({ ...user, sessionVersion: 1 });
    expect(result).toBeNull();
  });

  it("grants MANAGER to department heads and AUDITOR from the auditor functional role", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
    state.select
      .mockReturnValueOnce(chain([{ id: user.id, active: true, sessionVersion: 1 }]))
      .mockReturnValueOnce(chain([{ code: "EMPLOYEE" }]))
      .mockReturnValueOnce(chain([{ code: "AUDITOR" }, { code: "CREDIT_APPROVER" }]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([{ code: "DEPARTMENT_HEAD" }]));
    const result = await validateSessionUser(user);
    expect(result?.roles).toEqual(["EMPLOYEE", "AUDITOR", "MANAGER"]);
  });

  it("does not grant MANAGER for non-managerial positions", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
    state.select
      .mockReturnValueOnce(chain([{ id: user.id, active: true, sessionVersion: 1 }]))
      .mockReturnValueOnce(chain([{ code: "EMPLOYEE" }]))
      .mockReturnValueOnce(chain([{ code: "RELATIONSHIP_MANAGER" }]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([{ code: "SPECIALIST" }]));
    const result = await validateSessionUser(user);
    expect(result?.roles).toEqual(["EMPLOYEE"]);
  });

  it("refreshes roles immediately when user is demoted in database", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
    state.select
      .mockReturnValueOnce(chain([{ id: user.id, active: true, sessionVersion: 1 }]))
      .mockReturnValueOnce(chain([{ code: "EMPLOYEE" }]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([{ id: "ops", code: "OPERATIONS" }]))
      .mockReturnValueOnce(chain([])); // no managerial position
    const adminUser = { ...user, roles: ["ADMIN" as const] };
    const result = await validateSessionUser(adminUser);
    expect(result).not.toBeNull();
    expect(result?.roles).toEqual(["EMPLOYEE"]);
    expect(result?.departmentIds).toEqual(["ops"]);
    expect(result?.departmentCodes).toEqual(["OPERATIONS"]);
  });

  it("bridges functional role SYSTEM_ADMIN from userFunctionalRoleAssignments without mixing V2 org unit UUIDs into departmentIds", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
    state.select
      .mockReturnValueOnce(chain([{ id: "user-sysadmin", active: true, sessionVersion: 1 }]))
      .mockReturnValueOnce(chain([]))
      .mockReturnValueOnce(chain([{ code: "SYSTEM_ADMIN" }]))
      .mockReturnValueOnce(chain([])) // userDepartments is empty for sysadmin
      .mockReturnValueOnce(chain([])); // no position
    const sysadminUser = {
      ...user,
      id: "user-sysadmin",
      roles: ["SYSTEM_ADMIN" as const],
      departmentIds: [],
      departmentCodes: []
    };
    const result = await validateSessionUser(sysadminUser);
    expect(result).not.toBeNull();
    expect(result?.roles).toEqual(["SYSTEM_ADMIN"]);
    expect(result?.departmentIds).toEqual([]);
    expect(result?.departmentCodes).toEqual([]);
  });

  it("user with only V2 org assignment does not generate fake V1 department IDs", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
    state.select
      .mockReturnValueOnce(chain([{ id: "user-v2-only", active: true, sessionVersion: 1 }]))
      .mockReturnValueOnce(chain([])) // userRoles
      .mockReturnValueOnce(chain([{ code: "RELATIONSHIP_MANAGER" }])) // userFunctionalRoleAssignments
      .mockReturnValueOnce(chain([])) // userDepartments empty
      .mockReturnValueOnce(chain([{ code: "SPECIALIST" }])); // V2 position, not managerial
    const v2User = {
      ...user,
      id: "user-v2-only",
      roles: ["EMPLOYEE" as const],
      departmentIds: [],
      departmentCodes: []
    };
    const result = await validateSessionUser(v2User);
    expect(result).not.toBeNull();
    expect(result?.departmentIds).toEqual([]);
    expect(result?.departmentCodes).toEqual([]);
  });

  it("rejects token in production when DATABASE_URL is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_DEMO_AUTH", "false");
    vi.stubEnv("DATABASE_URL", "");
    const result = await validateSessionUser(user);
    expect(result).toBeNull();
  });

  it("throws in production when DATABASE_URL is missing on revokeUserSessions", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DATABASE_URL", "");
    await expect(revokeUserSessions("user-1")).rejects.toThrow("DATABASE_URL is required");
  });

  it("rethrows when revokeUserSessions DB update fails", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://fake:fake@localhost:5432/fake");
    state.update.mockImplementationOnce(() => {
      throw new Error("DB connection lost");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(revokeUserSessions("user-1")).rejects.toThrow("DB connection lost");
  });
});
