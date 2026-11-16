# Phase 5 — Enterprise Authorization & Administration: Implementation Plan

**Branch**: `phase-5-master-spec`  
**Strategy**: Bank-Wide Architecture · KHDN-First Implementation  
**Frozen baseline**: `3e33e2c` — VAB Intelligence AI Core v1  
**Status**: Master Specification — Implementation not started

---

## 0. Principles

1. **Do not break Phase 4.** All existing tests pass throughout Phase 5. No Phase 4 behavior changes.
2. **Additive migration first.** New tables and models are added alongside existing ones. Phase 4 fields are not removed until Phase 5 is validated.
3. **Authorization before retrieval.** The BGE reranker, external LLM, and citation builder never receive an unauthorized chunk. This guarantee is strengthened, never relaxed.
4. **Data-driven, not code-driven.** Org units, positions, functional roles, and access policies are database rows. New roles/positions require no code changes.
5. **KHDN pilot clearly distinguished from official bank structure.** Demo data is synthetic and clearly labeled.
6. **One authorization engine.** The Permission Simulator uses the identical engine as production.
7. **Audit everything.** Every authorization decision, delegation event, and policy change is audit-logged.

---

## 1. Phase Sequence

```
Master Spec (this document)
    ↓
Phase 5A — Authorization Foundation
    ↓
Phase 5A Audit & Checkpoint
    ↓
Phase 5B — KHDN Pilot
    ↓
Phase 5B Audit & Checkpoint
    ↓
Phase 5C — Permission Administration
    ↓
Phase 5C Audit & Checkpoint
    ↓
Phase 5D — Enterprise Operations
    ↓
Phase 5D Audit & Checkpoint
    ↓
Phase 5 Final Audit
```

Each phase ends with a git commit tagged as an audit checkpoint. Implementation of the next phase begins only after the checkpoint is confirmed.

---

## 2. Phase 5A — Authorization Foundation

**Goal**: Build the new authorization model and engine without breaking Phase 4. Dual-read compatibility is the primary concern.

### 2A.1 Deliverables

#### Domain Models (new TypeScript types — no DB yet)

- `OrgUnit` type and `OrgUnitType` enum
- `Position` type
- `FunctionalRole` type
- `ClearanceLevel` enum
- `AccessScope` enum
- `UserAccessPrincipalV2` interface
- `DocumentAccessPolicyV2` interface
- `AuthorizationResult` and `AuthorizationStep` interfaces
- `DelegationScope` interface

#### Database Schema Additions (Drizzle migration — additive only)

New tables as specified in architecture doc Section 8.1:
- `org_units`
- `positions`
- `functional_roles`
- `user_org_assignments`
- `user_functional_roles`
- `restricted_groups`
- `user_restricted_group_memberships`
- `document_access_policies`
- `document_policy_org_units`
- `document_policy_positions`
- `document_policy_functional_roles`
- `document_policy_restricted_groups`
- `document_policy_user_overrides`
- `temporary_delegations`

New enums: `org_unit_type`, `clearance_level`, `access_scope`, `delegation_status`

Existing tables `departments`, `user_departments`, `document_permissions` remain **untouched**.

#### Authorization Engine v2

Module: `src/modules/authorization/domain/engine-v2.ts`

- `AuthorizationEngineV2` — implements all 10 authorization steps
- Pure function: no I/O, no side effects, fully unit-testable
- Returns `AuthorizationResult` with full step trace
- Does not replace Phase 4 `canUserViewDocument` — coexists

#### Compatibility Adapter

Module: `src/modules/authorization/application/compatibility-adapter.ts`

- `resolveAuthorizationEngine(documentId)` — returns `v2` if document has a Phase 5 policy, `v1` (Phase 4) otherwise
- Logs engine choice to Langfuse
- Used by retrieval scope builder

#### Extended RetrievalScope

Module: `src/modules/documents/application/retrieval-policy.ts` (extended, not replaced)

- `RetrievalScopeV2` extends `RetrievalScope`
- `buildRetrievalScopeV2(user: AuthenticatedUserV2)` — new function
- `buildRetrievalScope(user: AuthenticatedUser)` — Phase 4 function PRESERVED unchanged

#### Audit Action Extensions

- Append Phase 5 audit actions to `auditActionEnum` in schema
- No removal of existing actions

#### New Tests (Phase 5A)

- Unit tests for `AuthorizationEngineV2` — all 10 steps individually
- Test all precedence rules (explicit deny wins, restricted group blocks, clearance check)
- Test `RetrievalScopeV2` builder
- Migration integrity test: existing Phase 4 documents still authorize correctly via compatibility adapter

### 2A.2 Files Created / Modified

| Path | Action | Notes |
|------|--------|-------|
| `src/modules/authorization/` | CREATE | New domain module |
| `src/modules/authorization/domain/types.ts` | CREATE | All Phase 5 type definitions |
| `src/modules/authorization/domain/engine-v2.ts` | CREATE | Authorization engine |
| `src/modules/authorization/domain/engine-v2.test.ts` | CREATE | Unit tests |
| `src/modules/authorization/application/compatibility-adapter.ts` | CREATE | Dual-read adapter |
| `src/modules/database/schema.ts` | MODIFY (additive) | New tables and enums appended |
| `src/modules/documents/application/retrieval-policy.ts` | MODIFY (additive) | V2 scope added, V1 preserved |
| `src/modules/auth/domain/types.ts` | MODIFY (additive) | `AuthenticatedUserV2` added, V1 preserved |

### 2A.3 Rollback Strategy

- No Phase 4 code is modified destructively
- If Phase 5A migration needs rollback: run `drizzle-kit` down migration to drop only the new Phase 5A tables
- Compatibility adapter falls back to engine v1 if Phase 5 tables are absent
- `git revert` to `3e33e2c` restores full Phase 4 state

### 2A.4 Checkpoint Commit

```
feat(auth): Phase 5A authorization foundation

- OrgUnit, Position, FunctionalRole domain models
- AuthorizationEngineV2 with 10-step precedence chain
- Drizzle schema additions (org_units, positions, functional_roles, ...)
- RetrievalScopeV2 extending V1
- Compatibility adapter: dual-read strategy
- AuthenticatedUserV2 additive extension
- Phase 5A unit test suite
- Phase 4 behavior unchanged; all existing tests pass
```

---

## 3. Phase 5B — KHDN Pilot

**Goal**: Seed the bank-wide organization skeleton and implement the KHDN pilot in depth. Validate the authorization engine against mandatory security test scenarios.

### 3B.1 Deliverables

#### Seed Data — Bank-Wide Organization Skeleton

File: `scripts/seed-org-skeleton.ts`

Seeds:
- VietABank root org unit
- All Level 1 governance bodies (General Assembly, Board, Control Body, CEO Office)
- All Board-level committees and office
- All CEO-direct advisory councils and centers
- All 9 Khối (divisions) as skeleton entries
- Phòng Pháp chế & Giám sát tuân thủ
- Trung tâm Dịch vụ Ngân hàng số
- Trung tâm Thẩm định & Phê duyệt tín dụng
- Phòng Truyền thông & Phát triển thương hiệu

**This is skeleton data only.** Internal sub-departments for non-KHDN divisions are NOT created unless they appear in verified project data.

#### Seed Data — Generic Position Catalog

File: `scripts/seed-positions.ts`

Seeds all 13 positions from Section 1.4 of the architecture document.

#### Seed Data — Functional Role Catalog

File: `scripts/seed-functional-roles.ts`

Seeds all 9 functional roles from Section 1.5 of the architecture document.

#### Seed Data — Restricted Groups

File: `scripts/seed-restricted-groups.ts`

Seeds: `INTERNAL_AUDIT`, `HR_SENSITIVE`, `LEGAL_COMPLIANCE`, `BOARD_RESTRICTED`

#### Seed Data — KHDN Pilot

File: `scripts/seed-khdn-pilot.ts`

> [!IMPORTANT]
> This file is clearly marked as PILOT/DEMO data. It seeds project-level test data, not verified official VietABank organizational data.

Seeds:
- KHDN internal pilot org units (Phòng QHKH, Phòng Thẩm định TD, Phòng Hỗ trợ KB)
- 5–8 synthetic KHDN demo users
- User org assignments (KHDN division or department level)
- User positions from generic catalog
- User functional role assignments
- Clearance assignments per user
- Access scope assignments per user
- Sample document access policies for KHDN documents
- At least one restricted-group-gated document (management-restricted)
- At least one HR-sensitive document for cross-group test

#### Authorization Scenario Tests

File: `src/modules/authorization/domain/engine-v2-scenarios.test.ts`

Implements all 18 mandatory test scenarios from architecture doc Section 12 (T01–T18).

Each test:
1. Builds a synthetic `UserAccessPrincipalV2` from KHDN pilot data
2. Builds a `DocumentAccessPolicyV2` matching the scenario
3. Calls `AuthorizationEngineV2.evaluate()`
4. Asserts the `decision` (ALLOW or DENY)
5. Asserts the specific step that produced the DENY where applicable

#### BGE/Retrieval Zero-Leak Tests

File: `src/modules/rag/infrastructure/retrieval-scope-v2.test.ts`

Tests T13 and T14 verify:
- `getRetrievableChunksScope` with `RetrievalScopeV2` produces zero rows for an unauthorized user against KHDN restricted documents
- No unauthorized chunk ID appears in BGE reranker input

### 3B.2 Files Created / Modified

| Path | Action | Notes |
|------|--------|-------|
| `scripts/seed-org-skeleton.ts` | CREATE | Official VAB skeleton seed |
| `scripts/seed-positions.ts` | CREATE | Generic position catalog |
| `scripts/seed-functional-roles.ts` | CREATE | Generic functional role catalog |
| `scripts/seed-restricted-groups.ts` | CREATE | Restricted group definitions |
| `scripts/seed-khdn-pilot.ts` | CREATE | KHDN pilot demo data (clearly labeled) |
| `src/modules/authorization/domain/engine-v2-scenarios.test.ts` | CREATE | All 18 mandatory test scenarios |
| `src/modules/rag/infrastructure/retrieval-scope-v2.test.ts` | CREATE | Zero-leak BGE tests |

No Phase 4 application code is modified.

### 3B.3 Rollback Strategy

- All seed scripts are idempotent (upsert semantics)
- Dropping KHDN pilot data: `scripts/cleanup-khdn-pilot.ts`
- Dropping org skeleton: reverse migration (additive data only, no Phase 4 table changes)
- Phase 4 documents continue to use the compatibility adapter → engine v1

### 3B.4 Checkpoint Commit

```
feat(auth): Phase 5B KHDN pilot and authorization scenario tests

- Bank-wide org unit skeleton seeded (official VAB structure)
- Generic position and functional role catalogs seeded
- Restricted groups defined
- KHDN pilot org units, users, and policies seeded (DEMO DATA ONLY)
- 18 mandatory authorization scenario tests passing
- BGE zero-leak tests passing (T13, T14)
- Phase 4 behavior unchanged; all existing tests pass
```

---

## 4. Phase 5C — Permission Administration

**Goal**: Provide an administrative UI for managing the new authorization model. Includes the Permission Simulator.

### 4C.1 Deliverables

#### Organization Tree Administration

UI at: `/admin/organization`

- View full org unit tree with expandable hierarchy
- Create, edit, deactivate org units (type, parent, name)
- Move org units within tree (changes parent_id)
- Audit trail for all changes

#### User Assignment Administration

UI at: `/admin/users/[userId]/assignments`

- Assign user to org unit with position, clearance, and access scope
- Assign/revoke functional roles (optionally scoped to org unit)
- Assign/revoke restricted group memberships (requires approver)
- View current effective permission summary

#### Document Access Policy Editor

UI at: `/admin/documents/[documentId]/policy`

- Create or edit the Phase 5 access policy for a document
- Select: owner org unit, allowed org units, allowed positions, allowed functional roles
- Set minimum clearance
- Toggle include_descendants
- Add/remove restricted group requirements
- Add/remove per-user explicit grants and denies

#### Permission Simulator UI

UI at: `/admin/permissions/simulator`

- Input: select user + select document (+ optional asOf date)
- Output: ALLOW or DENY with full step-by-step explanation
- Uses `AuthorizationEngineV2.evaluate()` directly — same engine as production
- No separate permission logic

#### Restricted Group Management

UI at: `/admin/restricted-groups`

- Create and manage restricted group definitions
- View group membership
- Add/remove users from groups (with approver requirement for RESTRICTED-clearance groups)
- Audit trail for membership changes

### 4C.2 Application Code Modules

| Path | Action |
|------|--------|
| `src/modules/authorization/application/org-unit-service.ts` | CREATE |
| `src/modules/authorization/application/position-service.ts` | CREATE |
| `src/modules/authorization/application/functional-role-service.ts` | CREATE |
| `src/modules/authorization/application/document-policy-service.ts` | CREATE |
| `src/modules/authorization/application/restricted-group-service.ts` | CREATE |
| `src/modules/authorization/application/permission-simulator.ts` | CREATE |
| `src/app/admin/organization/` | CREATE (UI routes) |
| `src/app/admin/permissions/simulator/` | CREATE (UI route) |
| `src/app/admin/restricted-groups/` | CREATE (UI routes) |

### 4C.3 Rollback Strategy

- UI routes can be feature-flagged (`ENABLE_PHASE5_ADMIN=true`)
- Application services are independent; removing routes does not affect core authorization
- Phase 4 admin UI remains fully functional

### 4C.4 Checkpoint Commit

```
feat(admin): Phase 5C permission administration UI

- Org tree administration
- User org/position/role assignment
- Document access policy editor
- Permission Simulator (uses AuthorizationEngineV2 directly)
- Restricted group management
- All admin mutations audit-logged
- Phase 4 behavior unchanged; all existing tests pass
```

---

## 5. Phase 5D — Enterprise Operations

**Goal**: Production-grade authorization governance: delegation management, access review, authorization audit, denied-access analytics, and policy lifecycle.

### 5D.1 Deliverables

#### Temporary Delegation Management

UI at: `/admin/delegations`

- Create a delegation: select from-user, to-user, permission scope, validity window, reason
- View active delegations
- Revoke delegations
- RESTRICTED-scope delegations require approver confirmation
- Delegation cannot exceed delegator authority (validated at creation)
- Expired delegations are read-only history

#### Access Review

UI at: `/admin/access-review`

- Periodic review queue: users whose assignments or delegations are approaching expiry
- Reviewer confirms, extends, or revokes
- Access review completions are audit-logged

#### Authorization Audit Log

UI at: `/admin/audit/authorization`

- Searchable log of `AUTHORIZATION_V2_ALLOW` and `AUTHORIZATION_V2_DENY` events
- Filterable by user, document, org unit, decision, date range
- Export for compliance reporting

#### Permission-Change History

- Every assignment, policy, delegation, and restricted-group change generates an audit event
- History viewable per user, per document, per org unit
- Immutable append-only log (consistent with existing audit approach)

#### Denied-Access Analytics

Dashboard at: `/admin/analytics/access-denials`

- Summary of denied access events by reason (clearance, restricted group, org scope, etc.)
- Identify documents with high denial rates (possible policy misconfiguration)
- Identify users with repeated denials (possible assignment issue)
- No raw query or document content in analytics data

#### Policy Expiry and Review Notifications

- Documents with `reviewAt` set trigger a review reminder
- Delegations approaching `validUntil` flag for review
- Notifications are internal platform alerts (no external email/SMS in Phase 5)

### 5D.2 Application Code Modules

| Path | Action |
|------|--------|
| `src/modules/authorization/application/delegation-service.ts` | CREATE |
| `src/modules/authorization/application/access-review-service.ts` | CREATE |
| `src/modules/authorization/application/authorization-audit-service.ts` | CREATE |
| `src/app/admin/delegations/` | CREATE (UI routes) |
| `src/app/admin/access-review/` | CREATE (UI routes) |
| `src/app/admin/audit/authorization/` | CREATE (UI routes) |
| `src/app/admin/analytics/access-denials/` | CREATE (UI routes) |

### 5D.3 Rollback Strategy

- All Phase 5D features are additive
- Analytics and audit features are read-only
- Delegation service failure → deny-safe: delegation DENY if service is unreachable
- Access review is advisory; skipping review does not revoke access automatically

### 5D.4 Checkpoint Commit

```
feat(ops): Phase 5D enterprise authorization operations

- Temporary delegation management (creation, use, expiry, revocation)
- Access review workflow
- Authorization audit log UI
- Permission-change history
- Denied-access analytics dashboard
- Policy expiry notifications
- All operations audit-logged
- Phase 4 behavior unchanged; all existing tests pass
```

---

## 6. Phase 5 Final Audit

**Goal**: Verify Phase 5 is complete, stable, and production-ready. Decide whether Phase 4 compatibility fields can be removed.

### 6F.1 Audit Scope

- All 18 mandatory security scenarios pass (T01–T18)
- All Phase 4 tests continue to pass
- BGE zero-leak verification: unauthorized chunk count = 0 in all scenarios
- External LLM unauthorized chunk count = 0 in all scenarios
- Permission Simulator produces identical results to production engine on all test cases
- Delegation authority invariants verified (no privilege escalation possible)
- All audit events correctly generated for authorization decisions, policy changes, delegations
- Langfuse observability data for authorization engine version, duration, chunk counts verified
- Documentation reviewed and up to date

### 6F.2 Optional: Phase 4 Field Cleanup

If Phase 5 engine is fully validated and all documents have migrated policies:

- Remove `departments` table (after confirming all documents have `owner_org_unit_id`)
- Remove `user_departments` table (after confirming all users have `user_org_assignments`)
- Deprecate `userDepartmentIds` and `departmentCodes` from `AuthenticatedUser`
- Remove `document_permissions` table
- Remove Phase 4 compatibility adapter once no documents use Phase 4 engine path

**This cleanup is NOT scheduled for Phase 5 Final Audit.** It is a separate deliberate decision after audit validation.

### 6F.3 Final Audit Commit

```
audit: Phase 5 enterprise authorization final audit

- All 18 mandatory security scenarios verified
- All Phase 4 existing tests passing
- BGE zero-leak: 0 unauthorized chunks in all scenarios
- Permission Simulator confirmed identical to production engine
- Delegation authority invariants confirmed
- Langfuse observability verified
- Authorization audit log complete
- Phase 5A–5D implementation reviewed and confirmed
```

---

## 7. Cross-Cutting Constraints

### 7.1 Never Do

- Implement database migrations or schema changes in the Master Spec phase
- Change application code, UI, or Phase 4 tests during Master Spec
- Touch frozen Phase 4 evaluation reports or AI Core v1 behavior
- Create department-prefixed roles (no `KHDN_MANAGER`, `RISK_MANAGER`, etc.)
- Allow the Permission Simulator to diverge from the production authorization engine
- Allow seniority to implicitly grant access
- Allow System Admin to bypass restricted business content
- Allow delegation to exceed delegator authority
- Allow an expired delegation to contribute permissions
- Let unauthorized chunks reach BGE or external LLM

### 7.2 Always Do

- Complete authorization before retrieval in every engine path
- Log all authorization decisions to audit
- Use the same 10-step authorization chain in production and simulator
- Preserve Phase 4 compatibility during dual-read migration
- Clearly distinguish official VAB org skeleton from KHDN pilot demo data
- Make restricted group membership explicit and non-delegatable
- Require explicit grant for RESTRICTED documents (no inheritance)

---

## 8. Commit Strategy

| Phase | Branch | Commit Convention |
|-------|--------|-------------------|
| Master Spec | `phase-5-master-spec` | `docs: define Phase 5 enterprise authorization architecture` |
| 5A | `phase-5a-foundation` | `feat(auth): Phase 5A authorization foundation` |
| 5A Checkpoint | `phase-5a-foundation` | `audit: Phase 5A authorization foundation checkpoint` |
| 5B | `phase-5b-khdn-pilot` | `feat(auth): Phase 5B KHDN pilot` |
| 5B Checkpoint | `phase-5b-khdn-pilot` | `audit: Phase 5B KHDN pilot checkpoint` |
| 5C | `phase-5c-admin` | `feat(admin): Phase 5C permission administration` |
| 5C Checkpoint | `phase-5c-admin` | `audit: Phase 5C permission administration checkpoint` |
| 5D | `phase-5d-operations` | `feat(ops): Phase 5D enterprise operations` |
| 5D Checkpoint | `phase-5d-operations` | `audit: Phase 5D enterprise operations checkpoint` |
| Final Audit | `phase-5-final` | `audit: Phase 5 enterprise authorization final audit` |

Each sub-phase branch is merged to `main` only after its checkpoint commit is verified.

Do not push until explicitly instructed.

---

## 9. Dependencies and Prerequisites

Phase 5 has no new external package dependencies in the Master Spec phase.

Phase 5A will require reviewing whether any new Drizzle migration tooling version is needed.

Phase 5C UI will reuse the existing Design System components; no new UI libraries are anticipated.

Phase 5D analytics reuses the existing Langfuse observability integration.

---

## 10. Readiness for Phase 5A

**Conditions met to proceed to Phase 5A implementation:**

- [x] Branch `phase-5-master-spec` created
- [x] Architecture specification written: `docs/architecture/phase-5-enterprise-authorization.md`
- [x] Implementation plan written: `docs/roadmap/phase-5-plan.md`
- [x] Current Phase 4 code frozen at `3e33e2c`
- [x] No application code modified
- [x] No schema changes made
- [x] No Phase 4 tests touched
- [x] No dependencies installed
- [x] Phase 6 not begun

**Recommendation**: Phase 5A implementation may proceed once this Master Spec commit is reviewed and approved.

---

*This document is specification only. No application code, database schema, migrations, tests, or UI has been modified.*
