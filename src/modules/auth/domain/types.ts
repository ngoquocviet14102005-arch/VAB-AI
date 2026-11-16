import type { RoleCode } from "@/modules/roles/domain/permissions";

export interface AuthenticatedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: RoleCode[];
  departmentIds: string[];
  departmentCodes: string[];
  sessionVersion?: number;
}

export interface AuthProvider {
  verify(email: string, password: string): Promise<AuthenticatedUser | null>;
}
