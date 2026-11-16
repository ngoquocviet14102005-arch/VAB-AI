import { adminService } from "@/modules/admin/application/admin-service";
import { DocumentPoliciesView } from "@/components/admin/document-policies-view";
import { getDb } from "@/modules/database/client";
import { orgUnits, positions, functionalRoles, restrictedGroups, users } from "@/modules/database/schema";
import { eq } from "drizzle-orm";

export function PoliciesPagePresentation(props: React.ComponentProps<typeof DocumentPoliciesView>) {
  return <DocumentPoliciesView {...props} />;
}

export default async function AdminPoliciesPage() {
  const db = getDb();

  const [initialPolicies, allUnits, allPositions, allRoles, allGroups, allUserRows] =
    await Promise.all([
      adminService.getDocumentPoliciesList(),
      db
        .select({ id: orgUnits.id, code: orgUnits.code, name: orgUnits.name })
        .from(orgUnits)
        .where(eq(orgUnits.active, true)),
      db
        .select({ id: positions.id, code: positions.code, name: positions.name })
        .from(positions)
        .where(eq(positions.active, true)),
      db
        .select({ id: functionalRoles.id, code: functionalRoles.code, name: functionalRoles.name })
        .from(functionalRoles)
        .where(eq(functionalRoles.active, true)),
      db
        .select({ id: restrictedGroups.id, code: restrictedGroups.code, name: restrictedGroups.name })
        .from(restrictedGroups)
        .where(eq(restrictedGroups.active, true)),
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
    <PoliciesPagePresentation
      initialPolicies={initialPolicies}
      allOrgUnits={allUnits}
      allPositions={allPositions}
      allFunctionalRoles={allRoles}
      allRestrictedGroups={allGroups}
      allUsers={userOptions}
    />
  );
}
