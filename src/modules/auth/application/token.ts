import { jwtVerify, SignJWT } from "jose";
import type { AuthenticatedUser } from "../domain/types";
import type { RoleCode } from "@/modules/roles/domain/permissions";

const issuer = "vab-intelligence";
const audience = "vab-internal-workspace";

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32)
    throw new Error("AUTH_SECRET must contain at least 32 characters");
  return new TextEncoder().encode(value);
}

export async function createSessionToken(user: AuthenticatedUser): Promise<string> {
  const hours = Number(process.env.AUTH_SESSION_HOURS ?? 8);
  return new SignJWT({
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    roles: user.roles,
    departmentIds: user.departmentIds,
    departmentCodes: user.departmentCodes,
    sessionVersion: user.sessionVersion ?? 1
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(`${hours}h`)
    .sign(secret());
}

export async function readSessionToken(token?: string): Promise<AuthenticatedUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      issuer,
      audience,
      algorithms: ["HS256"]
    });
    if (!payload.sub || !payload.email || !Array.isArray(payload.roles)) return null;
    return {
      id: payload.sub,
      email: String(payload.email),
      firstName: String(payload.firstName ?? ""),
      lastName: String(payload.lastName ?? ""),
      roles: payload.roles as RoleCode[],
      departmentIds: Array.isArray(payload.departmentIds) ? payload.departmentIds.map(String) : [],
      departmentCodes: Array.isArray(payload.departmentCodes)
        ? payload.departmentCodes.map(String)
        : [],
      sessionVersion: typeof payload.sessionVersion === "number" ? payload.sessionVersion : 1
    };
  } catch {
    return null;
  }
}
