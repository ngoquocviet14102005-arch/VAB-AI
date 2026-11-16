import { delegationService } from "@/modules/authorization/application/delegation-service";
import { DelegationsView } from "@/components/admin/delegations-view";
import { getDb } from "@/modules/database/client";
import { users, orgUnits, positions, functionalRoles } from "@/modules/database/schema";
import { eq } from "drizzle-orm";

export function DelegationsPagePresentation(props: React.ComponentProps<typeof DelegationsView>) {
  return <DelegationsView {...props} />;
}

export default async function AdminDelegationsPage() {
  const db = getDb();

  const [initialDelegations, allUsers, allUnits, allPositions, allRoles] = await Promise.all([
    delegationService.listDelegations(),
    db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName
      })
      .from(users)
      .where(eq(users.active, true)),
    db
      .select({
        id: orgUnits.id,
        code: orgUnits.code,
        name: orgUnits.name,
        type: orgUnits.type
      })
      .from(orgUnits)
      .where(eq(orgUnits.active, true)),
    db
      .select({
        id: positions.id,
        code: positions.code,
        name: positions.name,
        level: positions.level
      })
      .from(positions)
      .where(eq(positions.active, true)),
    db
      .select({
        id: functionalRoles.id,
        code: functionalRoles.code,
        name: functionalRoles.name
      })
      .from(functionalRoles)
      .where(eq(functionalRoles.active, true))
  ]);

  const userOptions = allUsers.map((u) => ({
    id: u.id,
    email: u.email,
    name: `${u.firstName} ${u.lastName}`.trim()
  }));

  return (
    <DelegationsPagePresentation
      initialDelegations={initialDelegations}
      users={userOptions}
      orgUnits={allUnits}
      positions={allPositions}
      functionalRoles={allRoles}
    />
  );
}
