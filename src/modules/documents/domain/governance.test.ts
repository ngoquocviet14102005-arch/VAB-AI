import { describe, expect, it } from "vitest";
import {
  DOCUMENT_STATUSES,
  SECURITY_CLASSIFICATIONS,
  canTransitionGovernance,
  canTransitionProcessing,
  planVersionActivation,
  isDocumentCurrent,
  isWithinClassification
} from "./governance";

describe("document governance", () => {
  it("keeps the required stable enum values", () => {
    expect(DOCUMENT_STATUSES).toEqual(["DRAFT", "ACTIVE", "SUPERSEDED", "EXPIRED", "ARCHIVED"]);
    expect(SECURITY_CLASSIFICATIONS).toContain("RESTRICTED");
  });
  it("requires active, unexpired documents", () => {
    expect(isDocumentCurrent("ACTIVE", new Date("2030-01-01"), new Date("2029-01-01"))).toBe(true);
    expect(isDocumentCurrent("EXPIRED", null)).toBe(false);
  });
  it("orders classifications", () => {
    expect(isWithinClassification("CONFIDENTIAL", "INTERNAL")).toBe(true);
    expect(isWithinClassification("INTERNAL", "RESTRICTED")).toBe(false);
  });
  it("allows only explicit lifecycle transitions", () => {
    expect(canTransitionGovernance("DRAFT", "ACTIVE")).toBe(true);
    expect(canTransitionGovernance("SUPERSEDED", "ACTIVE")).toBe(false);
    expect(canTransitionProcessing("QUARANTINED", "SCANNING")).toBe(true);
    expect(canTransitionProcessing("ARCHIVED", "PROCESSING")).toBe(false);
  });
  it("plans a single active version and supersedes the prior active version", () => {
    expect(
      planVersionActivation(
        [
          { id: "v1", status: "ACTIVE", processingStatus: "INDEX_READY" },
          { id: "v2", status: "DRAFT", processingStatus: "INDEX_READY" }
        ],
        "v2"
      )
    ).toEqual({ activateId: "v2", supersedeIds: ["v1"] });
  });
});
