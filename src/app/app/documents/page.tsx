import { requireArea } from "@/modules/auth/application/session";
import { hasPermission } from "@/modules/roles/domain/permissions";
import { listAuthorizedDocuments } from "@/modules/documents/application/document-repository";
import { getDb } from "@/modules/database/client";
import { departments, roles, users } from "@/modules/database/schema";
import { inArray } from "drizzle-orm";
import { DocumentsWorkspace } from "@/components/documents/documents-workspace";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const user = await requireArea("documents:read");
  const isAdmin = user.roles.includes("ADMIN");
  // Mirrors canManageDocumentsOf: ADMIN manages everything, other documents:manage holders only their departments.
  const canManage =
    hasPermission(user.roles, "documents:manage") && (isAdmin || user.departmentIds.length > 0);
  let initial: Awaited<ReturnType<typeof listAuthorizedDocuments>> = { items: [], total: 0 };
  let directory: {
    departments: Array<{ id: string; name: string }>;
    roles: Array<{ id: string; name: string }>;
    users: Array<{ id: string; name: string }>;
  } = { departments: [], roles: [], users: [] };
  let databaseAvailable = true;
  try {
    initial = await listAuthorizedDocuments(user, { page: 1, pageSize: 50 });
    if (canManage) {
      const db = getDb();
      const [departmentRows, roleRows, userRows] = await Promise.all([
        isAdmin
          ? db.select({ id: departments.id, name: departments.name }).from(departments)
          : db
              .select({ id: departments.id, name: departments.name })
              .from(departments)
              .where(inArray(departments.id, user.departmentIds)),
        db.select({ id: roles.id, name: roles.name }).from(roles),
        db
          .select({ id: users.id, firstName: users.firstName, lastName: users.lastName })
          .from(users)
      ]);
      directory = {
        departments: departmentRows,
        roles: roleRows,
        users: userRows.map((item) => ({
          id: item.id,
          name: `${item.firstName} ${item.lastName}`.trim()
        }))
      };
    }
  } catch (error) {
    databaseAvailable = false;
    console.error(
      "Documents page data unavailable",
      error instanceof Error ? error.message : "unknown"
    );
  }

  return (
    <DocumentsWorkspace
      initial={initial}
      canManage={canManage}
      manageableDepartmentIds={isAdmin ? "ALL" : user.departmentIds}
      databaseAvailable={databaseAvailable}
      directory={directory}
    />
  );
}
