import "server-only";

import { and, desc, eq, lte } from "drizzle-orm";
import { getDb } from "@/modules/database/client";
import { temporaryDelegations, users } from "@/modules/database/schema";
import type {
  ActiveDelegationSummary,
  DelegationScope,
  DelegationStatus,
  TemporaryDelegationRecord
} from "../domain/types";
import { hasSufficientClearance, isAccessScopeWithin, parseDelegationScope } from "../domain/types";
import { auditService } from "@/modules/audit/application/audit-service";
import { loadUserAccessPrincipalV2 } from "./policy-loader";

export interface CreateDelegationInput {
  fromUserId: string;
  toUserId: string;
  permissionScope: DelegationScope;
  validFrom: string | Date;
  validUntil: string | Date;
  reason: string;
  approvedById?: string | null;
}

export interface DelegationListFilter {
  status?: DelegationStatus | "ALL";
  userId?: string;
  fromUserId?: string;
  toUserId?: string;
}

export interface DelegationListItem {
  id: string;
  fromUserId: string;
  fromUserEmail: string;
  fromUserName: string;
  toUserId: string;
  toUserEmail: string;
  toUserName: string;
  permissionScope: DelegationScope;
  validFrom: Date;
  validUntil: Date;
  reason: string;
  approvedById: string | null;
  approvedByName: string | null;
  status: DelegationStatus;
  computedStatus: "ACTIVE" | "PENDING_APPROVAL" | "EXPIRED" | "REVOKED";
  revokedAt: Date | null;
  revokedById: string | null;
  auditMetadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

async function synchronizeExpiredDelegations(): Promise<void> {
  const db = getDb();
  const now = new Date();
  const expired = await db
    .select({ id: temporaryDelegations.id, auditMetadata: temporaryDelegations.auditMetadata })
    .from(temporaryDelegations)
    .where(
      and(eq(temporaryDelegations.status, "ACTIVE"), lte(temporaryDelegations.validUntil, now))
    );

  for (const delegation of expired) {
    const [updated] = await db
      .update(temporaryDelegations)
      .set({
        status: "EXPIRED",
        updatedAt: now,
        auditMetadata: {
          ...((delegation.auditMetadata as Record<string, unknown>) ?? {}),
          expiredDetectedAt: now.toISOString()
        }
      })
      .where(
        and(eq(temporaryDelegations.id, delegation.id), eq(temporaryDelegations.status, "ACTIVE"))
      )
      .returning({ id: temporaryDelegations.id });
    if (!updated) continue;
    await auditService.record({
      action: "ADMIN_ACCESS",
      resourceType: "temporary_delegation",
      resourceId: delegation.id,
      outcome: "SUCCESS",
      metadata: { action: "DELEGATION_EXPIRED", delegationId: delegation.id }
    });
  }
}

export const delegationService = {
  /**
   * Create a new temporary delegation.
   *
   * Invariants enforced:
   * 1. fromUserId !== toUserId
   * 2. validUntil > validFrom and validUntil > now (mandatory expiry, no indefinite delegations)
   * 3. Delegator cannot exceed their own current effective authority
   * 4. Restricted groups are strictly NON-DELEGATABLE
   * 5. RESTRICTED clearance requires approval (approvedById set, or created in PENDING state)
   * 6. Permanent assignments are NEVER mutated
   * 7. Audit event recorded
   */
  async createDelegation(
    actorId: string,
    input: CreateDelegationInput
  ): Promise<TemporaryDelegationRecord> {
    const db = getDb();
    const now = new Date();

    if (input.fromUserId === input.toUserId) {
      throw new Error(
        "CANNOT_DELEGATE_TO_SELF: Người ủy quyền và người được ủy quyền không thể trùng nhau."
      );
    }

    const validFrom = new Date(input.validFrom);
    const validUntil = new Date(input.validUntil);

    if (isNaN(validFrom.getTime()) || isNaN(validUntil.getTime())) {
      throw new Error("INVALID_DATE: Thời gian hiệu lực không hợp lệ.");
    }

    if (validUntil <= validFrom) {
      throw new Error("INVALID_WINDOW: Thời điểm kết thúc phải sau thời điểm bắt đầu.");
    }

    if (validUntil <= now) {
      throw new Error("WINDOW_ALREADY_EXPIRED: Thời điểm kết thúc phải trong tương lai.");
    }

    if (!input.reason || input.reason.trim().length < 3) {
      throw new Error("REASON_REQUIRED: Vui lòng nhập lý do ủy quyền hợp lệ (tối thiểu 3 ký tự).");
    }

    // 1. Verify both users exist and are active
    const [fromUser] = await db
      .select({ id: users.id, email: users.email, active: users.active })
      .from(users)
      .where(eq(users.id, input.fromUserId))
      .limit(1);

    if (!fromUser || !fromUser.active) {
      throw new Error(
        "DELEGATOR_NOT_FOUND_OR_INACTIVE: Người ủy quyền không tồn tại hoặc đã bị vô hiệu hóa."
      );
    }

    const [toUser] = await db
      .select({ id: users.id, email: users.email, active: users.active })
      .from(users)
      .where(eq(users.id, input.toUserId))
      .limit(1);

    if (!toUser || !toUser.active) {
      throw new Error(
        "DELEGATEE_NOT_FOUND_OR_INACTIVE: Người được ủy quyền không tồn tại hoặc đã bị vô hiệu hóa."
      );
    }

    // 2. Validate delegator's current effective authority (Delegator cannot exceed own authority)
    const delegatorPrincipal = await loadUserAccessPrincipalV2(input.fromUserId, {
      skipDelegations: true
    });

    if (!delegatorPrincipal) {
      throw new Error(
        "DELEGATOR_HAS_NO_AUTHORITY: Người ủy quyền không có quyền hạn nào trong hệ thống."
      );
    }

    // Invariant: Restricted groups cannot be delegated
    if ((input.permissionScope as unknown as Record<string, unknown>).restrictedGroupCodes) {
      throw new Error(
        "RESTRICTED_GROUPS_NOT_DELEGATABLE: Nhóm giới hạn (Restricted Groups) không thể ủy quyền."
      );
    }
    const scope = parseDelegationScope(input.permissionScope);
    if (!scope) {
      throw new Error("INVALID_DELEGATION_SCOPE: Phạm vi ủy quyền không hợp lệ.");
    }
    if ((scope.positionCode || scope.accessScope || scope.maximumClearance) && !scope.orgUnitId) {
      throw new Error(
        "ORG_UNIT_REQUIRED_FOR_SCOPED_AUTHORITY: Chức vụ, độ mật và phạm vi truy cập phải gắn với đơn vị tổ chức."
      );
    }

    // Check Org Unit authority
    let delegatorOrgAssignment;
    if (scope.orgUnitId) {
      delegatorOrgAssignment = delegatorPrincipal.orgAssignments.find(
        (a) => a.orgUnitId === scope.orgUnitId || a.accessScope === "BANK_WIDE"
      );
      if (!delegatorOrgAssignment) {
        throw new Error(
          "DELEGATOR_LACKS_ORG_AUTHORITY: Người ủy quyền không thuộc đơn vị được ủy quyền."
        );
      }
    }

    // Check Position authority
    if (scope.positionCode) {
      if (!delegatorOrgAssignment || delegatorOrgAssignment.positionCode !== scope.positionCode) {
        throw new Error(
          "DELEGATOR_LACKS_POSITION_AUTHORITY: Người ủy quyền không nắm giữ chức vụ được ủy quyền."
        );
      }
    }

    if (
      scope.accessScope &&
      (!delegatorOrgAssignment ||
        !isAccessScopeWithin(scope.accessScope, delegatorOrgAssignment.accessScope))
    ) {
      throw new Error(
        "DELEGATOR_LACKS_ACCESS_SCOPE: Phạm vi được ủy quyền vượt quá phạm vi của người ủy quyền."
      );
    }

    // Check Functional Roles authority
    if (scope.functionalRoleCodes && scope.functionalRoleCodes.length > 0) {
      for (const roleCode of scope.functionalRoleCodes) {
        if (!delegatorPrincipal.functionalRoleCodes.includes(roleCode)) {
          throw new Error(
            `DELEGATOR_LACKS_ROLE_AUTHORITY: Người ủy quyền không có vai trò nghiệp vụ '${roleCode}'.`
          );
        }
      }
    }

    // Check Clearance authority
    if (scope.maximumClearance) {
      if (!hasSufficientClearance(delegatorPrincipal.effectiveClearance, scope.maximumClearance)) {
        throw new Error(
          `DELEGATOR_LACKS_CLEARANCE: Cấp độ bảo mật yêu cầu (${scope.maximumClearance}) vượt quá cấp độ của người ủy quyền (${delegatorPrincipal.effectiveClearance}).`
        );
      }
    }

    // Check RESTRICTED clearance approval requirement
    let approvedById: string | null = null;
    let approvalStatus: "APPROVED" | "PENDING" = "APPROVED";

    if (scope.maximumClearance === "RESTRICTED") {
      if (input.approvedById) {
        if (input.approvedById !== actorId) {
          throw new Error(
            "APPROVER_IDENTITY_MISMATCH: Người phê duyệt phải là người đang thực hiện thao tác."
          );
        }
        const [approver] = await db
          .select({ id: users.id, active: users.active })
          .from(users)
          .where(eq(users.id, input.approvedById))
          .limit(1);

        if (!approver || !approver.active) {
          throw new Error("APPROVER_NOT_FOUND_OR_INACTIVE: Người phê duyệt không hợp lệ.");
        }
        if (input.approvedById === input.toUserId) {
          throw new Error(
            "APPROVER_CANNOT_BE_DELEGATEE: Người phê duyệt không thể là người nhận ủy quyền."
          );
        }
        approvedById = input.approvedById;
        approvalStatus = "APPROVED";
      } else {
        // Pending approval
        approvedById = null;
        approvalStatus = "PENDING";
      }
    } else {
      approvedById = null;
      approvalStatus = "APPROVED";
    }

    const auditMetadata: Record<string, unknown> = {
      action: "CREATE",
      approvalStatus,
      createdBy: actorId,
      createdAt: now.toISOString()
    };

    const [created] = await db
      .insert(temporaryDelegations)
      .values({
        fromUserId: input.fromUserId,
        toUserId: input.toUserId,
        permissionScope: scope as Record<string, unknown>,
        validFrom,
        validUntil,
        reason: input.reason.trim(),
        approvedById,
        status: "ACTIVE",
        auditMetadata
      })
      .returning();

    // 8. Record audit event
    await auditService.record({
      actorId,
      action: "ADMIN_ACCESS",
      resourceType: "temporary_delegation",
      resourceId: created.id,
      outcome: "SUCCESS",
      metadata: {
        action: "CREATE_DELEGATION",
        delegationId: created.id,
        fromUserId: input.fromUserId,
        toUserId: input.toUserId,
        permissionScope: JSON.stringify(scope),
        validFrom: validFrom.toISOString(),
        validUntil: validUntil.toISOString(),
        approvalStatus,
        approvedById: approvedById ?? ""
      }
    });

    return {
      id: created.id,
      fromUserId: created.fromUserId,
      toUserId: created.toUserId,
      permissionScope: created.permissionScope as DelegationScope,
      validFrom: created.validFrom,
      validUntil: created.validUntil,
      reason: created.reason,
      approvedById: created.approvedById,
      status: created.status as DelegationStatus,
      revokedAt: created.revokedAt,
      revokedById: created.revokedById,
      auditMetadata: created.auditMetadata as Record<string, unknown>,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt
    };
  },

  /**
   * Approve a pending delegation (required for RESTRICTED scope).
   */
  async approveDelegation(
    actorId: string,
    delegationId: string
  ): Promise<TemporaryDelegationRecord> {
    const db = getDb();
    const now = new Date();

    const [delegation] = await db
      .select()
      .from(temporaryDelegations)
      .where(eq(temporaryDelegations.id, delegationId))
      .limit(1);

    if (!delegation) {
      throw new Error("DELEGATION_NOT_FOUND: Ủy quyền không tồn tại.");
    }

    if (delegation.status !== "ACTIVE" || delegation.validUntil <= now) {
      throw new Error("DELEGATION_NOT_ACTIVE_OR_EXPIRED: Ủy quyền đã bị hủy hoặc hết hạn.");
    }

    const scope = parseDelegationScope(delegation.permissionScope);
    const metadata = (delegation.auditMetadata as Record<string, unknown>) ?? {};
    if (
      !scope ||
      scope.maximumClearance !== "RESTRICTED" ||
      delegation.approvedById ||
      metadata.approvalStatus !== "PENDING"
    ) {
      throw new Error("DELEGATION_NOT_PENDING_APPROVAL: Ủy quyền không ở trạng thái chờ duyệt.");
    }

    if (delegation.toUserId === actorId) {
      throw new Error("APPROVER_CANNOT_BE_DELEGATEE: Người nhận ủy quyền không thể tự phê duyệt.");
    }

    const updatedMetadata = {
      ...metadata,
      approvalStatus: "APPROVED",
      approvedAt: now.toISOString(),
      approvedById: actorId
    };

    const [updated] = await db
      .update(temporaryDelegations)
      .set({
        approvedById: actorId,
        auditMetadata: updatedMetadata,
        updatedAt: now
      })
      .where(eq(temporaryDelegations.id, delegationId))
      .returning();

    await auditService.record({
      actorId,
      action: "ADMIN_ACCESS",
      resourceType: "temporary_delegation",
      resourceId: delegationId,
      outcome: "SUCCESS",
      metadata: {
        action: "APPROVE_DELEGATION",
        delegationId,
        approvedById: actorId
      }
    });

    return {
      id: updated.id,
      fromUserId: updated.fromUserId,
      toUserId: updated.toUserId,
      permissionScope: updated.permissionScope as DelegationScope,
      validFrom: updated.validFrom,
      validUntil: updated.validUntil,
      reason: updated.reason,
      approvedById: updated.approvedById,
      status: updated.status as DelegationStatus,
      revokedAt: updated.revokedAt,
      revokedById: updated.revokedById,
      auditMetadata: updated.auditMetadata as Record<string, unknown>,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt
    };
  },

  /**
   * Reject a pending delegation.
   */
  async rejectDelegation(
    actorId: string,
    delegationId: string,
    reason?: string
  ): Promise<TemporaryDelegationRecord> {
    const db = getDb();
    const now = new Date();

    const [delegation] = await db
      .select()
      .from(temporaryDelegations)
      .where(eq(temporaryDelegations.id, delegationId))
      .limit(1);

    if (!delegation) {
      throw new Error("DELEGATION_NOT_FOUND: Ủy quyền không tồn tại.");
    }

    const rejectedScope = parseDelegationScope(delegation.permissionScope);
    const rejectedMetadata = (delegation.auditMetadata as Record<string, unknown>) ?? {};
    if (
      delegation.status !== "ACTIVE" ||
      delegation.validUntil <= now ||
      !rejectedScope ||
      rejectedScope.maximumClearance !== "RESTRICTED" ||
      delegation.approvedById ||
      rejectedMetadata.approvalStatus !== "PENDING"
    ) {
      throw new Error("DELEGATION_NOT_PENDING_APPROVAL: Ủy quyền không ở trạng thái chờ duyệt.");
    }

    const updatedMetadata = {
      ...rejectedMetadata,
      approvalStatus: "REJECTED",
      rejectedAt: now.toISOString(),
      rejectedById: actorId,
      rejectionReason: reason ?? "Từ chối phê duyệt"
    };

    const [updated] = await db
      .update(temporaryDelegations)
      .set({
        status: "REVOKED",
        revokedAt: now,
        revokedById: actorId,
        auditMetadata: updatedMetadata,
        updatedAt: now
      })
      .where(eq(temporaryDelegations.id, delegationId))
      .returning();

    await auditService.record({
      actorId,
      action: "ADMIN_ACCESS",
      resourceType: "temporary_delegation",
      resourceId: delegationId,
      outcome: "SUCCESS",
      metadata: {
        action: "REJECT_DELEGATION",
        delegationId,
        rejectedById: actorId,
        reason: reason ?? ""
      }
    });

    return {
      id: updated.id,
      fromUserId: updated.fromUserId,
      toUserId: updated.toUserId,
      permissionScope: updated.permissionScope as DelegationScope,
      validFrom: updated.validFrom,
      validUntil: updated.validUntil,
      reason: updated.reason,
      approvedById: updated.approvedById,
      status: updated.status as DelegationStatus,
      revokedAt: updated.revokedAt,
      revokedById: updated.revokedById,
      auditMetadata: updated.auditMetadata as Record<string, unknown>,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt
    };
  },

  /**
   * Revoke an active delegation immediately.
   */
  async revokeDelegation(
    actorId: string,
    delegationId: string,
    reason?: string
  ): Promise<TemporaryDelegationRecord> {
    const db = getDb();
    const now = new Date();

    const [delegation] = await db
      .select()
      .from(temporaryDelegations)
      .where(eq(temporaryDelegations.id, delegationId))
      .limit(1);

    if (!delegation) {
      throw new Error("DELEGATION_NOT_FOUND: Ủy quyền không tồn tại.");
    }
    if (delegation.status !== "ACTIVE" || delegation.validUntil <= now) {
      throw new Error("DELEGATION_NOT_ACTIVE_OR_EXPIRED: Ủy quyền không còn hiệu lực.");
    }

    const updatedMetadata = {
      ...(delegation.auditMetadata as Record<string, unknown>),
      revokedAt: now.toISOString(),
      revokedById: actorId,
      revocationReason: reason ?? "Thu hồi bởi Quản trị viên"
    };

    const [updated] = await db
      .update(temporaryDelegations)
      .set({
        status: "REVOKED",
        revokedAt: now,
        revokedById: actorId,
        auditMetadata: updatedMetadata,
        updatedAt: now
      })
      .where(eq(temporaryDelegations.id, delegationId))
      .returning();

    await auditService.record({
      actorId,
      action: "ADMIN_ACCESS",
      resourceType: "temporary_delegation",
      resourceId: delegationId,
      outcome: "SUCCESS",
      metadata: {
        action: "REVOKE_DELEGATION",
        delegationId,
        revokedById: actorId,
        reason: reason ?? ""
      }
    });

    return {
      id: updated.id,
      fromUserId: updated.fromUserId,
      toUserId: updated.toUserId,
      permissionScope: updated.permissionScope as DelegationScope,
      validFrom: updated.validFrom,
      validUntil: updated.validUntil,
      reason: updated.reason,
      approvedById: updated.approvedById,
      status: updated.status as DelegationStatus,
      revokedAt: updated.revokedAt,
      revokedById: updated.revokedById,
      auditMetadata: updated.auditMetadata as Record<string, unknown>,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt
    };
  },

  /**
   * List delegations with filtering and user details.
   */
  async listDelegations(filter: DelegationListFilter = {}): Promise<DelegationListItem[]> {
    await synchronizeExpiredDelegations();
    const db = getDb();
    const now = new Date();

    const query = db
      .select({
        id: temporaryDelegations.id,
        fromUserId: temporaryDelegations.fromUserId,
        toUserId: temporaryDelegations.toUserId,
        permissionScope: temporaryDelegations.permissionScope,
        validFrom: temporaryDelegations.validFrom,
        validUntil: temporaryDelegations.validUntil,
        reason: temporaryDelegations.reason,
        approvedById: temporaryDelegations.approvedById,
        status: temporaryDelegations.status,
        revokedAt: temporaryDelegations.revokedAt,
        revokedById: temporaryDelegations.revokedById,
        auditMetadata: temporaryDelegations.auditMetadata,
        createdAt: temporaryDelegations.createdAt,
        updatedAt: temporaryDelegations.updatedAt
      })
      .from(temporaryDelegations)
      .orderBy(desc(temporaryDelegations.createdAt));

    const rows = await query;

    // Load users for mapping
    const userIds = new Set<string>();
    for (const r of rows) {
      userIds.add(r.fromUserId);
      userIds.add(r.toUserId);
      if (r.approvedById) userIds.add(r.approvedById);
    }

    const userMap = new Map<string, { email: string; name: string }>();
    if (userIds.size > 0) {
      const uRows = await db
        .select({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName
        })
        .from(users);

      for (const u of uRows) {
        userMap.set(u.id, {
          email: u.email,
          name: `${u.firstName} ${u.lastName}`.trim()
        });
      }
    }

    const items: DelegationListItem[] = [];

    for (const r of rows) {
      const fromUser = userMap.get(r.fromUserId) ?? {
        email: "unknown",
        name: "Người dùng không rõ"
      };
      const toUser = userMap.get(r.toUserId) ?? { email: "unknown", name: "Người dùng không rõ" };
      const approver = r.approvedById ? userMap.get(r.approvedById) : null;

      const meta = (r.auditMetadata as Record<string, unknown>) ?? {};
      const isPending =
        (r.permissionScope as DelegationScope).maximumClearance === "RESTRICTED" &&
        !r.approvedById &&
        r.status === "ACTIVE" &&
        r.validUntil > now &&
        meta.approvalStatus !== "REJECTED";

      const isExpired = r.status === "ACTIVE" && r.validUntil <= now;

      let computedStatus: DelegationListItem["computedStatus"] = "ACTIVE";
      if (r.status === "REVOKED") {
        computedStatus = "REVOKED";
      } else if (r.status === "EXPIRED" || isExpired) {
        computedStatus = "EXPIRED";
      } else if (isPending) {
        computedStatus = "PENDING_APPROVAL";
      } else {
        computedStatus = "ACTIVE";
      }

      // Filter check
      if (filter.status && filter.status !== "ALL") {
        if (
          filter.status === "ACTIVE" &&
          computedStatus !== "ACTIVE" &&
          computedStatus !== "PENDING_APPROVAL"
        ) {
          continue;
        }
        if (filter.status === "EXPIRED" && computedStatus !== "EXPIRED") {
          continue;
        }
        if (filter.status === "REVOKED" && computedStatus !== "REVOKED") {
          continue;
        }
      }

      if (filter.userId && r.fromUserId !== filter.userId && r.toUserId !== filter.userId) {
        continue;
      }
      if (filter.fromUserId && r.fromUserId !== filter.fromUserId) {
        continue;
      }
      if (filter.toUserId && r.toUserId !== filter.toUserId) {
        continue;
      }

      items.push({
        id: r.id,
        fromUserId: r.fromUserId,
        fromUserEmail: fromUser.email,
        fromUserName: fromUser.name,
        toUserId: r.toUserId,
        toUserEmail: toUser.email,
        toUserName: toUser.name,
        permissionScope: r.permissionScope as DelegationScope,
        validFrom: r.validFrom,
        validUntil: r.validUntil,
        reason: r.reason,
        approvedById: r.approvedById,
        approvedByName: approver?.name ?? null,
        status: r.status as DelegationStatus,
        computedStatus,
        revokedAt: r.revokedAt,
        revokedById: r.revokedById,
        auditMetadata: meta,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt
      });
    }

    return items;
  },

  /**
   * Evaluates active, bounded delegations for a user at a specific timestamp.
   *
   * Crucial Security Guarantees:
   * 1. Status must be ACTIVE, revokedAt null, validFrom <= asOf < validUntil
   * 2. RESTRICTED scope must have approvedById set (pending grants zero access)
   * 3. Cannot exceed delegator's current effective authority (dynamic bounding)
   * 4. Restricted groups are NEVER delegated
   */
  async getActiveDelegationsForUser(
    userId: string,
    asOf: Date = new Date(),
    targetDocumentId?: string
  ): Promise<ActiveDelegationSummary[]> {
    const principal = await loadUserAccessPrincipalV2(userId, {
      asOf,
      documentId: targetDocumentId
    });
    return principal?.activeDelegations ? [...principal.activeDelegations] : [];
  }
};
