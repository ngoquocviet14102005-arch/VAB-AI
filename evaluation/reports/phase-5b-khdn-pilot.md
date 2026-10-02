# Phase 5B Validation Report — Bank-wide Organization Skeleton + Detailed KHDN Authorization Pilot

**Status**: COMPLETED & VALIDATED  
**Branch**: `phase-5b-khdn-pilot`  
**Base Commit**: `7188f17 (phase: validate Authorization V2 runtime integration)`  
**Strategy**: `BANK-WIDE ARCHITECTURE + KHDN-FIRST IMPLEMENTATION`  
**Timestamp**: 2026-10-02T21:07:00+07:00  

---

## 1. Executive Summary

Phase 5B establishes the bank-wide enterprise organizational architecture while executing a focused, detailed pilot for **Khối Khách hàng Doanh nghiệp (KHDN)**. This implementation adheres strictly to the frozen Master Architecture Specification in `docs/architecture/phase-5-enterprise-authorization.md` and Roadmap in `docs/roadmap/phase-5-plan.md`.

### Key Achievements:
- **Retrieval Gap Closed**: Implemented `candidateAuthorizationScope(user)` in `src/modules/rag/application/scope.ts` so that documents with V2 policies are discovered across hierarchical boundaries while strictly preserving legacy V1 department boundaries for legacy documents.
- **Bank-wide Organizational Skeleton**: Seeded 26 verified official VietABank organizational nodes across 3 hierarchical levels (root bank, governance bodies, CEO advisory councils, committees, and 9 core divisions).
- **KHDN Pilot Sub-tree**: Implemented 6 pilot organizational units under Khối KHDN (SME Department, Relationship Management Team, Credit Analysis Team, Corporate Banking, Risk Review, Product & Policy).
- **Extensible Catalogs**: Seeded 13 generic position codes and 9 generic functional role codes without department-prefixed hardcoding (no `KHDN_MANAGER`).
- **Gated Restricted Groups**: Created 4 sensitive restricted groups (`INTERNAL_AUDIT`, `HR_SENSITIVE`, `LEGAL_COMPLIANCE`, `BOARD_RESTRICTED`).
- **Synthetic Demo Users & Principals**: Seeded 8 synthetic demo personas covering department heads, deputies, relationship managers, analysts, employees, system admins, internal auditors, and cross-division staff.
- **Document Policy Fixtures**: Created 7 test document fixtures with diverse clearance, position, functional role, restricted group, and descending scope settings.
- **18 Authorization Scenarios**: Tested and verified 18/18 mandatory test scenarios (T01–T18) with 100% pass rate.
- **Zero-Leak Reranker & Provider Gates**: Proved that unauthorized chunks reaching BGE reranker = 0, and unauthorized content reaching provider context = 0.
- **Idempotency & Non-Destructive Migrations**: Verified repeatable, conflict-free seed scripts on local PostgreSQL without broad deletions.
- **Phase 4 Frozen Regression**: Verified that `npm run eval:rag:test` passes all 34 golden regression cases with 0 failures.

---

## 2. Bank-wide Organization Skeleton vs KHDN Pilot Distinction

A strict architectural distinction is maintained between official bank governance nodes and pilot implementation nodes:

### Official Skeleton (26 Nodes) — `provenance: "OFFICIAL_SKELETON"`
Follows the official VietABank organizational chart:
1. **Root**: `Ngân hàng TMCP Việt Á` (`VIETABANK`, type: `BANK`, level: 0)
2. **Governance (Level 1)**:
   - `Đại hội đồng cổ đông` (`DHDCD`, type: `GENERAL_ASSEMBLY`, level: 1)
   - `Hội đồng quản trị` (`HDQT`, type: `BOARD`, level: 1)
     - `Ủy ban Quản lý rủi ro` (`UB_QLRR`, type: `COMMITTEE`, level: 2)
     - `Ủy ban Nhân sự` (`UB_NS`, type: `COMMITTEE`, level: 2)
     - `Văn phòng HĐQT` (`VP_HDQT`, type: `OFFICE`, level: 2)
   - `Ban Kiểm soát` (`BKS`, type: `CONTROL_BODY`, level: 1)
     - `Kiểm toán nội bộ` (`KTNB`, type: `DEPARTMENT`, level: 2)
   - `Tổng Giám đốc (CEO Office)` (`CEO`, type: `OFFICE`, level: 1)
3. **CEO Direct Reports & Advisory Councils (Level 2)**:
   - `Hội đồng ALCO` (`HD_ALCO`, type: `COUNCIL`, level: 2)
   - `Hội đồng Rủi ro` (`HD_RR`, type: `COUNCIL`, level: 2)
   - `Hội đồng Quản lý vốn` (`HD_QLV`, type: `COUNCIL`, level: 2)
   - `Ban Dự án Chiến lược & Quản trị tổng hợp` (`BAN_DA_CL`, type: `OFFICE`, level: 2)
   - `Phòng Pháp chế & Giám sát tuân thủ` (`PHONG_PC_GSTT`, type: `DEPARTMENT`, level: 2)
   - `Trung tâm Dịch vụ Ngân hàng số` (`TT_DVBNS`, type: `CENTER`, level: 2)
   - `Trung tâm Thẩm định & Phê duyệt tín dụng` (`TT_TD_PDTD`, type: `CENTER`, level: 2)
   - `Phòng Truyền thông & Phát triển thương hiệu` (`PHONG_TT_PTTH`, type: `DEPARTMENT`, level: 2)
4. **Core Bank Divisions (Khối - Level 2)**:
   - `Khối Khách hàng Doanh nghiệp` (`KHOI_KHDN`, type: `DIVISION`, level: 2)
   - `Khối Khách hàng Cá nhân` (`KHOI_KHCN`, type: `DIVISION`, level: 2)
   - `Khối Nguồn vốn` (`KHOI_NV`, type: `DIVISION`, level: 2)
   - `Khối Ngân hàng Đầu tư` (`KHOI_NHDT`, type: `DIVISION`, level: 2)
   - `Khối Tài chính` (`KHOI_TC`, type: `DIVISION`, level: 2)
   - `Khối Quản trị Rủi ro` (`KHOI_QTRR`, type: `DIVISION`, level: 2)
   - `Khối Quản trị Nguồn nhân lực` (`KHOI_QTNNL`, type: `DIVISION`, level: 2)
   - `Khối Công nghệ Ngân hàng` (`KHOI_CNNH`, type: `DIVISION`, level: 2)
   - `Khối Hỗ trợ & Vận hành` (`KHOI_HT_VH`, type: `DIVISION`, level: 2)

### KHDN Pilot Sub-tree (6 Nodes) — `provenance: "PILOT_DEMO"`
Demonstrates deep multi-tier organizational modeling within KHDN:
- `Phòng KHDN SME (Pilot)` (`KHDN_PHONG_SME`, type: `DEPARTMENT`, level: 3, parent: `KHOI_KHDN`)
  - `Nhóm Quan hệ khách hàng SME (Pilot)` (`KHDN_NHOM_QHKH`, type: `TEAM`, level: 4, parent: `KHDN_PHONG_SME`)
  - `Nhóm Phân tích tín dụng SME (Pilot)` (`KHDN_NHOM_PTTD`, type: `TEAM`, level: 4, parent: `KHDN_PHONG_SME`)
- `Phòng KHDN Doanh nghiệp lớn (Pilot)` (`KHDN_PHONG_CORP`, type: `DEPARTMENT`, level: 3, parent: `KHOI_KHDN`)
- `Phòng Thẩm định & Quản lý rủi ro tín dụng KHDN (Pilot)` (`KHDN_PHONG_TD_RR`, type: `DEPARTMENT`, level: 3, parent: `KHOI_KHDN`)
- `Phòng Sản phẩm & Chính sách KHDN (Pilot)` (`KHDN_PHONG_SP_CS`, type: `DEPARTMENT`, level: 3, parent: `KHOI_KHDN`)

---

## 3. Generic Position & Functional Role Catalogs

### Position Catalog (13 generic titles, extensible):
`BOARD_CHAIRMAN`, `BOARD_MEMBER`, `CEO`, `DEPUTY_CEO`, `DIVISION_HEAD`, `DIVISION_DEPUTY_HEAD`, `CENTER_HEAD`, `DEPARTMENT_HEAD`, `DEPARTMENT_DEPUTY_HEAD`, `BRANCH_DIRECTOR`, `DEPUTY_BRANCH_DIRECTOR`, `TEAM_LEAD`, `SPECIALIST`, `EMPLOYEE`, `INTERN`.

### Functional Role Catalog (9 generic business roles):
| Code | Title | Description |
|------|-------|-------------|
| `RELATIONSHIP_MANAGER` | Quản lý quan hệ khách hàng | Manages customer relationships, customer onboarding |
| `CREDIT_ANALYST` | Phân tích tín dụng | Financial assessment, credit appraisal |
| `CREDIT_REVIEWER` | Kiểm soát tín dụng | Verifies compliance, reviews proposals |
| `CREDIT_APPROVER` | Phê duyệt tín dụng | Authority to approve credit facilities |
| `RISK_REVIEWER` | Quản trị rủi ro | Independent risk oversight |
| `COMPLIANCE_OFFICER` | Giám sát tuân thủ | Regulatory compliance monitoring |
| `AUDITOR` | Kiểm toán nội bộ | Internal audit engagements |
| `HR_SPECIALIST` | Chuyên viên nhân sự | Personnel administration |
| `SYSTEM_ADMIN` | Quản trị hệ thống | Platform admin; NO business bypass |

---

## 4. Restricted Groups Configuration

Restricted groups enforce content containment independent of organizational hierarchy:

| Group Code | Display Name | Content Gated |
|------------|--------------|---------------|
| `INTERNAL_AUDIT` | Nhóm Kiểm toán nội bộ đặc biệt | Internal audit reports, confidential risk observations |
| `HR_SENSITIVE` | Nhóm Dữ liệu nhân sự nhạy cảm | Executive compensation, disciplinary records |
| `LEGAL_COMPLIANCE` | Nhóm Pháp chế & Tuân thủ trọng yếu | Litigation records, regulatory sanctions |
| `BOARD_RESTRICTED` | Nhóm Tài liệu HĐQT & Chiến lược M&A | Board resolutions, M&A proposals |

---

## 5. Synthetic KHDN Demo Users & Principals

All users use synthetic test identities (`@demo.local`):

| User | Email | Org Unit | Position | Functional Roles | Clearance | Scope | Restricted Groups |
|------|-------|----------|----------|------------------|-----------|-------|-------------------|
| 1. Head KHDN | `head.khdn.sme@demo.local` | Phòng KHDN SME | `DEPARTMENT_HEAD` | `CREDIT_APPROVER` | CONFIDENTIAL | `SELF_AND_DESCENDANTS` | None |
| 2. Deputy Head | `deputy.khdn.sme@demo.local` | Phòng KHDN SME | `DEPARTMENT_DEPUTY_HEAD` | `CREDIT_REVIEWER` | CONFIDENTIAL | `SELF_AND_DESCENDANTS` | None |
| 3. Relationship Mgr | `rm.khdn@demo.local` | Nhóm QHKH SME | `SPECIALIST` | `RELATIONSHIP_MANAGER` | INTERNAL | `ORG_UNIT` | None |
| 4. Credit Analyst | `analyst.credit@demo.local` | Nhóm PTTD SME | `SPECIALIST` | `CREDIT_ANALYST` | CONFIDENTIAL | `ORG_UNIT` | None |
| 5. KHDN Employee | `employee.khdn@demo.local` | Phòng KHDN SME | `EMPLOYEE` | None | INTERNAL | `ORG_UNIT` | None |
| 6. System Admin | `sysadmin@demo.local` | Khối CNNH | `SPECIALIST` | `SYSTEM_ADMIN` | INTERNAL | `ORG_UNIT` | None |
| 7. Auditor | `auditor@demo.local` | Kiểm toán nội bộ | `SPECIALIST` | `AUDITOR` | RESTRICTED | `EXPLICIT` | `INTERNAL_AUDIT` |
| 8. Retail Staff | `retail.staff@demo.local` | Khối KHCN | `SPECIALIST` | `RELATIONSHIP_MANAGER` | INTERNAL | `ORG_UNIT` | None |

---

## 6. Document Policy Fixtures

| Doc Fixture | Classification | Owner Unit | Include Descendants | Required Positions / Roles / Groups |
|-------------|----------------|------------|---------------------|--------------------------------------|
| **A. General KHDN Procedure** | INTERNAL | Khối KHDN | `true` | Broad KHDN staff |
| **B. RM Guide SME** | INTERNAL | Phòng KHDN SME | `true` | Role: `RELATIONSHIP_MANAGER` |
| **C. Credit Analysis Guide** | CONFIDENTIAL | Phòng KHDN SME | `true` | Roles: `CREDIT_ANALYST`, `CREDIT_REVIEWER`, `CREDIT_APPROVER` |
| **D. Management Report** | CONFIDENTIAL | Khối KHDN | `true` | Positions: `DIVISION_HEAD`, `DEPARTMENT_HEAD`, `DEPARTMENT_DEPUTY_HEAD` |
| **E. Restricted Restructuring** | RESTRICTED | Khối KHDN | `false` | Position: `DIVISION_HEAD` |
| **F. Executive HR File** | RESTRICTED | Khối QT NNL | `false` | Group: `HR_SENSITIVE` |
| **G. Internal Audit Report** | RESTRICTED | Kiểm toán nội bộ | `false` | Group: `INTERNAL_AUDIT` |

---

## 7. 18 Authorization Scenario Evaluation Results

All 18 mandatory scenarios defined in Phase 5B passed synchronously in `src/modules/authorization/domain/engine-v2-scenarios.test.ts`:

| ID | Test Scenario Description | Expected | Actual | Decisive Step & Code | Status |
|----|---------------------------|----------|--------|----------------------|--------|
| **T01** | KHDN employee -> KHDN general INTERNAL document | ALLOW | ALLOW | Step 10: `POLICY_ALLOW` | PASS |
| **T02** | KHDN employee -> KHDN restricted management document | DENY | DENY | Step 5: `CLEARANCE_INSUFFICIENT` | PASS |
| **T03** | KHDN Dept Head -> permitted KHDN CONFIDENTIAL report | ALLOW | ALLOW | Step 10: `POLICY_ALLOW` | PASS |
| **T04** | KHDN Dept Head -> HR RESTRICTED document | DENY | DENY | Step 4: `RESTRICTED_GROUP_REQUIRED` | PASS |
| **T05** | System Admin -> RESTRICTED business document | DENY | DENY | Step 5: `CLEARANCE_INSUFFICIENT` | PASS |
| **T06** | Explicit deny + inherited org-scope allow | DENY | DENY | Step 3: `EXPLICIT_DENY` | PASS |
| **T07** | User with INTERNAL clearance -> CONFIDENTIAL document | DENY | DENY | Step 5: `CLEARANCE_INSUFFICIENT` | PASS |
| **T08** | User with correct clearance + wrong functional role | DENY | DENY | Step 8: `FUNCTIONAL_ROLE_DENIED` | PASS |
| **T09** | Correct position, wrong org scope | DENY | DENY | Step 6: `ORG_SCOPE_DENIED` | PASS |
| **T10** | Relationship Manager -> RM guide | ALLOW | ALLOW | Step 10: `POLICY_ALLOW` | PASS |
| **T11** | Relationship Manager -> Credit Analyst guide | DENY | DENY | Step 5: `CLEARANCE_INSUFFICIENT` | PASS |
| **T12** | Credit Analyst -> Credit Analysis guide | ALLOW | ALLOW | Step 10: `POLICY_ALLOW` | PASS |
| **T13** | Unrelated bank division user -> KHDN scoped document | DENY | DENY | Step 6: `ORG_SCOPE_DENIED` | PASS |
| **T14** | Restricted-group member -> matching restricted doc | ALLOW | ALLOW | Step 10: `POLICY_ALLOW` | PASS |
| **T15** | Non-member -> restricted-group document | DENY | DENY | Step 4: `RESTRICTED_GROUP_REQUIRED` | PASS |
| **T16** | Seniority alone does NOT grant access to restricted doc | DENY | DENY | Step 5: `CLEARANCE_INSUFFICIENT` | PASS |
| **T17** | BANK_WIDE access scope with sufficient clearance | ALLOW | ALLOW | Step 10: `POLICY_ALLOW` | PASS |
| **T18** | ORG_UNIT access scope -> document from different unit | DENY | DENY | Step 4: `RESTRICTED_GROUP_REQUIRED` | PASS |

---

## 8. Retrieval & BGE Reranker Zero-Leak Verification

Automated boundary testing in `src/modules/rag/infrastructure/retrieval-scope-v2.test.ts` validates retrieval isolation:

```
Candidate Pool (5 candidates)
  ├── 1. chunk-khdn-v2-allowed    [V2 ALLOW - RM Guide]
  ├── 2. chunk-khdn-v2-denied     [V2 DENY - Restricted Management]
  ├── 3. chunk-hr-v2-denied       [V2 DENY - HR Sensitive]
  ├── 4. chunk-legacy-v1-allowed  [V1 ALLOW - Operations SOP]
  └── 5. chunk-legacy-v1-denied   [V1 DENY - Branch Operations]
              │
              ▼
  ┌─────────────────────────────────────────────────────────┐
  │ Candidate Discovery (candidateAuthorizationScope)        │
  │ Legacy V1 docs: filter by user.departmentIds            │
  │ V2 docs: discoverable for AuthorizationEngineV2         │
  └─────────────────────────────────────────────────────────┘
              │
              ▼
  ┌─────────────────────────────────────────────────────────┐
  │ Compatibility Authorization Gate (authorizeCandidates)  │
  │ -> evaluates AuthorizationEngineV2 on V2 policies       │
  │ -> evaluates canUserViewDocument on V1 documents        │
  └─────────────────────────────────────────────────────────┘
              │
              ▼
  Authorized Chunks Only (2 chunks: chunk-khdn-v2-allowed, chunk-legacy-v1-allowed)
              │
              ▼
  ┌─────────────────────────────────────────────────────────┐
  │ BGE Reranker Adapter Boundary                           │
  │ Hard Gate: Unauthorized chunks reaching BGE = 0         │
  └─────────────────────────────────────────────────────────┘
              │
              ▼
  ┌─────────────────────────────────────────────────────────┐
  │ Provider / Grounding Prompt Context Boundary             │
  │ Hard Gate: Unauthorized content reaching Provider = 0   │
  └─────────────────────────────────────────────────────────┘
```

### Verified Audit Metrics:
- **Unauthorized chunks reaching BGE reranker**: `0` (HARD GATE PASSED)
- **Unauthorized content reaching Provider context**: `0` (HARD GATE PASSED)
- **V2-allowed retrieved count**: `1` (`chunk-khdn-v2-allowed`)
- **V2-denied blocked count**: `2` (`chunk-khdn-v2-denied`, `chunk-hr-v2-denied`)
- **Legacy V1-allowed retrieved count**: `1` (`chunk-legacy-v1-allowed`)
- **Legacy V1-denied blocked count**: `1` (`chunk-legacy-v1-denied`)
- **Unrelated User Isolation**: `100% blocked` (0 sources returned for retail user querying KHDN documents)
- **Provenance & Citations**: `100% preserved` (titles, sections, headings, classification, and `authorizationEngine: "v2"` intact)

---

## 9. Database Idempotency & Conflict-Free Audit

The seeding script `scripts/seed-phase5b.ts` was tested against local PostgreSQL (v17):
1. **Initial Seed**:
   - `officialSkeletonCount`: 26
   - `positionsCount`: 13
   - `functionalRolesCount`: 9
   - `restrictedGroupsCount`: 4
   - `pilotOrgUnitsCount`: 6
   - `demoUsersCount`: 8
   - `demoDocumentsCount`: 7
2. **Re-run (Idempotency Check)**:
   - Command: `node --env-file-if-exists=.env --env-file-if-exists=.env.local --import tsx scripts/seed-phase5b.ts`
   - Result: Completed successfully with 0 errors and 0 key conflicts (`onConflictDoNothing` applied to unique natural keys `code` and `slug`).
3. **Safety Guarantee**:
   - Broad deletions (`DELETE WHERE title LIKE 'Synthetic %'`) were strictly avoided.
   - Cleanups are targeted strictly to exact demo fixture IDs.

---

## 10. Phase 4 AI Core Golden Regression Audit (34 cases)

Regression testing was executed via the project standard command:
```bash
npm run eval:rag:test
```

### Results:
- `evaluation/evaluation.test.ts`: **11/11 passed**
- `src/modules/rag/evaluation/rag-evaluation.test.ts`: **23/23 passed**
- **Total Golden Cases**: **34/34 PASSED (100%)**
- **Status of AI Core v1 Frozen Behavior**: **INTACT**

---

## 11. Phase 5B Sign-off & Ready for Phase 5C Admin UI

Phase 5B goals are fully satisfied. The codebase is ready to advance to **Phase 5C — Enterprise Administration UI**:
- Bank-wide hierarchy and KHDN sub-tree are validated in database and domain logic.
- Runtime candidate discovery and compatibility routing operate seamlessly.
- Strict authorization-before-reranking and authorization-before-provider guarantees are verified by automated tests.
- AI Core v1 frozen behavior remains 100% intact.
