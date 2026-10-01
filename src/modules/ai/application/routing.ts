export type ModelTier = "DEFAULT" | "PREMIUM" | "FALLBACK";

export type PremiumRoutingReason =
  "EXPLICIT_DEEP_REASONING" | "COMPLEX_MULTI_STEP" | "COMPLEX_RISK_COMPLIANCE";

export type RoutingReason =
  | "DEFAULT_STANDARD"
  | "PREMIUM_MATERIAL_CONFLICT"
  | "PREMIUM_MULTI_DOCUMENT_SYNTHESIS"
  | `PREMIUM_${PremiumRoutingReason}`;

export interface ModelRoutingDecision {
  requestedTier: Exclude<ModelTier, "FALLBACK">;
  reason: RoutingReason;
}

export function routeModel(input: {
  materialConflict: boolean;
  sourceCount: number;
  distinctDocumentCount: number;
  explicitPremiumReason?: PremiumRoutingReason;
  /** Recorded for tests/telemetry only. Length alone must never promote a request. */
  queryLength?: number;
}): ModelRoutingDecision {
  if (input.explicitPremiumReason)
    return {
      requestedTier: "PREMIUM",
      reason: `PREMIUM_${input.explicitPremiumReason}`
    };
  if (input.materialConflict)
    return { requestedTier: "PREMIUM", reason: "PREMIUM_MATERIAL_CONFLICT" };
  if (input.sourceCount >= 4 && input.distinctDocumentCount >= 4)
    return {
      requestedTier: "PREMIUM",
      reason: "PREMIUM_MULTI_DOCUMENT_SYNTHESIS"
    };
  return { requestedTier: "DEFAULT", reason: "DEFAULT_STANDARD" };
}
