export function processingFailureStatus(attemptsAfterFailure: number, maximumAttempts: number) {
  return attemptsAfterFailure < maximumAttempts ? "RETRYING" : "FAILED";
}
