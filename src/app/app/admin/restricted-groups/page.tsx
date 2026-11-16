import { adminService } from "@/modules/admin/application/admin-service";
import { RestrictedGroupsView } from "@/components/admin/restricted-groups-view";
import { getDb } from "@/modules/database/client";
import { users } from "@/modules/database/schema";
import { eq } from "drizzle-orm";

export function RestrictedGroupsPagePresentation(
  props: React.ComponentProps<typeof RestrictedGroupsView>
) {
  return <RestrictedGroupsView {...props} />;
}

export default async function AdminRestrictedGroupsPage() {
  const db = getDb();

  const [initialGroups, allUserRows] = await Promise.all([
    adminService.getRestrictedGroupsList(),
    db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName
      })
      .from(users)
      .where(eq(users.active, true))
  ]);

  const userOptions = allUserRows.map((u: { id: string; email: string; firstName: string; lastName: string }) => ({
    id: u.id,
    email: u.email,
    name: `${u.firstName} ${u.lastName}`.trim()
  }));

  return (
    <RestrictedGroupsPagePresentation
      initialGroups={initialGroups}
      allUsers={userOptions}
    />
  );
}
