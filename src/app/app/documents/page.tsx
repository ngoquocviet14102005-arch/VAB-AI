import { requireUser } from "@/modules/auth/application/session";
import { hasPermission } from "@/modules/roles/domain/permissions";
import { listAuthorizedDocuments } from "@/modules/documents/application/document-repository";
import { getDb } from "@/modules/database/client";
import { departments, roles, users } from "@/modules/database/schema";
import { DocumentsWorkspace } from "@/components/documents/documents-workspace";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const user = await requireUser();
  const canManage = hasPermission(user.roles, "admin:access");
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
        db.select({ id: departments.id, name: departments.name }).from(departments),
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
      databaseAvailable={databaseAvailable}
      directory={directory}
    />
  );
}
