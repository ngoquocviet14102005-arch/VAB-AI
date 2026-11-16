export interface UsageMetric {
  model: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs?: number;
}
