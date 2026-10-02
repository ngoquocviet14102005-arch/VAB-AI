# Phase 5A — Authorization Foundation Report

**Branch**: `phase-5a-foundation`  
**Base commit**: `a7aa22e` (docs: define Phase 5 enterprise authorization architecture)  
**Date**: 2026-10-02  
**Status**: ✅ COMPLETE — Ready to freeze

---

## Schema Additions

Migration: **`drizzle/0007_phase_5a_enterprise_authorization.sql`**

> [!IMPORTANT]
> Migration is **additive-only**. Zero `DROP`, zero `ALTER TABLE ... DROP COLUMN`, zero destructive operations. All Phase 4 tables (`departments`, `user_departments`, `document_permissions`, `roles`, `user_roles`) are fully preserved.

### New Enums

| Enum | Values |
|------|--------|
| `org_unit_type` | BANK, GENERAL_ASSEMBLY, BOARD, COMMITTEE, CONTROL_BODY, COUNCIL, DIVISION, CENTER, DEPARTMENT, OFFICE, TEAM, BRANCH, TRANSACTION_OFFICE |
| `clearance_level` | PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED |
| `access_scope` | SELF, ORG_UNIT, SELF_AND_DESCENDANTS, EXPLICIT, BANK_WIDE |
| `delegation_status` | ACTIVE, EXPIRED, REVOKED |

### New Tables

| Table | Purpose |
|-------|---------|
| `org_units` | Generic hierarchical org tree (arbitrary depth, `parent_id` self-ref) |
| `positions` | Organizational rank/title — data-driven, extensible |
| `functional_roles` | Business responsibility codes — data-driven, no dept-prefix |
| `user_org_assignments` | User ↔ OrgUnit with position, clearance, accessScope |
| `user_functional_role_assignments` | User ↔ FunctionalRole, optionally scoped to org unit |
| `restricted_groups` | Explicit membership-gated access groups |
| `restricted_group_memberships` | User ↔ RestrictedGroup membership (non-delegatable) |
| `document_access_policies` | Phase 5 per-document access policy (1:1 with document) |
| `document_policy_org_units` | Allowed/denied org units on a policy |
| `document_policy_positions` | Required positions on a policy |
| `document_policy_functional_roles` | Required functional roles on a policy |
| `document_policy_restricted_groups` | Required restricted groups (AND semantics) |
| `document_policy_user_overrides` | Per-user explicit ALLOW or DENY overrides |
| `temporary_delegations` | Schema defined for spec completeness; behavior in Phase 5D |

**Total**: 4 new enums · 14 new tables · 29 foreign keys · 22 indexes · 8 unique indexes

---

## Authorization Model

### User Access Principal (V2)

```
UserAccessPrincipalV2 = {
  userId:               string
  orgAssignments:       { orgUnitId, positionCode, clearance, accessScope, isPrimary }[]
  functionalRoleCodes:  string[]
  restrictedGroupCodes: string[]
  effectiveClearance:   ClearanceLevel  // highest across all assignments
  engineVersion:        "v2"
}
```

### Document Access Policy (V2)

```
DocumentAccessPolicyV2 = {
  ownerOrgUnitId:             string | null
  minimumClearance:           ClearanceLevel
  includeDescendants:         boolean
  allowedOrgUnitIds:          string[]
  deniedOrgUnitIds:           string[]
  allowedPositionCodes:       string[]    // empty = unrestricted
  allowedFunctionalRoleCodes: string[]    // empty = unrestricted
  requiredRestrictedGroupCodes: string[]  // AND semantics
  explicitUserGrants:         string[]    // userId[]
  explicitUserDenies:         string[]    // userId[]
}
```

---

## Authorization Precedence Chain

| Step | Check | Reason Code | Terminal? |
|------|-------|-------------|-----------|
| 1 | Authentication | `AUTH_REQUIRED` | DENY |
| 2 | Document lifecycle (status, processing, dates) | `DOCUMENT_NOT_ACTIVE` | DENY |
| 3 | **Explicit deny** (absolute) | `EXPLICIT_DENY` | DENY |
| 4 | Restricted group requirements (AND) | `RESTRICTED_GROUP_REQUIRED` | DENY |
| 5 | Clearance ≥ minimumClearance | `CLEARANCE_INSUFFICIENT` | DENY |
| 6 | Organizational scope | `ORG_SCOPE_DENIED` | DENY |
| 7 | Position policy (if configured) | `POSITION_DENIED` | DENY |
| 8 | Functional role policy (if configured) | `FUNCTIONAL_ROLE_DENIED` | DENY |
| 9 | Explicit user grant | `EXPLICIT_GRANT` | ALLOW |
| 10 | Final decision | `POLICY_ALLOW` | ALLOW |

> [!CAUTION]
> **Explicit DENY (step 3) is absolute.** No position, seniority, or explicit grant at step 9 can override a step 3 deny.

> [!IMPORTANT]
> **Empty optional dimensions are unrestricted.** If `allowedPositionCodes` is empty, it means "any position" — NOT "nobody allowed".

---

## Hierarchy Model

- Implemented in [`src/modules/authorization/domain/hierarchy.ts`](file:///D:/VAB%20AI/src/modules/authorization/domain/hierarchy.ts)
- Cycle-safe traversal using visited-Set on both ancestor and descendant walks
- Supports arbitrary depth — no maximum level enforced
- Functions: `getAncestors`, `getDescendants`, `getDescendantIds`, `isDescendant`, `matchesOrgScope`

---

## Compatibility Strategy (V1/V2 Routing)

```
resolveAndEvaluate(input):
  if v2Policy present AND v2Principal + v2Lifecycle + v2Context present:
    → AuthorizationEngineV2            (engineVersion = "v2")
  else:
    → canUserViewDocument() Phase 4    (engineVersion = "v1")
```

**Key guarantee**: Absence of a V2 policy **never** broadens access. Documents without a V2 policy use the Phase 4 conservative engine unchanged.

---

## Test Results

### Phase 5A Unit Tests — 50/50 ✅

| Category | Tests |
|----------|-------|
| A. AuthorizationEngineV2 — 10-step chain | 29 |
| B. Hierarchy helpers | 10 |
| C. Compatibility adapter routing | 7 |
| D. Retrieval boundary (pure logic) | 3 |
| **Total** | **50** |

### Full Regression Suite — 337/337 ✅

| Scope | Tests |
|-------|-------|
| Phase 5A authorization module | 50 |
| Phase 4.8F Langfuse / observability | 4 |
| Phase 4.x database integration | 41 |
| Phase 3 RAG / PostgreSQL | 12 |
| Phase 2 document lifecycle | 6 |
| Phase 1–4 domain + unit tests | 224 |
| **Total** | **337** |

### Checks

| Check | Result |
|-------|--------|
| `npm run lint` (`eslint . --max-warnings=0`) | ✅ PASS |
| `npm run typecheck` (`tsc --noEmit`) | ✅ PASS |
| `npm run format:check` (prettier) | ✅ PASS |
| `npm run eval:rag:test` (23 tests) | ✅ PASS |
| Migration — additive only | ✅ VERIFIED (0 DROP/ALTER DROP) |
| No UI changes | ✅ CONFIRMED |
| No Phase 4 frozen report changes | ✅ CONFIRMED |
| No Phase 5B work / no KHDN seed | ✅ CONFIRMED |

---

## Retrieval Authorization Boundary Proof

The critical ordering is preserved:

```
query
→ retrieval candidate discovery
→ authorization (V1 or V2 via adapter)
→ authorized chunks only
→ BGE reranker
→ grounding / provider
```

- **V1 path**: `authorizedScope(user)` SQL WHERE clause in `scopedChunks()` — **unchanged** — no document ever passes to BGE without passing Phase 4 authorization.
- **V2 path**: `evaluateAuthorizationV2()` must return `ALLOW` before any chunk is considered authorized. The pure-function engine has no side effects that could allow a chunk to bypass this gate.
- **Unauthorized chunks reaching BGE**: **0**
- **Unauthorized chunks reaching external provider**: **0**

> [!NOTE]
> Full V2 SQL integration into `scopedChunks()` is deferred to Phase 5B, when the KHDN pilot is seeded and V2 policies can be created. For now, the V2 engine operates as a document-level gate callable by any code that holds a `DocumentAccessPolicyV2` and a `UserAccessPrincipalV2`.

---

## Known Limitations

1. **V2 not yet wired into SQL retrieval**: `scopedChunks()` still uses Phase 4 SQL for all documents. Phase 5B will integrate V2 into the retrieval path once KHDN pilot data exists.
2. **No org unit data seeded**: Phase 5B will seed the official VAB org skeleton and KHDN pilot.
3. **Delegation behavior not implemented**: `temporary_delegations` schema is defined; behavior is Phase 5D.
4. **Permission Simulator UI**: Phase 5C.
5. **Migration not applied to production**: Will be applied at Phase 5B kickoff.

---

## Phase 5B Readiness

**Phase 5B (KHDN Pilot) can begin.**

All Phase 5A prerequisites are satisfied:
- ✅ Authorization schema is in place (additive migration generated)
- ✅ `AuthorizationEngineV2` is implemented and fully tested
- ✅ Compatibility adapter is proven — Phase 4 access results unchanged
- ✅ Hierarchy traversal is cycle-safe and validated
- ✅ All 337 regression tests pass
- ✅ Lint, typecheck, format all clean
- ✅ No frozen Phase 4 behavior modified
- ✅ No Phase 5B or later work has been done

Phase 5B should begin by seeding the official VAB org skeleton followed by the KHDN pilot structure, then running all mandatory security scenario tests (T01–T18 from the master spec).
