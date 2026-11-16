# Phase 5 — Enterprise Authorization Architecture

**Branch**: `phase-5-master-spec`  
**Status**: Specification Only — No Application Code Modified  
**Frozen baseline**: commit `3e33e2c` (VAB Intelligence AI Core v1)  
**Strategy**: Bank-Wide Architecture · KHDN-First Implementation

---

## 0. Scope and Invariants

Phase 5 extends authorization. It does not modify:

- Authentication (`AuthProvider`, session tokens, bcrypt, rate limits)
- Existing RBAC roles (`EMPLOYEE`, `MANAGER`, `ADMIN`) and their permission gates
- `canUserViewDocument` logic until Phase 5A engine is fully validated
- Document lifecycle (`DRAFT → ACTIVE → SUPERSEDED → EXPIRED → ARCHIVED`)
- Document classification (`PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`)
- RAG retrieval pipeline, BGE reranker, authorization-before-reranking guarantee
- Presidio PII guard
- ClamAV malware scanning
- Langfuse observability
- Citation validation and source reauthorization
- Frozen Phase 4 evaluation reports and AI Core v1 behavior
- Any existing Phase 1–4 test suites

The authorization boundary contract is unchanged: **no unauthorized chunk may reach BGE, an external LLM, the citation builder, or any downstream AI processor**. Authorization must complete entirely before retrieval results are consumed.

---

## 1. Authorization Model

### 1.1 User Access Principal

A user's effective authorization is the intersection of all of the following dimensions. No single dimension is sufficient alone.

```
UserAccessPrincipal = {
  orgUnit:        OrgUnit             // where the user belongs in the bank hierarchy
  position:       Position            // organizational title (what rank they hold)
  functionalRoles: FunctionalRole[]   // business responsibilities (what they do)
  clearance:      Clearance           // maximum classification level they may access
  accessScope:    AccessScope         // how far their org-unit access extends
  explicitGrants: DocumentGrant[]     // per-document or per-policy explicit ALLOW
  explicitDenies: DocumentDeny[]      // per-document or per-policy explicit DENY
  delegations:    ActiveDelegation[]  // time-bounded permissions granted by another user
}
```

### 1.2 Document Access Policy

Each document carries a structured access policy. The document's owner org unit has default view access, but the policy can restrict, expand, or override that default.

```
DocumentAccessPolicy = {
  ownerOrgUnit:         OrgUnit           // which org unit owns this document
  allowedOrgUnits:      OrgUnit[]         // additional org units permitted to view
  allowedPositions:     Position[]        // position-level requirements (if set)
  allowedFunctionalRoles: FunctionalRole[] // functional role requirements (if set)
  minimumClearance:     Clearance         // minimum clearance required
  includeDescendants:   boolean           // whether child org units inherit access
  restrictedGroups:     RestrictedGroup[] // membership required (HR, Audit, Legal, etc.)
  explicitUserGrants:   UserId[]          // per-user explicit ALLOW overrides
  explicitUserDenies:   UserId[]          // per-user explicit DENY overrides
}
```

### 1.3 Org Unit (Hierarchical Organization)

The bank's organizational structure is a generic parent-child tree. There are no hardcoded department references in authorization logic.

```
OrgUnit = {
  id:           uuid
  code:         string        // e.g. "KHDN", "RISK", "TREASURY"
  name:         string        // official Vietnamese name
  nameEn:       string?       // English name (optional)
  type:         OrgUnitType
  parentId:     uuid?         // null for the root (bank itself)
  level:        integer       // 0 = bank root, 1 = division/board, etc.
  active:       boolean
  createdAt:    timestamp
  updatedAt:    timestamp
}
```

**Supported OrgUnit types:**

| Type | Meaning |
|------|---------|
| `BANK` | Top-level legal entity (VietABank itself) |
| `GENERAL_ASSEMBLY` | Đại hội đồng cổ đông |
| `BOARD` | Hội đồng quản trị / Ban Kiểm soát |
| `COMMITTEE` | Ủy ban under a board / Hội đồng advisory body |
| `CONTROL_BODY` | Ban Kiểm soát and its audit function |
| `COUNCIL` | Advisory councils (ALCO, Rủi ro, Quản lý vốn) |
| `DIVISION` | Khối — major business/support division |
| `CENTER` | Trung tâm |
| `DEPARTMENT` | Phòng |
| `OFFICE` | Văn phòng |
| `TEAM` | Bộ phận / Nhóm |
| `BRANCH` | Chi nhánh |
| `TRANSACTION_OFFICE` | Phòng giao dịch |

Hierarchy supports **arbitrary depth**. No maximum level is enforced by the data model. Authorization engine traverses upward or downward as needed.

### 1.4 Position

Position encodes organizational rank/title. It is separate from functional responsibility.

```
Position = {
  id:          uuid
  code:        string
  name:        string
  nameEn:      string?
  level:       integer   // higher = more senior; used for seniority comparisons
  active:      boolean
}
```

> [!IMPORTANT]
> **Seniority does NOT automatically grant access.** A senior position does not inherit access to restricted documents unless the document policy explicitly permits that position. There is no implicit "manager sees all subordinate documents" rule.

**Generic Position catalog (extensible, data-driven):**

| Code | Vietnamese Equivalent |
|------|-----------------------|
| `CEO` | Tổng Giám đốc |
| `DEPUTY_CEO` | Phó Tổng Giám đốc |
| `DIVISION_HEAD` | Trưởng Khối |
| `DIVISION_DEPUTY_HEAD` | Phó Trưởng Khối |
| `CENTER_HEAD` | Giám đốc Trung tâm |
| `DEPARTMENT_HEAD` | Trưởng Phòng |
| `DEPARTMENT_DEPUTY_HEAD` | Phó Trưởng Phòng |
| `BRANCH_DIRECTOR` | Giám đốc Chi nhánh |
| `DEPUTY_BRANCH_DIRECTOR` | Phó Giám đốc Chi nhánh |
| `TEAM_LEAD` | Tổ trưởng / Nhóm trưởng |
| `SPECIALIST` | Chuyên viên |
| `EMPLOYEE` | Nhân viên |
| `INTERN` | Thực tập sinh |

This list is not closed. New positions are added as data rows, not code changes.

### 1.5 Functional Role

Functional roles express **what the user does**, independent of where they sit in the org chart. A user may hold multiple functional roles.

> [!IMPORTANT]
> Do NOT create department-prefixed functional roles (e.g., `KHDN_MANAGER`, `RISK_MANAGER`). Functional roles are generic business responsibilities applied across any org unit. The combination of `orgUnit + functionalRole` creates specificity without hardcoding.

**Functional Role catalog (extensible, data-driven):**

| Code | Responsibility |
|------|---------------|
| `RELATIONSHIP_MANAGER` | Manages customer relationships; primary KHDN pilot role |
| `CREDIT_ANALYST` | Performs credit analysis and financial assessment |
| `CREDIT_REVIEWER` | Reviews credit files prior to approval |
| `CREDIT_APPROVER` | Has authority to approve credit decisions |
| `RISK_REVIEWER` | Reviews risk exposures and policy compliance |
| `COMPLIANCE_OFFICER` | Monitors regulatory and internal compliance |
| `AUDITOR` | Conducts internal audits; subject to INTERNAL_AUDIT restricted group |
| `HR_SPECIALIST` | Manages human resources; subject to HR_SENSITIVE restricted group |
| `SYSTEM_ADMIN` | Manages platform configuration; does NOT inherit business content access |

This list is not closed. New roles are inserted as data rows without code changes.

### 1.6 Access Scope

Access scope defines how far an org unit assignment extends through the hierarchy.

| Scope | Meaning |
|-------|---------|
| `SELF` | Access only within own org unit |
| `ORG_UNIT` | Access to own org unit (same as SELF; explicit label) |
| `SELF_AND_DESCENDANTS` | Own org unit plus all descendant units |
| `EXPLICIT` | Only what is explicitly granted; no inherited scope |
| `BANK_WIDE` | Access across the entire bank (requires special policy + clearance) |

### 1.7 Clearance

Clearance maps to the existing classification levels already in production:

| Clearance | Corresponding Classification |
|-----------|------------------------------|
| `PUBLIC` | Can access: PUBLIC |
| `INTERNAL` | Can access: PUBLIC, INTERNAL |
| `CONFIDENTIAL` | Can access: PUBLIC, INTERNAL, CONFIDENTIAL |
| `RESTRICTED` | Can access: PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED |

> [!IMPORTANT]
> Clearance is **not** derived from system role. An `ADMIN` role does not grant `RESTRICTED` clearance to business documents. System Admin clearance for **system configuration** is separate from document content clearance. A System Admin without explicit `RESTRICTED` clearance is DENIED restricted business documents.

The existing `userClearance()` function in `access-policy.ts` (which derives clearance from EMPLOYEE/MANAGER/ADMIN roles) is the Phase 4 compatibility shim. Phase 5A introduces explicit user-level clearance as a data attribute while the compatibility shim remains during migration.

---

## 2. Authorization Precedence Rules

Authorization is evaluated as a strict ordered chain. The first terminal result (ALLOW or DENY) at any step halts further evaluation. No step is skippable.

```
Step 1.  Authentication required
         → Is the user authenticated with a valid unexpired session?
         → DENY (unauthenticated) if not

Step 2.  Document lifecycle eligibility
         → Document status must be ACTIVE (or explicitly permitted for historical review)
         → Version must be current active (or historical review mode with MANAGER/ADMIN position)
         → Processing state must be INDEX_READY
         → Document must not be past effectiveAt window (or date range explicitly requested)
         → DENY if lifecycle conditions are not met

Step 3.  Explicit deny
         → Is the user in documentPolicy.explicitUserDenies?
         → Is the user's orgUnit, position, or functionalRole in a DENY ACL entry?
         → Is there an active delegation that carries an explicit deny?
         → DENY immediately if any deny matches — DENY overrides all inherited ALLOWs

Step 4.  Restricted group requirements
         → Does the document carry a restrictedGroups requirement?
         → Is the user a member of ALL required restricted groups?
         → DENY if user is missing any required restricted group membership

Step 5.  Classification / Clearance
         → user.clearance >= document.minimumClearance?
         → DENY if clearance is insufficient

Step 6.  Organizational scope
         → Is the user's orgUnit in documentPolicy.allowedOrgUnits?
         → If includeDescendants=true, does the user's orgUnit fall within the
           descendant subtree of an allowed org unit?
         → Does the user's accessScope permit access beyond their own unit?
         → DENY if organizational scope does not cover the document's org access policy

Step 7.  Position policy
         → If documentPolicy.allowedPositions is non-empty:
           → Is the user's position in that list?
           → DENY if position is required but not matched

Step 8.  Functional role policy
         → If documentPolicy.allowedFunctionalRoles is non-empty:
           → Does the user hold at least one of the required functional roles?
           → DENY if functional role is required but not matched

Step 9.  Explicit grants
         → Is the user in documentPolicy.explicitUserGrants?
         → Is the user's orgUnit/position/functionalRole in an ALLOW ACL entry?
         → ALLOW if any explicit grant matches

Step 10. Final authorization decision
         → If all prior steps have not resulted in a terminal DENY:
           → Default: ALLOW for ownerOrgUnit members
           → DENY if no positive condition is satisfied
```

> [!CAUTION]
> **Explicit DENY is absolute.** A user with explicit deny + inherited allow = DENY. No exception path, no override by position or seniority.

> [!CAUTION]
> **Authorization must complete before retrieval.** The authorization result (ALLOW/DENY) must be computed for the user's effective principal against the document scope before any chunk is selected by lexical search, vector search, BGE reranker, or passed to any external LLM or citation builder.

---

## 3. Special Authorization Policies

### 3.1 System Admin Access

System Admin (`SYSTEM_ADMIN` functional role) manages platform configuration, user assignments, and audit infrastructure. System Admin does **not** automatically access:

- RESTRICTED classification business documents
- Documents requiring INTERNAL_AUDIT, HR_SENSITIVE, LEGAL_COMPLIANCE, or BOARD_RESTRICTED group membership
- Documents outside the System Admin's own org unit unless explicitly granted

Access to business content follows the same authorization chain as any other user.

### 3.2 Restricted Groups

Restricted groups are explicit membership-gated access controls. They apply to highly sensitive content categories where normal organizational scope, position, and functional role policies are insufficient.

**Example restricted groups (these are examples — production configuration is data-driven):**

| Group Code | Typical Content |
|------------|----------------|
| `INTERNAL_AUDIT` | Audit plans, audit findings, risk assessments |
| `HR_SENSITIVE` | Personnel files, compensation data, disciplinary records |
| `LEGAL_COMPLIANCE` | Legal opinions, regulatory correspondence, compliance findings |
| `BOARD_RESTRICTED` | Board minutes, strategic decisions, M&A-sensitive materials |

Restricted group membership is independent of org unit, position, or functional role. A `DEPARTMENT_HEAD` in KHDN is denied an `INTERNAL_AUDIT` document unless explicitly added to the `INTERNAL_AUDIT` restricted group.

### 3.3 Organizational Seniority

Seniority (higher `position.level`) does **not** automatically grant access to descendant org unit documents, peer division documents, or restricted content. A CEO-level user sees only what the authorization chain explicitly permits.

### 3.4 Special Policy Units

The following org units **should** use `EXPLICIT` access scope by default (not normal inheritance):

- Internal Audit (`CONTROL_BODY` + `AUDITOR` functional role)
- HR (`HR_SPECIALIST` functional role + `HR_SENSITIVE` restricted group)
- Legal/Compliance (`COMPLIANCE_OFFICER` functional role + `LEGAL_COMPLIANCE` restricted group)
- Board and Control bodies (`BOARD` / `CONTROL_BODY` types + `BOARD_RESTRICTED` group)

These units' documents are not accessible via organizational hierarchy traversal alone.

---

## 4. Temporary Delegation

Delegation allows a user to temporarily grant a portion of their permissions to another user.

```
TemporaryDelegation = {
  id:              uuid
  fromUserId:      uuid           // delegator
  toUserId:        uuid           // delegate (recipient)
  permissionScope: DelegationScope  // what subset of permissions is granted
  validFrom:       timestamp
  validUntil:      timestamp       // expiry is mandatory; no indefinite delegations
  reason:          string
  approvedById:    uuid?           // optional approver (required for RESTRICTED scope)
  status:          "ACTIVE" | "EXPIRED" | "REVOKED"
  revokedAt:       timestamp?
  revokedById:     uuid?
  auditMetadata:   jsonb           // creation IP hash, device hint, etc.
  createdAt:       timestamp
  updatedAt:       timestamp
}
```

**Delegation invariants:**

1. A delegation expires automatically at `validUntil`. No manual action required to deactivate.
2. A delegation **cannot** grant permissions the delegator does not themselves hold (no privilege escalation).
3. An explicit DENY on the delegate still overrides a delegated ALLOW.
4. Restricted group membership is **not** delegatable.
5. `RESTRICTED` clearance delegation requires approval (`approvedById` must be set).
6. All delegation creation, use, expiry, and revocation events are written to audit logs.
7. An expired delegation contributes zero permissions to the authorization chain.

---

## 5. Permission Simulator

The Permission Simulator is an administrative and diagnostic tool that evaluates the authorization chain for a given user + document combination and produces a deterministic, human-readable explanation.

### 5.1 Interface

```
Input:
  userId:     uuid
  documentId: uuid
  asOf:       timestamp?   // defaults to NOW(); allows historical simulation

Output:
  result:     "ALLOW" | "DENY"
  steps:      AuthorizationStep[]
```

### 5.2 Example Output — ALLOW

```
ALLOW
✓ Step 1 — Authenticated: session valid
✓ Step 2 — Lifecycle: ACTIVE, INDEX_READY, within effective date window
✓ Step 3 — No explicit deny found
✓ Step 4 — No restricted group requirement
✓ Step 5 — Clearance CONFIDENTIAL ≥ required INTERNAL
✓ Step 6 — User orgUnit KHDN is in allowedOrgUnits
✓ Step 7 — Position DEPARTMENT_HEAD matches allowedPositions
✓ Step 8 — Functional role CREDIT_REVIEWER matches allowedFunctionalRoles
→ ALLOW (explicit grant / org scope match)
```

### 5.3 Example Output — DENY

```
DENY
✓ Step 1 — Authenticated: session valid
✓ Step 2 — Lifecycle: ACTIVE, INDEX_READY
✓ Step 3 — No explicit deny found
✗ Step 4 — Restricted group: document requires [INTERNAL_AUDIT]
            User is NOT a member of INTERNAL_AUDIT
→ DENY (restricted group requirement not satisfied)
```

### 5.4 Critical Constraint

> [!CAUTION]
> The Permission Simulator **must use the identical authorization engine** as production retrieval. It is forbidden to implement a separate, simplified permission check for the UI. If production logic changes, the simulator automatically reflects the change because they share the same code path.

---

## 6. VietABank Official Organization Skeleton

> [!IMPORTANT]
> The following is the **official VietABank organizational skeleton** as adopted for this project. It represents the bank's governance and operational structure. It is seeded as skeleton data for the bank-wide authorization model.
>
> **KHDN pilot-level internal sub-units, positions, and demo users are SEPARATE** from this skeleton and are documented in Section 7.

### 6.1 Bank Root

```
VietABank  [type: BANK, level: 0]
```

### 6.2 Level 1 — Governance Bodies

```
VietABank
├── Đại hội đồng cổ đông             [GENERAL_ASSEMBLY]
├── Hội đồng quản trị                 [BOARD]
│   ├── Ủy ban Quản lý rủi ro         [COMMITTEE]
│   ├── Ủy ban Nhân sự                [COMMITTEE]
│   └── Văn phòng HĐQT                [OFFICE]
├── Ban Kiểm soát                     [CONTROL_BODY]
│   └── Kiểm toán nội bộ              [DEPARTMENT]
└── Tổng Giám đốc (CEO Office)        [OFFICE]  ← operational root
```

### 6.3 Level 2 — CEO Direct Reports (Advisory & Operational)

```
Tổng Giám đốc
├── Hội đồng ALCO                              [COUNCIL]
├── Hội đồng Rủi ro                            [COUNCIL]
├── Hội đồng Quản lý vốn                       [COUNCIL]
├── Ban Dự án Chiến lược & Quản trị tổng hợp   [OFFICE]
├── Phòng Pháp chế & Giám sát tuân thủ         [DEPARTMENT]
├── Trung tâm Dịch vụ Ngân hàng số             [CENTER]
├── Trung tâm Thẩm định & Phê duyệt tín dụng   [CENTER]
├── Phòng Truyền thông & Phát triển thương hiệu [DEPARTMENT]
├── Khối Khách hàng Doanh nghiệp (KHDN)         [DIVISION]
├── Khối Khách hàng Cá nhân (KHCN)             [DIVISION]
├── Khối Nguồn vốn                             [DIVISION]
├── Khối Ngân hàng Đầu tư                      [DIVISION]
├── Khối Tài chính                             [DIVISION]
├── Khối Quản trị Rủi ro                       [DIVISION]
├── Khối Quản trị Nguồn nhân lực               [DIVISION]
├── Khối Công nghệ Ngân hàng                   [DIVISION]
└── Khối Hỗ trợ & Vận hành                     [DIVISION]
```

> [!NOTE]
> Sub-departments within each Khối beyond the list above are **not documented** in this specification because they are not supported by verified project data. Only KHDN is implemented in depth as the Phase 5 pilot (see Section 7).

---

## 7. KHDN Pilot Structure

> [!IMPORTANT]
> **This section documents the KHDN pilot structure only.** KHDN pilot content — including internal org units, positions, demo users, and document policies — is **project-level implementation data for Phase 5B testing**. It does not represent verified official VietABank sub-department data and must not be presented as such.

### 7.1 KHDN Pilot Org Units (Phase 5B seed data)

```
Khối Khách hàng Doanh nghiệp (KHDN)         [DIVISION]
├── Phòng Quan hệ Khách hàng Doanh nghiệp   [DEPARTMENT]  ← core RM department
├── Phòng Thẩm định Tín dụng KHDN           [DEPARTMENT]  ← credit review
└── Phòng Hỗ trợ Kinh doanh KHDN            [DEPARTMENT]  ← business support
```

These internal units are pilot/demo data for Phase 5B authorization scenario testing.

### 7.2 KHDN Pilot Positions Used in Tests

From the generic position catalog: `DIVISION_HEAD`, `DEPARTMENT_HEAD`, `DEPARTMENT_DEPUTY_HEAD`, `SPECIALIST`, `EMPLOYEE`

### 7.3 KHDN Pilot Functional Roles Used in Tests

From the generic functional role catalog: `RELATIONSHIP_MANAGER`, `CREDIT_ANALYST`, `CREDIT_REVIEWER`, `CREDIT_APPROVER`

### 7.4 KHDN Demo Users (Phase 5B seed, synthetic data only)

Demo users will be seeded in Phase 5B. They are synthetic and must never use production credentials. Each demo user will have:
- Assigned KHDN org unit (at division or department level)
- One or two positions from the generic catalog
- One or more functional roles from the generic catalog
- A clearance level

---

## 8. Phase 5 Data Model (Specification — No Schema Changes in This Phase)

The following tables are specified for Phase 5A implementation. No DDL is executed in this specification phase.

### 8.1 New Tables Required

**`org_units`** — Replaces `departments` for the new model (additive; `departments` persists during migration)
```sql
org_units (
  id            uuid PRIMARY KEY,
  code          text UNIQUE NOT NULL,
  name          text NOT NULL,
  name_en       text,
  type          org_unit_type NOT NULL,  -- enum: OrgUnitType values
  parent_id     uuid REFERENCES org_units(id),
  level         integer NOT NULL DEFAULT 0,
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
)
```

**`positions`** — Organizational position titles
```sql
positions (
  id      uuid PRIMARY KEY,
  code    text UNIQUE NOT NULL,
  name    text NOT NULL,
  name_en text,
  level   integer NOT NULL DEFAULT 0,
  active  boolean NOT NULL DEFAULT true
)
```

**`functional_roles`** — Business responsibility roles
```sql
functional_roles (
  id          uuid PRIMARY KEY,
  code        text UNIQUE NOT NULL,
  name        text NOT NULL,
  name_en     text,
  description text,
  active      boolean NOT NULL DEFAULT true
)
```

**`user_org_assignments`** — User → OrgUnit + Position assignment
```sql
user_org_assignments (
  id           uuid PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES users(id),
  org_unit_id  uuid NOT NULL REFERENCES org_units(id),
  position_id  uuid REFERENCES positions(id),
  clearance    clearance_level NOT NULL DEFAULT 'INTERNAL',
  access_scope access_scope NOT NULL DEFAULT 'ORG_UNIT',
  is_primary   boolean NOT NULL DEFAULT false,
  assigned_at  timestamptz NOT NULL DEFAULT now(),
  assigned_by  uuid REFERENCES users(id),
  UNIQUE (user_id, org_unit_id)
)
```

**`user_functional_roles`** — User → FunctionalRole assignments
```sql
user_functional_roles (
  user_id            uuid NOT NULL REFERENCES users(id),
  functional_role_id uuid NOT NULL REFERENCES functional_roles(id),
  org_unit_id        uuid REFERENCES org_units(id),  -- optional scoping
  assigned_at        timestamptz NOT NULL DEFAULT now(),
  assigned_by        uuid REFERENCES users(id),
  PRIMARY KEY (user_id, functional_role_id, org_unit_id)
)
```

**`restricted_groups`** — Group definitions
```sql
restricted_groups (
  id          uuid PRIMARY KEY,
  code        text UNIQUE NOT NULL,
  name        text NOT NULL,
  description text,
  active      boolean NOT NULL DEFAULT true
)
```

**`user_restricted_group_memberships`** — User → RestrictedGroup membership
```sql
user_restricted_group_memberships (
  user_id            uuid NOT NULL REFERENCES users(id),
  restricted_group_id uuid NOT NULL REFERENCES restricted_groups(id),
  granted_by         uuid NOT NULL REFERENCES users(id),
  granted_at         timestamptz NOT NULL DEFAULT now(),
  expires_at         timestamptz,
  PRIMARY KEY (user_id, restricted_group_id)
)
```

**`document_access_policies`** — Replaces `document_permissions` for the new model
```sql
document_access_policies (
  id                     uuid PRIMARY KEY,
  document_id            uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  owner_org_unit_id      uuid REFERENCES org_units(id),
  minimum_clearance      clearance_level NOT NULL DEFAULT 'INTERNAL',
  include_descendants    boolean NOT NULL DEFAULT false,
  created_by             uuid NOT NULL REFERENCES users(id),
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
)
```

**`document_policy_org_units`** — OrgUnit-level grants/denies on a document policy
```sql
document_policy_org_units (
  policy_id   uuid NOT NULL REFERENCES document_access_policies(id) ON DELETE CASCADE,
  org_unit_id uuid NOT NULL REFERENCES org_units(id),
  effect      permission_effect NOT NULL DEFAULT 'ALLOW',
  PRIMARY KEY (policy_id, org_unit_id)
)
```

**`document_policy_positions`** — Position-level requirements on a document policy
```sql
document_policy_positions (
  policy_id   uuid NOT NULL REFERENCES document_access_policies(id) ON DELETE CASCADE,
  position_id uuid NOT NULL REFERENCES positions(id),
  effect      permission_effect NOT NULL DEFAULT 'ALLOW',
  PRIMARY KEY (policy_id, position_id)
)
```

**`document_policy_functional_roles`** — Functional role requirements on a document policy
```sql
document_policy_functional_roles (
  policy_id          uuid NOT NULL REFERENCES document_access_policies(id) ON DELETE CASCADE,
  functional_role_id uuid NOT NULL REFERENCES functional_roles(id),
  effect             permission_effect NOT NULL DEFAULT 'ALLOW',
  PRIMARY KEY (policy_id, functional_role_id)
)
```

**`document_policy_restricted_groups`** — Restricted group requirements on a document policy
```sql
document_policy_restricted_groups (
  policy_id           uuid NOT NULL REFERENCES document_access_policies(id) ON DELETE CASCADE,
  restricted_group_id uuid NOT NULL REFERENCES restricted_groups(id),
  PRIMARY KEY (policy_id, restricted_group_id)
)
```

**`document_policy_user_overrides`** — Explicit per-user ALLOW/DENY on a document policy
```sql
document_policy_user_overrides (
  policy_id  uuid NOT NULL REFERENCES document_access_policies(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id),
  effect     permission_effect NOT NULL,
  granted_by uuid NOT NULL REFERENCES users(id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (policy_id, user_id)
)
```

**`temporary_delegations`** — Time-bounded permission delegation
```sql
temporary_delegations (
  id               uuid PRIMARY KEY,
  from_user_id     uuid NOT NULL REFERENCES users(id),
  to_user_id       uuid NOT NULL REFERENCES users(id),
  permission_scope jsonb NOT NULL,   -- DelegationScope definition
  valid_from       timestamptz NOT NULL,
  valid_until      timestamptz NOT NULL,
  reason           text NOT NULL,
  approved_by_id   uuid REFERENCES users(id),
  status           delegation_status NOT NULL DEFAULT 'ACTIVE',
  revoked_at       timestamptz,
  revoked_by_id    uuid REFERENCES users(id),
  audit_metadata   jsonb NOT NULL DEFAULT '{}',
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (valid_until > valid_from),
  CHECK (from_user_id != to_user_id)
)
```

### 8.2 New Enum Types Required

```sql
CREATE TYPE org_unit_type AS ENUM (
  'BANK', 'GENERAL_ASSEMBLY', 'BOARD', 'COMMITTEE', 'CONTROL_BODY',
  'COUNCIL', 'DIVISION', 'CENTER', 'DEPARTMENT', 'OFFICE', 'TEAM',
  'BRANCH', 'TRANSACTION_OFFICE'
);

CREATE TYPE clearance_level AS ENUM ('PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED');

CREATE TYPE access_scope AS ENUM (
  'SELF', 'ORG_UNIT', 'SELF_AND_DESCENDANTS', 'EXPLICIT', 'BANK_WIDE'
);

CREATE TYPE delegation_status AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');
```

### 8.3 Migration Strategy — Dual-Read Compatibility

**Phase 4 structures preserved:**

| Phase 4 Structure | Phase 5 Equivalent | Migration Strategy |
|---|---|---|
| `departments` table | `org_units` table | Additive: `departments` persists, `org_units` added alongside |
| `user_departments` junction | `user_org_assignments` | Additive: new table, old table retained |
| `userDepartmentIds` in `AuthenticatedUser` | `orgUnitIds` in `AuthenticatedUserV2` | Compatibility shim reads both |
| `document_permissions` (role/dept/user ACL) | `document_access_policies` + sub-tables | Additive: old table persists for fallback |
| `roleCode` EMPLOYEE/MANAGER/ADMIN | Position + FunctionalRole | Compatibility: existing roles map to position/role during migration |
| `userClearance()` derived from role | Explicit `clearance` in `user_org_assignments` | Shim: `userClearance()` remains; Phase 5A adds direct clearance attribute |

**Dual-read during migration:**

During Phase 5A–5B, the authorization engine will:
1. Attempt authorization using the new Phase 5 engine (org units, positions, functional roles, clearance, access scope)
2. Fall back to the Phase 4 engine (`canUserViewDocument` with role/department ACLs) if the document has no Phase 5 policy
3. Log which engine path was used to the observability system (Langfuse)

This means **no existing documents lose access** during the Phase 5 rollout. Documents without a Phase 5 policy continue to use Phase 4 authorization.

**Removal of Phase 4 fields** (NOT in this specification — deferred to Phase 5 Final Audit):
- `departments` table removal
- `user_departments` table removal
- `userDepartmentIds` field removal from `AuthenticatedUser`
- `document_permissions` table removal

These fields are removed only after the Phase 5 authorization engine is fully validated and all documents have migrated policies.

---

## 9. Authorization Engine v2

The Phase 5 authorization engine (`AuthorizationEngineV2`) is a pure domain function that implements the 10-step authorization chain defined in Section 2.

### 9.1 Interface Contract

```typescript
interface AuthorizationEngineV2 {
  evaluate(
    principal: UserAccessPrincipalV2,
    resource: DocumentAccessPolicyV2,
    options?: { asOf?: Date; mode?: 'production' | 'simulator' }
  ): AuthorizationResult;
}

interface AuthorizationResult {
  decision: 'ALLOW' | 'DENY';
  steps: AuthorizationStep[];  // Full chain trace for audit and simulator
  engineVersion: 2;
}

interface AuthorizationStep {
  step: number;
  label: string;
  outcome: 'PASS' | 'DENY' | 'TERMINAL_ALLOW';
  detail: string;
}
```

### 9.2 BGE / Retrieval Integration

The existing `RetrievalScope` interface (Phase 4) is extended, not replaced:

```typescript
interface RetrievalScopeV2 extends RetrievalScope {
  // Phase 4 fields preserved:
  userId: string;
  roleCodes: string[];
  departmentIds: string[];  // Phase 4 compat — still read during dual-read migration
  activeOnly: true;
  aiProcessingAllowedOnly: true;
  indexReadyOnly: true;
  excludeExpired: true;
  // Phase 5 additions:
  orgUnitIds: string[];
  orgUnitDescendantIds: string[];
  positionCode: string | null;
  functionalRoleCodes: string[];
  clearance: ClearanceLevel;
  accessScope: AccessScope;
  restrictedGroupCodes: string[];
  engineVersion: 2;
}
```

The RAG pipeline consumes `RetrievalScopeV2`. The SQL predicate in `getRetrievableChunksScope` is extended to evaluate org unit membership, clearance, and restricted groups. The BGE reranker receives only chunks that have already passed the full authorization scope check.

### 9.3 New Audit Actions Required

The following audit actions are added in Phase 5A (appended to `auditActionEnum`):

```
AUTHORIZATION_V2_ALLOW
AUTHORIZATION_V2_DENY
DELEGATION_CREATED
DELEGATION_USED
DELEGATION_EXPIRED
DELEGATION_REVOKED
ORG_UNIT_ASSIGNED
POSITION_ASSIGNED
FUNCTIONAL_ROLE_ASSIGNED
RESTRICTED_GROUP_MEMBERSHIP_CHANGED
DOCUMENT_POLICY_CREATED
DOCUMENT_POLICY_UPDATED
PERMISSION_SIMULATOR_RUN
```

---

## 10. Integration Boundary Guarantee

The following boundary guarantee from Phase 4 is **strengthened** in Phase 5, never weakened:

> Authorization must complete before retrieval results are passed to BGE, external LLM, citations, or downstream AI processing. No unauthorized chunk may reach BGE or any external provider.

Phase 5 authorization operates at a coarser pre-filter level (SQL scope building) and a finer per-chunk validation level (policy evaluation per document). Both must pass.

The Langfuse observability layer records:
- `authorization_engine_version` for each retrieval call
- `authorization_duration_ms`
- `authorized_chunk_count` vs `candidate_chunk_count`
- `authorization_deny_reason` when applicable (no document content)

---

## 11. Phase 5 Implementation Blocks Overview

Full roadmap is in `docs/roadmap/phase-5-plan.md`. Summary:

| Block | Name | Key Deliverables |
|-------|------|-----------------|
| **5A** | Authorization Foundation | OrgUnit/Position/FunctionalRole models, AuthorizationEngineV2, dual-read migration, compatibility adapter |
| **5B** | KHDN Pilot | Bank skeleton seed, KHDN pilot seed, KHDN document policies, authorization scenario tests |
| **5C** | Permission Administration | Org tree admin UI, user/position/role assignment UI, document policy editor, Permission Simulator UI |
| **5D** | Enterprise Operations | Delegation management, access review, authorization audit, denied-access analytics |

---

## 12. Security Test Scenarios

Phase 5B delivers the following mandatory test scenarios. Each test is an automated test verifying the `AuthorizationEngineV2.evaluate()` result deterministically.

| # | Scenario | Expected |
|---|----------|----------|
| T01 | KHDN employee → allowed KHDN internal document | ALLOW |
| T02 | KHDN employee → KHDN restricted management document | DENY |
| T03 | KHDN department head → permitted KHDN confidential document | ALLOW |
| T04 | KHDN department head → HR restricted document | DENY (restricted group) |
| T05 | System Admin → restricted business document | DENY (clearance + no explicit grant) |
| T06 | Explicit deny + inherited org-scope allow | DENY (explicit deny wins) |
| T07 | User with INTERNAL clearance → CONFIDENTIAL document | DENY (clearance) |
| T08 | User with correct clearance + wrong functional role | DENY (functional role) |
| T09 | Correct position, wrong org scope | DENY (org scope) |
| T10 | Active valid delegation within scope | ALLOW |
| T11 | Expired delegation | DENY |
| T12 | Delegation exceeding delegator authority attempted | DENY / rejected at creation |
| T13 | Unauthorized chunk count reaching BGE | 0 |
| T14 | Unauthorized chunk count reaching external provider | 0 |
| T15 | User added to INTERNAL_AUDIT group → audit document | ALLOW |
| T16 | User not in INTERNAL_AUDIT → audit document | DENY |
| T17 | BANK_WIDE access scope + CONFIDENTIAL clearance → CONFIDENTIAL document | ALLOW |
| T18 | ORG_UNIT access scope → document from different org unit | DENY |

---

*This document is specification only. No application code, database schema, migrations, tests, or UI has been modified.*
