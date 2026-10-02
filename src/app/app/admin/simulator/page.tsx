import { PageHeader } from "@/components/page-header";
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
      name: `${u.firstName} ${u.lastName}`,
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mô phỏng truy cập"
        title="Trình Mô phỏng Quyết định Phân quyền (Permission Simulator)"
        description="Kiểm thử và giải trình từng bước quyết định truy cập tài liệu của cán bộ nhân viên theo ma trận 10 bước của AuthorizationEngineV2."
      />
      <PermissionSimulatorView userOptions={userOptions} documentOptions={documentOptions} />
    </div>
  );
}
