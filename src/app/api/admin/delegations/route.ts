import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { delegationService } from "@/modules/authorization/application/delegation-service";
import type { DelegationStatus, DelegationScope } from "@/modules/authorization/domain/types";
import { getDb } from "@/modules/database/client";
import { users, orgUnits, positions, functionalRoles } from "@/modules/database/schema";
import { eq } from "drizzle-orm";

export async function GET(request: Request) {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status") as DelegationStatus | "ALL" | null;
    const userId = url.searchParams.get("userId") ?? undefined;
    const fromUserId = url.searchParams.get("fromUserId") ?? undefined;
    const toUserId = url.searchParams.get("toUserId") ?? undefined;

    const delegations = await delegationService.listDelegations({
      status: status ?? undefined,
      userId,
      fromUserId,
      toUserId
    });

    // Provide options for the delegation creation modal
    const db = getDb();
    const [allUsers, allUnits, allPositions, allRoles] = await Promise.all([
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

    return NextResponse.json({
      delegations,
      options: {
        users: allUsers.map((u) => ({
          id: u.id,
          email: u.email,
          name: `${u.firstName} ${u.lastName}`.trim()
        })),
        orgUnits: allUnits,
        positions: allPositions,
        functionalRoles: allRoles
      }
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authorization = await authorizeApi("admin:access");
  if ("response" in authorization) return authorization.response;

  try {
    const body = await request.json().catch(() => null);
    if (!body || !body.action) {
      return NextResponse.json({ error: "Missing required action." }, { status: 400 });
    }

    switch (body.action) {
      case "CREATE": {
        const { fromUserId, toUserId, permissionScope, validFrom, validUntil, reason } = body;
        if (!fromUserId || !toUserId || !validFrom || !validUntil || !reason) {
          return NextResponse.json(
            { error: "Vui lòng nhập đầy đủ các thông tin bắt buộc." },
            { status: 400 }
          );
        }

        const created = await delegationService.createDelegation(authorization.user.id, {
          fromUserId,
          toUserId,
          permissionScope: permissionScope as DelegationScope,
          validFrom,
          validUntil,
          reason
        });

        return NextResponse.json({ success: true, delegation: created });
      }

      case "APPROVE": {
        const { delegationId } = body;
        if (!delegationId) {
          return NextResponse.json({ error: "delegationId is required" }, { status: 400 });
        }
        const approved = await delegationService.approveDelegation(
          authorization.user.id,
          delegationId
        );
        return NextResponse.json({ success: true, delegation: approved });
      }

      case "REJECT": {
        const { delegationId, reason } = body;
        if (!delegationId) {
          return NextResponse.json({ error: "delegationId is required" }, { status: 400 });
        }
        const rejected = await delegationService.rejectDelegation(
          authorization.user.id,
          delegationId,
          reason
        );
        return NextResponse.json({ success: true, delegation: rejected });
      }

      case "REVOKE": {
        const { delegationId, reason } = body;
        if (!delegationId) {
          return NextResponse.json({ error: "delegationId is required" }, { status: 400 });
        }
        const revoked = await delegationService.revokeDelegation(
          authorization.user.id,
          delegationId,
          reason
        );
        return NextResponse.json({ success: true, delegation: revoked });
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${body.action}` }, { status: 400 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
