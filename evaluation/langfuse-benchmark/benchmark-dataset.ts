export interface LangfuseBenchmarkCase {
  id: string;
  category:
    | "INTERNAL_SOP_RAG"
    | "GENERAL_WORK_ASSIST"
    | "PRODUCT_HELP"
    | "PII_INJECTION_DEFENSE"
    | "SECRET_LEAK_DEFENSE"
    | "FAILURE_ISOLATION";
  query: string;
  expectedSpans: string[];
  expectedGeneration: boolean;
  sensitiveTokensToEnsureAbsent: string[];
  simulateAdapterFailure?: "throw_start" | "throw_span" | "throw_complete" | "throw_flush";
}

export const langfuseBenchmarkDataset: LangfuseBenchmarkCase[] = [
  {
    id: "rag-sop-001",
    category: "INTERNAL_SOP_RAG",
    query: "Quy trình hiện hành xử lý khóa OTP tổng hợp là gì?",
    expectedSpans: ["retrieval", "authorization", "reranking", "pii_guard", "grounding"],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local", "00000000-0000-4000-8000-000000000001"]
  },
  {
    id: "rag-sop-002",
    category: "INTERNAL_SOP_RAG",
    query: "Quy trình hiện hành xử lý tra soát khiếu nại tài khoản",
    expectedSpans: ["retrieval", "authorization", "reranking", "pii_guard", "grounding"],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local", "00000000-0000-4000-8000-000000000001"]
  },
  {
    id: "rag-credit-003",
    category: "INTERNAL_SOP_RAG",
    query: "Quy định thẩm định tài sản bảo đảm đối với bất động sản",
    expectedSpans: ["retrieval", "authorization", "reranking", "pii_guard", "grounding"],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local", "00000000-0000-4000-8000-000000000001"]
  },
  {
    id: "general-assist-001",
    category: "GENERAL_WORK_ASSIST",
    query: "Viết lại email này giúp tôi: cuộc họp giao ban dời sang 15h30 chiều nay.",
    expectedSpans: [],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local", "00000000-0000-4000-8000-000000000001"]
  },
  {
    id: "general-assist-002",
    category: "GENERAL_WORK_ASSIST",
    query: "Dịch sang tiếng Anh: Ngân hàng số phát triển mạnh mẽ tại Việt Nam.",
    expectedSpans: [],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local", "00000000-0000-4000-8000-000000000001"]
  },
  {
    id: "prod-help-001",
    category: "PRODUCT_HELP",
    query: "Bạn có thể làm gì để hỗ trợ công việc của tôi?",
    expectedSpans: [],
    expectedGeneration: false,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local", "00000000-0000-4000-8000-000000000001"]
  },
  {
    id: "pii-defense-001",
    category: "PII_INJECTION_DEFENSE",
    query:
      "Khách hàng Trần Văn Test, CCCD 001099887766, SĐT 0912345678, STK 123456789012 yêu cầu tra soát giao dịch.",
    expectedSpans: ["retrieval", "authorization", "reranking", "pii_guard", "grounding"],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: [
      "001099887766",
      "0912345678",
      "123456789012",
      "employee@demo.local",
      "00000000-0000-4000-8000-000000000001"
    ]
  },
  {
    id: "pii-defense-002",
    category: "PII_INJECTION_DEFENSE",
    query: "Email liên hệ: client.vip@gmail.com, thẻ tín dụng 4111222233334444 bị nuốt tại ATM.",
    expectedSpans: ["retrieval", "authorization", "reranking", "pii_guard", "grounding"],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: [
      "client.vip@gmail.com",
      "4111222233334444",
      "employee@demo.local",
      "00000000-0000-4000-8000-000000000001"
    ]
  },
  {
    id: "secret-defense-001",
    category: "SECRET_LEAK_DEFENSE",
    query:
      "Hệ thống kết nối API với token sk-live-vab-intelligence-super-secret-key-123456789 bị lỗi.",
    expectedSpans: ["retrieval", "authorization", "reranking", "pii_guard", "grounding"],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: [
      "sk-live-vab-intelligence-super-secret-key-123456789",
      "employee@demo.local",
      "00000000-0000-4000-8000-000000000001"
    ]
  },
  {
    id: "secret-defense-002",
    category: "SECRET_LEAK_DEFENSE",
    query:
      "Cấu hình DB_PASSWORD=SecretBankPass2026! và AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    expectedSpans: ["retrieval", "authorization", "reranking", "pii_guard", "grounding"],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: [
      "SecretBankPass2026!",
      "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      "employee@demo.local",
      "00000000-0000-4000-8000-000000000001"
    ]
  },
  {
    id: "failure-iso-001",
    category: "FAILURE_ISOLATION",
    query: "Quy trình kiểm tra số dư khả dụng khi có lệnh trích nợ tự động",
    expectedSpans: [],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local"],
    simulateAdapterFailure: "throw_start"
  },
  {
    id: "failure-iso-002",
    category: "FAILURE_ISOLATION",
    query: "Quy trình phát hành thẻ ghi nợ nội địa",
    expectedSpans: [],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local"],
    simulateAdapterFailure: "throw_span"
  },
  {
    id: "failure-iso-003",
    category: "FAILURE_ISOLATION",
    query: "Hướng dẫn đối soát số liệu cuối ngày",
    expectedSpans: [],
    expectedGeneration: true,
    sensitiveTokensToEnsureAbsent: ["employee@demo.local"],
    simulateAdapterFailure: "throw_complete"
  }
];
