export const DOCUMENT_TYPES = [
  "REGULATION",
  "INTERNAL_POLICY",
  "SOP",
  "MANUAL",
  "CHECKLIST",
  "TRAINING_MATERIAL",
  "FAQ",
  "APPROVED_HISTORICAL_CASE",
  "OTHER"
] as const;
export const DOCUMENT_STATUSES = ["DRAFT", "ACTIVE", "SUPERSEDED", "EXPIRED", "ARCHIVED"] as const;
export const SECURITY_CLASSIFICATIONS = [
  "PUBLIC",
  "INTERNAL",
  "CONFIDENTIAL",
  "RESTRICTED"
] as const;

export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];
export type SecurityClassification = (typeof SECURITY_CLASSIFICATIONS)[number];
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_PROCESSING_STATES = [
  "UPLOADED",
  "QUARANTINED",
  "SCANNING",
  "PROCESSING",
  "PARSED",
  "CHUNKED",
  "INDEX_READY",
  "FAILED",
  "ARCHIVED"
] as const;
export type DocumentProcessingState = (typeof DOCUMENT_PROCESSING_STATES)[number];

const processingTransitions: Record<DocumentProcessingState, readonly DocumentProcessingState[]> = {
  UPLOADED: ["QUARANTINED", "FAILED"],
  QUARANTINED: ["SCANNING", "FAILED"],
  SCANNING: ["PROCESSING", "FAILED"],
  PROCESSING: ["PARSED", "FAILED"],
  PARSED: ["CHUNKED", "FAILED"],
  CHUNKED: ["INDEX_READY", "FAILED"],
  INDEX_READY: ["PROCESSING", "ARCHIVED"],
  FAILED: ["SCANNING", "PROCESSING", "ARCHIVED"],
  ARCHIVED: []
};

const governanceTransitions: Record<DocumentStatus, readonly DocumentStatus[]> = {
  DRAFT: ["ACTIVE", "ARCHIVED"],
  ACTIVE: ["SUPERSEDED", "EXPIRED", "ARCHIVED"],
  SUPERSEDED: ["ARCHIVED"],
  EXPIRED: ["ARCHIVED"],
  ARCHIVED: []
};

export function canTransitionProcessing(
  from: DocumentProcessingState,
  to: DocumentProcessingState
) {
  return processingTransitions[from].includes(to);
}

export function canTransitionGovernance(from: DocumentStatus, to: DocumentStatus) {
  return governanceTransitions[from].includes(to);
}

export function assertGovernanceTransition(from: DocumentStatus, to: DocumentStatus): void {
  if (!canTransitionGovernance(from, to))
    throw new Error(`Invalid document transition: ${from} -> ${to}`);
}

export function planVersionActivation(
  versions: readonly {
    id: string;
    status: DocumentStatus;
    processingStatus: DocumentProcessingState;
  }[],
  targetId: string
) {
  const target = versions.find((version) => version.id === targetId);
  if (!target) throw new Error("Document version not found");
  if (target.processingStatus !== "INDEX_READY")
    throw new Error("Only index-ready versions can be activated");
  assertGovernanceTransition(target.status, "ACTIVE");
  return {
    activateId: target.id,
    supersedeIds: versions
      .filter((version) => version.id !== target.id && version.status === "ACTIVE")
      .map((version) => version.id)
  };
}

const classificationRank: Record<SecurityClassification, number> = {
  PUBLIC: 0,
  INTERNAL: 1,
  CONFIDENTIAL: 2,
  RESTRICTED: 3
};

export function isDocumentCurrent(
  status: DocumentStatus,
  expiresAt?: Date | null,
  now = new Date()
): boolean {
  return status === "ACTIVE" && (!expiresAt || expiresAt > now);
}

export function isWithinClassification(
  clearance: SecurityClassification,
  document: SecurityClassification
): boolean {
  return classificationRank[clearance] >= classificationRank[document];
}
