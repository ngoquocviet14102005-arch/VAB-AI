/**
 * Phase 5B — Enterprise Authorization Seed Data & Catalogs
 *
 * Implements:
 * - PART 2: Official VietABank Organization Skeleton (26 official nodes)
 * - PART 3: Project KHDN Pilot Structure (6 pilot/demo nodes under KHDN)
 * - PART 4: Generic Positions Catalog (13 organizational titles)
 * - PART 5: Generic Functional Roles Catalog (9 business responsibilities)
 * - PART 6: Synthetic KHDN Demo Users (8 test/demo users)
 * - PART 7: Synthetic Document Policy Fixtures
 *
 * INVARIANTS:
 * - Provenance is strictly separated: OFFICIAL_SKELETON vs PILOT_DEMO.
 * - Deterministic static UUIDs.
 * - Idempotent, duplicate-resistant (uses onConflictDoNothing).
 * - No destructive broad deletions.
 */

import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import {
  orgUnits,
  positions,
  functionalRoles,
  restrictedGroups,
  users,
  userOrgAssignments,
  userFunctionalRoleAssignments,
  restrictedGroupMemberships,
  documents,
  documentVersions,
  documentChunks,
  documentAccessPolicies,
  documentPolicyOrgUnits,
  documentPolicyPositions,
  documentPolicyFunctionalRoles,
  documentPolicyRestrictedGroups
} from "@/modules/database/schema";
import type {
  ClearanceLevel,
  AccessScope,
  OrgUnitType,
  DocumentAccessPolicyV2,
  UserAccessPrincipalV2,
  OrgUnitNode
} from "../domain/types";

// ──────────────────────────────────────────────────────────────────────────────
// PART 2: Official VietABank Organization Skeleton (OFFICIAL_SKELETON)
// ──────────────────────────────────────────────────────────────────────────────

export interface OrgUnitSeedItem {
  id: string;
  code: string;
  name: string;
  nameEn?: string;
  type: OrgUnitType;
  parentId: string | null;
  level: number;
  active: boolean;
  provenance: "OFFICIAL_SKELETON" | "PILOT_DEMO";
}

export const OFFICIAL_VAB_SKELETON_NODES: OrgUnitSeedItem[] = [
  // Root (Level 0)
  {
    id: "10000000-0000-4000-9000-000000000000",
    code: "VIETABANK",
    name: "Ngân hàng TMCP Việt Á (VietABank)",
    nameEn: "VietA Commercial Joint Stock Bank [OFFICIAL_SKELETON]",
    type: "BANK",
    parentId: null,
    level: 0,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },

  // Level 1 — Governance Bodies
  {
    id: "10000000-0000-4000-9000-000000000001",
    code: "DHDCD",
    name: "Đại hội đồng cổ đông",
    nameEn: "General Assembly of Shareholders [OFFICIAL_SKELETON]",
    type: "GENERAL_ASSEMBLY",
    parentId: "10000000-0000-4000-9000-000000000000",
    level: 1,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000002",
    code: "HDQT",
    name: "Hội đồng quản trị",
    nameEn: "Board of Directors [OFFICIAL_SKELETON]",
    type: "BOARD",
    parentId: "10000000-0000-4000-9000-000000000000",
    level: 1,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000003",
    code: "BKS",
    name: "Ban Kiểm soát",
    nameEn: "Supervisory Board / Control Body [OFFICIAL_SKELETON]",
    type: "CONTROL_BODY",
    parentId: "10000000-0000-4000-9000-000000000000",
    level: 1,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000004",
    code: "TGD",
    name: "Tổng Giám đốc (CEO Office)",
    nameEn: "Chief Executive Officer / Executive Office [OFFICIAL_SKELETON]",
    type: "OFFICE",
    parentId: "10000000-0000-4000-9000-000000000000",
    level: 1,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },

  // Level 2 — Under Hội đồng quản trị (HDQT)
  {
    id: "10000000-0000-4000-9000-000000000010",
    code: "UB_QLRR",
    name: "Ủy ban Quản lý rủi ro",
    nameEn: "Risk Management Committee [OFFICIAL_SKELETON]",
    type: "COMMITTEE",
    parentId: "10000000-0000-4000-9000-000000000002",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000011",
    code: "UB_NS",
    name: "Ủy ban Nhân sự",
    nameEn: "Human Resources Committee [OFFICIAL_SKELETON]",
    type: "COMMITTEE",
    parentId: "10000000-0000-4000-9000-000000000002",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000012",
    code: "VP_HDQT",
    name: "Văn phòng HĐQT",
    nameEn: "Board of Directors Secretariat / Office [OFFICIAL_SKELETON]",
    type: "OFFICE",
    parentId: "10000000-0000-4000-9000-000000000002",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },

  // Level 2 — Under Ban Kiểm soát (BKS)
  {
    id: "10000000-0000-4000-9000-000000000020",
    code: "KTNB",
    name: "Kiểm toán nội bộ",
    nameEn: "Internal Audit Department [OFFICIAL_SKELETON]",
    type: "DEPARTMENT",
    parentId: "10000000-0000-4000-9000-000000000003",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },

  // Level 2 — Under Tổng Giám đốc (CEO Direct Reports)
  {
    id: "10000000-0000-4000-9000-000000000030",
    code: "HD_ALCO",
    name: "Hội đồng ALCO",
    nameEn: "Asset & Liability Committee [OFFICIAL_SKELETON]",
    type: "COUNCIL",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000031",
    code: "HD_RR",
    name: "Hội đồng Rủi ro",
    nameEn: "Risk Committee [OFFICIAL_SKELETON]",
    type: "COUNCIL",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000032",
    code: "HD_QLV",
    name: "Hội đồng Quản lý vốn",
    nameEn: "Capital Management Committee [OFFICIAL_SKELETON]",
    type: "COUNCIL",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000033",
    code: "BAN_DA_CL",
    name: "Ban Dự án Chiến lược & Quản trị tổng hợp",
    nameEn: "Strategic Projects & General Management Board [OFFICIAL_SKELETON]",
    type: "OFFICE",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000034",
    code: "PHONG_PC_GSTT",
    name: "Phòng Pháp chế & Giám sát tuân thủ",
    nameEn: "Legal & Compliance Department [OFFICIAL_SKELETON]",
    type: "DEPARTMENT",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000035",
    code: "TT_DVBNS",
    name: "Trung tâm Dịch vụ Ngân hàng số",
    nameEn: "Digital Banking Center [OFFICIAL_SKELETON]",
    type: "CENTER",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000036",
    code: "TT_TD_PDTD",
    name: "Trung tâm Thẩm định & Phê duyệt tín dụng",
    nameEn: "Credit Underwriting & Approval Center [OFFICIAL_SKELETON]",
    type: "CENTER",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000037",
    code: "PHONG_TT_PTTH",
    name: "Phòng Truyền thông & Phát triển thương hiệu",
    nameEn: "Communications & Branding Department [OFFICIAL_SKELETON]",
    type: "DEPARTMENT",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },

  // 9 Official Divisions (Khối) under Tổng Giám đốc
  {
    id: "10000000-0000-4000-9000-000000000040",
    code: "KHOI_KHDN",
    name: "Khối Khách hàng Doanh nghiệp",
    nameEn: "Corporate Banking Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000041",
    code: "KHOI_KHCN",
    name: "Khối Khách hàng Cá nhân",
    nameEn: "Retail Banking Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000042",
    code: "KHOI_NV",
    name: "Khối Nguồn vốn",
    nameEn: "Treasury & Global Markets Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000043",
    code: "KHOI_NHDT",
    name: "Khối Ngân hàng Đầu tư",
    nameEn: "Investment Banking Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000044",
    code: "KHOI_TC",
    name: "Khối Tài chính",
    nameEn: "Finance Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000045",
    code: "KHOI_QTRR",
    name: "Khối Quản trị Rủi ro",
    nameEn: "Risk Management Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000046",
    code: "KHOI_QTNNL",
    name: "Khối Quản trị Nguồn nhân lực",
    nameEn: "Human Resources Management Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000047",
    code: "KHOI_CNNH",
    name: "Khối Công nghệ Ngân hàng",
    nameEn: "Banking Technology / IT Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  },
  {
    id: "10000000-0000-4000-9000-000000000048",
    code: "KHOI_HT_VH",
    name: "Khối Hỗ trợ & Vận hành",
    nameEn: "Operations & Support Division [OFFICIAL_SKELETON]",
    type: "DIVISION",
    parentId: "10000000-0000-4000-9000-000000000004",
    level: 2,
    active: true,
    provenance: "OFFICIAL_SKELETON"
  }
];

// ──────────────────────────────────────────────────────────────────────────────
// PART 3: Project KHDN Pilot Structure (PILOT_DEMO)
// ──────────────────────────────────────────────────────────────────────────────

export const KHDN_PILOT_NODES: OrgUnitSeedItem[] = [
  // Pilot Department: Phòng KHDN SME
  {
    id: "20000000-0000-4000-9000-000000000100",
    code: "KHDN_PHONG_SME",
    name: "Phòng KHDN SME (Pilot)",
    nameEn: "SME Corporate Banking Department [PILOT_DEMO]",
    type: "DEPARTMENT",
    parentId: "10000000-0000-4000-9000-000000000040", // parent: Khối KHDN
    level: 3,
    active: true,
    provenance: "PILOT_DEMO"
  },
  // Pilot Teams under Phòng KHDN SME
  {
    id: "20000000-0000-4000-9000-000000000101",
    code: "KHDN_NHOM_QHKH",
    name: "Nhóm Quan hệ khách hàng SME (Pilot)",
    nameEn: "SME Relationship Management Team [PILOT_DEMO]",
    type: "TEAM",
    parentId: "20000000-0000-4000-9000-000000000100", // parent: Phòng KHDN SME
    level: 4,
    active: true,
    provenance: "PILOT_DEMO"
  },
  {
    id: "20000000-0000-4000-9000-000000000102",
    code: "KHDN_NHOM_PTTD",
    name: "Nhóm Phân tích tín dụng SME (Pilot)",
    nameEn: "SME Credit Analysis Team [PILOT_DEMO]",
    type: "TEAM",
    parentId: "20000000-0000-4000-9000-000000000100", // parent: Phòng KHDN SME
    level: 4,
    active: true,
    provenance: "PILOT_DEMO"
  },

  // Supporting Pilot Departments under Khối KHDN
  {
    id: "20000000-0000-4000-9000-000000000110",
    code: "KHDN_PHONG_QHKH",
    name: "Phòng Quan hệ Khách hàng Doanh nghiệp (Pilot)",
    nameEn: "Large Corporate Relationship Department [PILOT_DEMO]",
    type: "DEPARTMENT",
    parentId: "10000000-0000-4000-9000-000000000040",
    level: 3,
    active: true,
    provenance: "PILOT_DEMO"
  },
  {
    id: "20000000-0000-4000-9000-000000000111",
    code: "KHDN_PHONG_TDTD",
    name: "Phòng Thẩm định Tín dụng KHDN (Pilot)",
    nameEn: "Corporate Credit Appraisal Department [PILOT_DEMO]",
    type: "DEPARTMENT",
    parentId: "10000000-0000-4000-9000-000000000040",
    level: 3,
    active: true,
    provenance: "PILOT_DEMO"
  },
  {
    id: "20000000-0000-4000-9000-000000000112",
    code: "KHDN_PHONG_HTKD",
    name: "Phòng Hỗ trợ Kinh doanh KHDN (Pilot)",
    nameEn: "Corporate Business Support Department [PILOT_DEMO]",
    type: "DEPARTMENT",
    parentId: "10000000-0000-4000-9000-000000000040",
    level: 3,
    active: true,
    provenance: "PILOT_DEMO"
  }
];

// All org units combined for in-memory context / simulator
export const ALL_SEEDED_ORG_UNITS: OrgUnitNode[] = [
  ...OFFICIAL_VAB_SKELETON_NODES.map((n) => ({
    id: n.id,
    code: n.code,
    type: n.type,
    parentId: n.parentId,
    level: n.level,
    active: n.active
  })),
  ...KHDN_PILOT_NODES.map((n) => ({
    id: n.id,
    code: n.code,
    type: n.type,
    parentId: n.parentId,
    level: n.level,
    active: n.active
  }))
];

// ──────────────────────────────────────────────────────────────────────────────
// PART 4: Generic Positions Catalog
// ──────────────────────────────────────────────────────────────────────────────

export interface PositionSeedItem {
  id: string;
  code: string;
  name: string;
  nameEn: string;
  level: number;
  active: boolean;
}

export const GENERIC_POSITIONS: PositionSeedItem[] = [
  {
    id: "30000000-0000-4000-9000-000000000001",
    code: "CEO",
    name: "Tổng Giám đốc",
    nameEn: "Chief Executive Officer",
    level: 10,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000002",
    code: "DEPUTY_CEO",
    name: "Phó Tổng Giám đốc",
    nameEn: "Deputy Chief Executive Officer",
    level: 9,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000003",
    code: "DIVISION_HEAD",
    name: "Giám đốc Khối",
    nameEn: "Head of Division",
    level: 8,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000004",
    code: "DIVISION_DEPUTY_HEAD",
    name: "Phó Giám đốc Khối",
    nameEn: "Deputy Head of Division",
    level: 7,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000005",
    code: "CENTER_HEAD",
    name: "Giám đốc Trung tâm",
    nameEn: "Head of Center",
    level: 6,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000006",
    code: "DEPARTMENT_HEAD",
    name: "Trưởng phòng",
    nameEn: "Head of Department",
    level: 5,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000007",
    code: "DEPARTMENT_DEPUTY_HEAD",
    name: "Phó Trưởng phòng",
    nameEn: "Deputy Head of Department",
    level: 4,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000008",
    code: "BRANCH_DIRECTOR",
    name: "Giám đốc Chi nhánh",
    nameEn: "Branch Director",
    level: 5,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000009",
    code: "DEPUTY_BRANCH_DIRECTOR",
    name: "Phó Giám đốc Chi nhánh",
    nameEn: "Deputy Branch Director",
    level: 4,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000010",
    code: "TEAM_LEAD",
    name: "Trưởng nhóm",
    nameEn: "Team Leader",
    level: 3,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000011",
    code: "SPECIALIST",
    name: "Chuyên viên",
    nameEn: "Specialist",
    level: 2,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000012",
    code: "EMPLOYEE",
    name: "Nhân viên",
    nameEn: "Staff / Employee",
    level: 1,
    active: true
  },
  {
    id: "30000000-0000-4000-9000-000000000013",
    code: "INTERN",
    name: "Thực tập sinh",
    nameEn: "Intern",
    level: 0,
    active: true
  }
];

// ──────────────────────────────────────────────────────────────────────────────
// PART 5: Generic Functional Roles Catalog
// ──────────────────────────────────────────────────────────────────────────────

export interface FunctionalRoleSeedItem {
  id: string;
  code: string;
  name: string;
  nameEn: string;
  description: string;
  active: boolean;
}

export const GENERIC_FUNCTIONAL_ROLES: FunctionalRoleSeedItem[] = [
  {
    id: "40000000-0000-4000-9000-000000000001",
    code: "RELATIONSHIP_MANAGER",
    name: "Quản lý quan hệ khách hàng",
    nameEn: "Relationship Manager",
    description: "Manages customer relationships, loan proposals, and customer onboarding",
    active: true
  },
  {
    id: "40000000-0000-4000-9000-000000000002",
    code: "CREDIT_ANALYST",
    name: "Phân tích tín dụng",
    nameEn: "Credit Analyst",
    description:
      "Performs credit assessment, financial statement analysis, and collateral valuation",
    active: true
  },
  {
    id: "40000000-0000-4000-9000-000000000003",
    code: "CREDIT_REVIEWER",
    name: "Kiểm soát tín dụng",
    nameEn: "Credit Reviewer",
    description: "Reviews credit files, verifies policy compliance, and endorses proposals",
    active: true
  },
  {
    id: "40000000-0000-4000-9000-000000000004",
    code: "CREDIT_APPROVER",
    name: "Phê duyệt tín dụng",
    nameEn: "Credit Approver",
    description:
      "Has formal authority to approve or reject credit limits within delegated authority",
    active: true
  },
  {
    id: "40000000-0000-4000-9000-000000000005",
    code: "RISK_REVIEWER",
    name: "Quản trị rủi ro",
    nameEn: "Risk Reviewer",
    description: "Independent risk oversight, risk appetite validation, and early warning review",
    active: true
  },
  {
    id: "40000000-0000-4000-9000-000000000006",
    code: "COMPLIANCE_OFFICER",
    name: "Giám sát tuân thủ",
    nameEn: "Compliance Officer",
    description: "Monitors regulatory, anti-money laundering, and internal procedural compliance",
    active: true
  },
  {
    id: "40000000-0000-4000-9000-000000000007",
    code: "AUDITOR",
    name: "Kiểm toán nội bộ",
    nameEn: "Internal Auditor",
    description: "Performs independent internal audit engagements across bank entities",
    active: true
  },
  {
    id: "40000000-0000-4000-9000-000000000008",
    code: "HR_SPECIALIST",
    name: "Chuyên viên nhân sự",
    nameEn: "Human Resources Specialist",
    description: "Administers personnel files, compensation, and confidential HR operations",
    active: true
  },
  {
    id: "40000000-0000-4000-9000-000000000009",
    code: "SYSTEM_ADMIN",
    name: "Quản trị hệ thống",
    nameEn: "System Administrator",
    description:
      "Technical configuration and infrastructure maintenance; NO business content bypass",
    active: true
  }
];

// ──────────────────────────────────────────────────────────────────────────────
// Restricted Groups
// ──────────────────────────────────────────────────────────────────────────────

export interface RestrictedGroupSeedItem {
  id: string;
  code: string;
  name: string;
  description: string;
  active: boolean;
}

export const RESTRICTED_GROUPS: RestrictedGroupSeedItem[] = [
  {
    id: "50000000-0000-4000-9000-000000000001",
    code: "INTERNAL_AUDIT",
    name: "Nhóm Kiểm toán nội bộ đặc biệt",
    description: "Gated access to internal audit plans, reports, findings, and remediation tracks",
    active: true
  },
  {
    id: "50000000-0000-4000-9000-000000000002",
    code: "HR_SENSITIVE",
    name: "Nhóm Dữ liệu nhân sự nhạy cảm",
    description:
      "Gated access to executive compensation, disciplinary records, and personnel reviews",
    active: true
  },
  {
    id: "50000000-0000-4000-9000-000000000003",
    code: "LEGAL_COMPLIANCE",
    name: "Nhóm Pháp chế & Tuân thủ trọng yếu",
    description: "Gated access to regulatory litigation, dispute files, and regulatory warnings",
    active: true
  },
  {
    id: "50000000-0000-4000-9000-000000000004",
    code: "BOARD_RESTRICTED",
    name: "Nhóm Tài liệu HĐQT & Chiến lược M&A",
    description: "Gated access to board resolutions, executive restructuring, and M&A proposals",
    active: true
  }
];

// ──────────────────────────────────────────────────────────────────────────────
// PART 6: Synthetic KHDN Demo Users
// ──────────────────────────────────────────────────────────────────────────────

export interface DemoUserSeedItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  orgUnitId: string;
  positionCode: string;
  functionalRoleCodes: string[];
  clearance: ClearanceLevel;
  accessScope: AccessScope;
  restrictedGroupCodes?: string[];
  provenance: "PILOT_DEMO";
}

export const KHDN_DEMO_USERS: DemoUserSeedItem[] = [
  // 1. KHDN Department Head
  {
    id: "60000000-0000-4000-9000-000000000001",
    email: "head.khdn.sme@demo.local",
    firstName: "Hùng",
    lastName: "Nguyễn Văn",
    orgUnitId: "20000000-0000-4000-9000-000000000100", // Phòng KHDN SME
    positionCode: "DEPARTMENT_HEAD",
    functionalRoleCodes: ["CREDIT_APPROVER"],
    clearance: "CONFIDENTIAL",
    accessScope: "SELF_AND_DESCENDANTS",
    provenance: "PILOT_DEMO"
  },

  // 2. KHDN Deputy Head
  {
    id: "60000000-0000-4000-9000-000000000002",
    email: "deputy.khdn.sme@demo.local",
    firstName: "Mai",
    lastName: "Trần Thị",
    orgUnitId: "20000000-0000-4000-9000-000000000100", // Phòng KHDN SME
    positionCode: "DEPARTMENT_DEPUTY_HEAD",
    functionalRoleCodes: ["CREDIT_REVIEWER"],
    clearance: "CONFIDENTIAL",
    accessScope: "SELF_AND_DESCENDANTS",
    provenance: "PILOT_DEMO"
  },

  // 3. Relationship Manager (RM Team)
  {
    id: "60000000-0000-4000-9000-000000000003",
    email: "rm.khdn@demo.local",
    firstName: "Nam",
    lastName: "Lê Hoàng",
    orgUnitId: "20000000-0000-4000-9000-000000000101", // Nhóm QHKH SME
    positionCode: "SPECIALIST",
    functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
    clearance: "INTERNAL",
    accessScope: "ORG_UNIT",
    provenance: "PILOT_DEMO"
  },

  // 4. Credit Analyst (Credit Analysis Team)
  {
    id: "60000000-0000-4000-9000-000000000004",
    email: "analyst.credit@demo.local",
    firstName: "Tuấn",
    lastName: "Phạm Minh",
    orgUnitId: "20000000-0000-4000-9000-000000000102", // Nhóm PTTD SME
    positionCode: "SPECIALIST",
    functionalRoleCodes: ["CREDIT_ANALYST"],
    clearance: "CONFIDENTIAL",
    accessScope: "ORG_UNIT",
    provenance: "PILOT_DEMO"
  },

  // 5. General KHDN Employee
  {
    id: "60000000-0000-4000-9000-000000000005",
    email: "employee.khdn@demo.local",
    firstName: "Hà",
    lastName: "Đỗ Thu",
    orgUnitId: "20000000-0000-4000-9000-000000000100", // Phòng KHDN SME
    positionCode: "EMPLOYEE",
    functionalRoleCodes: [],
    clearance: "INTERNAL",
    accessScope: "ORG_UNIT",
    provenance: "PILOT_DEMO"
  },

  // 6. System Administrator Test User
  {
    id: "60000000-0000-4000-9000-000000000006",
    email: "sysadmin@demo.local",
    firstName: "Admin",
    lastName: "Hệ Thống",
    orgUnitId: "10000000-0000-4000-9000-000000000047", // Khối CNNH
    positionCode: "SPECIALIST",
    functionalRoleCodes: ["SYSTEM_ADMIN"],
    clearance: "INTERNAL",
    accessScope: "ORG_UNIT",
    provenance: "PILOT_DEMO"
  },

  // 7. Internal Auditor (member of INTERNAL_AUDIT restricted group)
  {
    id: "60000000-0000-4000-9000-000000000007",
    email: "auditor@demo.local",
    firstName: "Toán",
    lastName: "Vũ Kiểm",
    orgUnitId: "10000000-0000-4000-9000-000000000020", // Kiểm toán nội bộ
    positionCode: "SPECIALIST",
    functionalRoleCodes: ["AUDITOR"],
    clearance: "RESTRICTED",
    accessScope: "EXPLICIT",
    restrictedGroupCodes: ["INTERNAL_AUDIT"],
    provenance: "PILOT_DEMO"
  },

  // 8. Unrelated Division Employee (Khối KHCN - Retail)
  {
    id: "60000000-0000-4000-9000-000000000008",
    email: "retail.staff@demo.local",
    firstName: "Lẻ",
    lastName: "Bùi Khách",
    orgUnitId: "10000000-0000-4000-9000-000000000041", // Khối KHCN
    positionCode: "SPECIALIST",
    functionalRoleCodes: ["RELATIONSHIP_MANAGER"],
    clearance: "INTERNAL",
    accessScope: "ORG_UNIT",
    provenance: "PILOT_DEMO"
  }
];

// Helper to convert DemoUserSeedItem to UserAccessPrincipalV2
export function buildPrincipalFromDemoUser(user: DemoUserSeedItem): UserAccessPrincipalV2 {
  return {
    userId: user.id,
    orgAssignments: [
      {
        orgUnitId: user.orgUnitId,
        positionCode: user.positionCode,
        clearance: user.clearance,
        accessScope: user.accessScope,
        isPrimary: true
      }
    ],
    functionalRoleCodes: user.functionalRoleCodes,
    restrictedGroupCodes: user.restrictedGroupCodes ?? [],
    effectiveClearance: user.clearance,
    engineVersion: "v2"
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// PART 7: Synthetic Document Policy Pilot Fixtures
// ──────────────────────────────────────────────────────────────────────────────

export interface DocumentPolicyFixture {
  docId: string;
  versionId: string;
  chunkId: string;
  slug: string;
  title: string;
  content: string;
  classification: ClearanceLevel;
  ownerOrgUnitId: string;
  policy: DocumentAccessPolicyV2;
}

export const KHDN_DOCUMENT_FIXTURES: DocumentPolicyFixture[] = [
  // A. KHDN General Procedure (INTERNAL, owner: Khối KHDN, includeDescendants: true)
  {
    docId: "80000000-0000-4000-9000-000000000001",
    versionId: "80000000-0000-4000-9000-000000000101",
    chunkId: "80000000-0000-4000-9000-000000000201",
    slug: "quy-trinh-van-hanh-chung-khdn-pilot",
    title: "Quy trình vận hành chung Khách hàng Doanh nghiệp (KHDN)",
    content:
      "Tài liệu hướng dẫn quy trình vận hành chung áp dụng cho toàn bộ cán bộ nhân viên thuộc Khối Khách hàng Doanh nghiệp VietABank.",
    classification: "INTERNAL",
    ownerOrgUnitId: "10000000-0000-4000-9000-000000000040", // Khối KHDN
    policy: {
      policyId: "90000000-0000-4000-9000-000000000001",
      documentId: "80000000-0000-4000-9000-000000000001",
      ownerOrgUnitId: "10000000-0000-4000-9000-000000000040",
      minimumClearance: "INTERNAL",
      includeDescendants: true,
      allowedOrgUnitIds: ["10000000-0000-4000-9000-000000000040"],
      deniedOrgUnitIds: [],
      allowedPositionCodes: [],
      allowedFunctionalRoleCodes: [],
      requiredRestrictedGroupCodes: [],
      explicitUserGrants: [],
      explicitUserDenies: []
    }
  },

  // B. SME Relationship Management Guide (INTERNAL, functionalRole: RELATIONSHIP_MANAGER)
  {
    docId: "80000000-0000-4000-9000-000000000002",
    versionId: "80000000-0000-4000-9000-000000000102",
    chunkId: "80000000-0000-4000-9000-000000000202",
    slug: "so-tay-nghiep-vu-qhkh-sme-pilot",
    title: "Sổ tay nghiệp vụ Quan hệ Khách hàng Doanh nghiệp SME",
    content:
      "Hướng dẫn chuyên biệt về quản lý danh mục và tiếp thị khách hàng SME dành riêng cho chuyên viên Quan hệ khách hàng.",
    classification: "INTERNAL",
    ownerOrgUnitId: "20000000-0000-4000-9000-000000000100", // Phòng KHDN SME
    policy: {
      policyId: "90000000-0000-4000-9000-000000000002",
      documentId: "80000000-0000-4000-9000-000000000002",
      ownerOrgUnitId: "20000000-0000-4000-9000-000000000100",
      minimumClearance: "INTERNAL",
      includeDescendants: true,
      allowedOrgUnitIds: ["20000000-0000-4000-9000-000000000100"],
      deniedOrgUnitIds: [],
      allowedPositionCodes: [],
      allowedFunctionalRoleCodes: ["RELATIONSHIP_MANAGER"],
      requiredRestrictedGroupCodes: [],
      explicitUserGrants: [],
      explicitUserDenies: []
    }
  },

  // C. SME Credit Analysis Guide (CONFIDENTIAL, roles: CREDIT_ANALYST, CREDIT_REVIEWER, CREDIT_APPROVER)
  {
    docId: "80000000-0000-4000-9000-000000000003",
    versionId: "80000000-0000-4000-9000-000000000103",
    chunkId: "80000000-0000-4000-9000-000000000203",
    slug: "huong-dan-tham-dinh-tin-dung-sme-pilot",
    title: "Hướng dẫn thẩm định và phân tích tín dụng KHDN SME",
    content:
      "Tài liệu mật quy định các chỉ số tài chính, phương pháp chiết khấu dòng tiền và xếp hạng tín dụng nội bộ doanh nghiệp SME.",
    classification: "CONFIDENTIAL",
    ownerOrgUnitId: "20000000-0000-4000-9000-000000000100",
    policy: {
      policyId: "90000000-0000-4000-9000-000000000003",
      documentId: "80000000-0000-4000-9000-000000000003",
      ownerOrgUnitId: "20000000-0000-4000-9000-000000000100",
      minimumClearance: "CONFIDENTIAL",
      includeDescendants: true,
      allowedOrgUnitIds: ["20000000-0000-4000-9000-000000000100"],
      deniedOrgUnitIds: [],
      allowedPositionCodes: [],
      allowedFunctionalRoleCodes: ["CREDIT_ANALYST", "CREDIT_REVIEWER", "CREDIT_APPROVER"],
      requiredRestrictedGroupCodes: [],
      explicitUserGrants: [],
      explicitUserDenies: []
    }
  },

  // D. KHDN Management Report (CONFIDENTIAL, positions: DEPARTMENT_HEAD, DEPARTMENT_DEPUTY_HEAD, DIVISION_HEAD)
  {
    docId: "80000000-0000-4000-9000-000000000004",
    versionId: "80000000-0000-4000-9000-000000000104",
    chunkId: "80000000-0000-4000-9000-000000000204",
    slug: "bao-cao-quan-tri-dinh-ky-khdn-pilot",
    title: "Báo cáo quản trị định kỳ Khối Khách hàng Doanh nghiệp",
    content:
      "Báo cáo mật về tăng trưởng dư nợ tín dụng doanh nghiệp, nợ xấu nhóm 2-5 và hiệu quả biên lãi thuần theo từng chi nhánh.",
    classification: "CONFIDENTIAL",
    ownerOrgUnitId: "10000000-0000-4000-9000-000000000040",
    policy: {
      policyId: "90000000-0000-4000-9000-000000000004",
      documentId: "80000000-0000-4000-9000-000000000004",
      ownerOrgUnitId: "10000000-0000-4000-9000-000000000040",
      minimumClearance: "CONFIDENTIAL",
      includeDescendants: true,
      allowedOrgUnitIds: ["10000000-0000-4000-9000-000000000040"],
      deniedOrgUnitIds: [],
      allowedPositionCodes: ["DIVISION_HEAD", "DEPARTMENT_HEAD", "DEPARTMENT_DEPUTY_HEAD"],
      allowedFunctionalRoleCodes: [],
      requiredRestrictedGroupCodes: [],
      explicitUserGrants: [],
      explicitUserDenies: []
    }
  },

  // E. KHDN Restricted Management Document (RESTRICTED, positions: DIVISION_HEAD only)
  {
    docId: "80000000-0000-4000-9000-000000000005",
    versionId: "80000000-0000-4000-9000-000000000105",
    chunkId: "80000000-0000-4000-9000-000000000205",
    slug: "phuong-an-tai-cau-truc-tin-dung-dac-biet-pilot",
    title: "Phương án tái cấu trúc hạn mức tín dụng đặc biệt KHDN",
    content:
      "Tài liệu tuyệt mật về kế hoạch xử lý nợ có vấn đề của các tập đoàn khách hàng doanh nghiệp lớn năm 2026.",
    classification: "RESTRICTED",
    ownerOrgUnitId: "10000000-0000-4000-9000-000000000040",
    policy: {
      policyId: "90000000-0000-4000-9000-000000000005",
      documentId: "80000000-0000-4000-9000-000000000005",
      ownerOrgUnitId: "10000000-0000-4000-9000-000000000040",
      minimumClearance: "RESTRICTED",
      includeDescendants: false,
      allowedOrgUnitIds: ["10000000-0000-4000-9000-000000000040"],
      deniedOrgUnitIds: [],
      allowedPositionCodes: ["DIVISION_HEAD"],
      allowedFunctionalRoleCodes: [],
      requiredRestrictedGroupCodes: [],
      explicitUserGrants: [],
      explicitUserDenies: []
    }
  },

  // F. HR Restricted Document (RESTRICTED, requiredRestrictedGroup: HR_SENSITIVE)
  {
    docId: "80000000-0000-4000-9000-000000000006",
    versionId: "80000000-0000-4000-9000-000000000106",
    chunkId: "80000000-0000-4000-9000-000000000206",
    slug: "ho-so-danh-gia-nhan-su-cap-cao-pilot",
    title: "Hồ sơ đánh giá nhân sự và quy hoạch cán bộ cấp cao",
    content:
      "Tài liệu bảo mật nhân sự chứa bảng lương, đánh giá hiệu suất điều hành và danh sách nhân sự quy hoạch lãnh đạo.",
    classification: "RESTRICTED",
    ownerOrgUnitId: "10000000-0000-4000-9000-000000000046", // Khối QT NNL
    policy: {
      policyId: "90000000-0000-4000-9000-000000000006",
      documentId: "80000000-0000-4000-9000-000000000006",
      ownerOrgUnitId: "10000000-0000-4000-9000-000000000046",
      minimumClearance: "RESTRICTED",
      includeDescendants: false,
      allowedOrgUnitIds: [],
      deniedOrgUnitIds: [],
      allowedPositionCodes: [],
      allowedFunctionalRoleCodes: [],
      requiredRestrictedGroupCodes: ["HR_SENSITIVE"],
      explicitUserGrants: [],
      explicitUserDenies: []
    }
  },

  // G. Internal Audit Restricted Document (RESTRICTED, requiredRestrictedGroup: INTERNAL_AUDIT)
  {
    docId: "80000000-0000-4000-9000-000000000007",
    versionId: "80000000-0000-4000-9000-000000000107",
    chunkId: "80000000-0000-4000-9000-000000000207",
    slug: "bao-cao-kiem-toan-noi-bo-chuyen-de-tin-dung-pilot",
    title: "Báo cáo kiểm toán nội bộ chuyên đề rủi ro tín dụng doanh nghiệp",
    content:
      "Báo cáo kiểm toán độc lập về các sai phạm phát hiện tại các chi nhánh trong quá trình cấp tín dụng khách hàng doanh nghiệp.",
    classification: "RESTRICTED",
    ownerOrgUnitId: "10000000-0000-4000-9000-000000000020", // KTNB
    policy: {
      policyId: "90000000-0000-4000-9000-000000000007",
      documentId: "80000000-0000-4000-9000-000000000007",
      ownerOrgUnitId: "10000000-0000-4000-9000-000000000020",
      minimumClearance: "RESTRICTED",
      includeDescendants: false,
      allowedOrgUnitIds: [],
      deniedOrgUnitIds: [],
      allowedPositionCodes: [],
      allowedFunctionalRoleCodes: [],
      requiredRestrictedGroupCodes: ["INTERNAL_AUDIT"],
      explicitUserGrants: [],
      explicitUserDenies: []
    }
  }
];

// ──────────────────────────────────────────────────────────────────────────────
// SEED EXECUTION FUNCTIONS (Deterministic & Idempotent)
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Seeds the official VietABank organizational skeleton (26 official nodes).
 * Idempotent: uses onConflictDoNothing on code unique constraint.
 */
export async function seedOfficialVabOrgSkeleton(
  db: PostgresJsDatabase<Record<string, unknown>>
): Promise<number> {
  const values = OFFICIAL_VAB_SKELETON_NODES.map((item) => ({
    id: item.id,
    code: item.code,
    name: item.name,
    nameEn: item.nameEn,
    type: item.type,
    parentId: item.parentId,
    level: item.level,
    active: item.active
  }));

  await db.insert(orgUnits).values(values).onConflictDoNothing();
  return values.length;
}

/**
 * Seeds generic organizational positions catalog (13 titles).
 */
export async function seedPositions(
  db: PostgresJsDatabase<Record<string, unknown>>
): Promise<number> {
  await db.insert(positions).values(GENERIC_POSITIONS).onConflictDoNothing();
  return GENERIC_POSITIONS.length;
}

/**
 * Seeds generic business functional roles catalog (9 roles).
 */
export async function seedFunctionalRoles(
  db: PostgresJsDatabase<Record<string, unknown>>
): Promise<number> {
  await db.insert(functionalRoles).values(GENERIC_FUNCTIONAL_ROLES).onConflictDoNothing();
  return GENERIC_FUNCTIONAL_ROLES.length;
}

/**
 * Seeds restricted groups (4 groups).
 */
export async function seedRestrictedGroups(
  db: PostgresJsDatabase<Record<string, unknown>>
): Promise<number> {
  await db.insert(restrictedGroups).values(RESTRICTED_GROUPS).onConflictDoNothing();
  return RESTRICTED_GROUPS.length;
}

/**
 * Seeds the KHDN pilot structure, demo users, and demo document access policies.
 */
export async function seedKhdnPilot(db: PostgresJsDatabase<Record<string, unknown>>): Promise<{
  pilotOrgUnitsCount: number;
  demoUsersCount: number;
  demoDocumentsCount: number;
}> {
  // 1. Seed KHDN pilot org units (6 nodes)
  const pilotOrgValues = KHDN_PILOT_NODES.map((item) => ({
    id: item.id,
    code: item.code,
    name: item.name,
    nameEn: item.nameEn,
    type: item.type,
    parentId: item.parentId,
    level: item.level,
    active: item.active
  }));
  await db.insert(orgUnits).values(pilotOrgValues).onConflictDoNothing();

  // 2. Fetch positions, roles, and groups by code for FK resolution
  const [posRows, roleRows, groupRows] = await Promise.all([
    db.select().from(positions),
    db.select().from(functionalRoles),
    db.select().from(restrictedGroups)
  ]);
  const posByCode = new Map(posRows.map((r) => [r.code, r.id]));
  const roleByCode = new Map(roleRows.map((r) => [r.code, r.id]));
  const groupByCode = new Map(groupRows.map((r) => [r.code, r.id]));

  // 3. Seed demo users (8 users)
  for (const user of KHDN_DEMO_USERS) {
    await db
      .insert(users)
      .values({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        active: true
      })
      .onConflictDoNothing();

    const positionId = posByCode.get(user.positionCode);
    await db
      .insert(userOrgAssignments)
      .values({
        id: `70000000-0000-4000-9000-${user.id.slice(-12)}`,
        userId: user.id,
        orgUnitId: user.orgUnitId,
        positionId: positionId ?? null,
        clearance: user.clearance,
        accessScope: user.accessScope,
        isPrimary: true
      })
      .onConflictDoNothing();

    // Functional roles
    for (const rCode of user.functionalRoleCodes) {
      const fRoleId = roleByCode.get(rCode);
      if (fRoleId) {
        const roleOrdinal = GENERIC_FUNCTIONAL_ROLES.findIndex((role) => role.code === rCode) + 1;
        await db
          .insert(userFunctionalRoleAssignments)
          .values({
            id: `71000000-0000-4000-9000-${user.id.slice(-6)}${String(roleOrdinal).padStart(6, "0")}`,
            userId: user.id,
            functionalRoleId: fRoleId,
            orgUnitId: user.orgUnitId
          })
          .onConflictDoNothing();
      }
    }

    // Restricted group memberships
    if (user.restrictedGroupCodes) {
      for (const gCode of user.restrictedGroupCodes) {
        const gId = groupByCode.get(gCode);
        if (gId) {
          await db
            .insert(restrictedGroupMemberships)
            .values({
              userId: user.id,
              restrictedGroupId: gId,
              grantedById: user.id
            })
            .onConflictDoNothing();
        }
      }
    }
  }

  // 4. Seed demo documents and V2 access policies (7 documents)
  for (const fixture of KHDN_DOCUMENT_FIXTURES) {
    // Document
    await db
      .insert(documents)
      .values({
        id: fixture.docId,
        slug: fixture.slug,
        title: fixture.title,
        type: "INTERNAL_POLICY",
        status: "ACTIVE",
        classification: fixture.classification,
        ownerId: KHDN_DEMO_USERS[0].id, // owned by KHDN dept head
        aiProcessingAllowed: true,
        externalAiProcessingAllowed: true
      })
      .onConflictDoNothing();

    // Document Version
    await db
      .insert(documentVersions)
      .values({
        id: fixture.versionId,
        documentId: fixture.docId,
        version: 1,
        status: "ACTIVE",
        processingStatus: "INDEX_READY",
        storageKey: `documents/${fixture.slug}/v1.pdf`,
        sourceFileName: `${fixture.slug}.pdf`,
        mimeType: "application/pdf",
        byteSize: 10240,
        checksumSha256: `sha256-synthetic-${fixture.slug}`,
        createdById: KHDN_DEMO_USERS[0].id
      })
      .onConflictDoNothing();

    // Document Chunk
    await db
      .insert(documentChunks)
      .values({
        id: fixture.chunkId,
        documentId: fixture.docId,
        documentVersionId: fixture.versionId,
        ordinal: 0,
        content: fixture.content,
        classification: fixture.classification,
        documentStatus: "ACTIVE",
        documentType: "INTERNAL_POLICY",
        version: 1,
        embeddingStatus: "PENDING"
      })
      .onConflictDoNothing();

    // Document Access Policy
    await db
      .insert(documentAccessPolicies)
      .values({
        id: fixture.policy.policyId,
        documentId: fixture.docId,
        ownerOrgUnitId: fixture.policy.ownerOrgUnitId,
        minimumClearance: fixture.policy.minimumClearance,
        includeDescendants: fixture.policy.includeDescendants,
        createdById: KHDN_DEMO_USERS[0].id
      })
      .onConflictDoNothing();

    // Sub-policy: Allowed Org Units
    for (const orgId of fixture.policy.allowedOrgUnitIds) {
      await db
        .insert(documentPolicyOrgUnits)
        .values({
          policyId: fixture.policy.policyId,
          orgUnitId: orgId,
          effect: "ALLOW"
        })
        .onConflictDoNothing();
    }

    // Sub-policy: Allowed Positions
    for (const pCode of fixture.policy.allowedPositionCodes) {
      const posId = posByCode.get(pCode);
      if (posId) {
        await db
          .insert(documentPolicyPositions)
          .values({
            policyId: fixture.policy.policyId,
            positionId: posId,
            effect: "ALLOW"
          })
          .onConflictDoNothing();
      }
    }

    // Sub-policy: Allowed Functional Roles
    for (const rCode of fixture.policy.allowedFunctionalRoleCodes) {
      const fId = roleByCode.get(rCode);
      if (fId) {
        await db
          .insert(documentPolicyFunctionalRoles)
          .values({
            policyId: fixture.policy.policyId,
            functionalRoleId: fId,
            effect: "ALLOW"
          })
          .onConflictDoNothing();
      }
    }

    // Sub-policy: Required Restricted Groups
    for (const gCode of fixture.policy.requiredRestrictedGroupCodes) {
      const gId = groupByCode.get(gCode);
      if (gId) {
        await db
          .insert(documentPolicyRestrictedGroups)
          .values({
            policyId: fixture.policy.policyId,
            restrictedGroupId: gId
          })
          .onConflictDoNothing();
      }
    }
  }

  return {
    pilotOrgUnitsCount: pilotOrgValues.length,
    demoUsersCount: KHDN_DEMO_USERS.length,
    demoDocumentsCount: KHDN_DOCUMENT_FIXTURES.length
  };
}

/**
 * Seeds all Phase 5B foundational data:
 * Official skeleton -> Positions -> Functional Roles -> Restricted Groups -> KHDN Pilot.
 */
export async function seedAllPhase5B(db: PostgresJsDatabase<Record<string, unknown>>): Promise<{
  officialSkeletonCount: number;
  positionsCount: number;
  functionalRolesCount: number;
  restrictedGroupsCount: number;
  pilotOrgUnitsCount: number;
  demoUsersCount: number;
  demoDocumentsCount: number;
}> {
  const officialSkeletonCount = await seedOfficialVabOrgSkeleton(db);
  const positionsCount = await seedPositions(db);
  const functionalRolesCount = await seedFunctionalRoles(db);
  const restrictedGroupsCount = await seedRestrictedGroups(db);
  const pilotResults = await seedKhdnPilot(db);

  return {
    officialSkeletonCount,
    positionsCount,
    functionalRolesCount,
    restrictedGroupsCount,
    ...pilotResults
  };
}
