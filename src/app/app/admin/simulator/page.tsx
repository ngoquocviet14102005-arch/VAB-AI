import { PermissionSimulatorView } from "@/components/admin/permission-simulator-view";
import { getDb } from "@/modules/database/client";
import {
  users,
  documents,
  userOrgAssignments,
  orgUnits,
  positions
} from "@/modules/database/schema";
import { eq } from "drizzle-orm";

export function SimulatorPagePresentation(
  props: React.ComponentProps<typeof PermissionSimulatorView>
) {
  return <PermissionSimulatorView {...props} />;
}

export default async function AdminSimulatorPage() {
  const db = getDb();

  const [userRows, docRows, assignmentRows] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName
      })
      .from(users),
    db
      .select({
        id: documents.id,
        title: documents.title,
        slug: documents.slug,
        classification: documents.classification,
        type: documents.type
      })
      .from(documents),
    db
      .select({
        userId: userOrgAssignments.userId,
        orgUnitName: orgUnits.name,
        positionName: positions.name
      })
      .from(userOrgAssignments)
      .leftJoin(orgUnits, eq(userOrgAssignments.orgUnitId, orgUnits.id))
      .leftJoin(positions, eq(userOrgAssignments.positionId, positions.id))
  ]);

  const assignmentMap = new Map<
    string,
    { orgUnitName: string | null; positionName: string | null }
  >();
  for (const a of assignmentRows) {
    if (!assignmentMap.has(a.userId)) {
      assignmentMap.set(a.userId, {
        orgUnitName: a.orgUnitName,
        positionName: a.positionName
      });
    }
  }

  const userOptions = userRows.map((u) => {
    const a = assignmentMap.get(u.id);
    return {
      id: u.id,
      email: u.email,
      name: `${u.firstName} ${u.lastName}`.trim(),
      orgUnitName: a?.orgUnitName ?? null,
      positionName: a?.positionName ?? null
    };
  });

  const documentOptions = docRows.map((d) => ({
    id: d.id,
    title: d.title,
    slug: d.slug,
    classification: d.classification,
    documentType: d.type
  }));

  return (
    <SimulatorPagePresentation
      userOptions={userOptions}
      documentOptions={documentOptions}
    />
  );
}
