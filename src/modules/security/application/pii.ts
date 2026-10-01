import type { PiiRedactionService } from "./contracts";
export const piiRedactor: PiiRedactionService = {
  async redact(input) {
    let redactionCount = 0;
    let text = input;
    const patterns: [string, RegExp][] = [
      ["EMAIL", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi],
      ["CUSTOMER_ID", /\b(?:CIF|customer\s*id|mã\s*khách\s*hàng)\s*[:#-]?\s*[A-Z0-9-]{4,}\b/gi],
      [
        "ACCOUNT",
        /\b(?:account|tài\s*khoản|stk|cccd|cmnd|national\s*id)\s*[:#-]?\s*\d[\d -]{5,22}\d\b/gi
      ],
      ["NUMBER", /(?<!\w)\+?\d(?:[\d ()-]{6,24})\d(?!\w)/g]
    ];
    for (const [kind, pattern] of patterns)
      text = text.replace(pattern, () => {
        redactionCount++;
        return `[REDACTED_${kind}]`;
      });
    return { text, redactionCount };
  }
};
