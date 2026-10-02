export interface ExpectedEntity {
  entityType:
    | "EMAIL_ADDRESS"
    | "PHONE_NUMBER"
    | "VN_PHONE"
    | "VN_CCCD"
    | "VN_BANK_ACCOUNT"
    | "VN_TAX_ID"
    | "CREDIT_CARD"
    | "IP_ADDRESS";
  placeholder: string;
}

export interface PiiBenchmarkCase {
  id: string;
  category:
    | "email"
    | "phone"
    | "cccd"
    | "account"
    | "card"
    | "tax_id"
    | "ip"
    | "multi_entity"
    | "negative_amount"
    | "negative_date"
    | "negative_policy_code"
    | "negative_general";
  input: string;
  expectedEntities: ExpectedEntity[];
  expectedMaskedText: string;
  notes: string;
}

export const presidioBenchmarkDataset: PiiBenchmarkCase[] = [
  // ── 1. Email Cases ──
  {
    id: "case-email-1",
    category: "email",
    input:
      "Vui lòng liên hệ với chuyên viên hỗ trợ qua email support@vietabank.com.vn để được giải quyết.",
    expectedEntities: [{ entityType: "EMAIL_ADDRESS", placeholder: "<PII_EMAIL>" }],
    expectedMaskedText:
      "Vui lòng liên hệ với chuyên viên hỗ trợ qua email <PII_EMAIL> để được giải quyết.",
    notes: "Corporate banking email"
  },
  {
    id: "case-email-2",
    category: "email",
    input: "Gửi thông tin sao kê tới tran.van.nam90@gmail.com trước 17h hôm nay.",
    expectedEntities: [{ entityType: "EMAIL_ADDRESS", placeholder: "<PII_EMAIL>" }],
    expectedMaskedText: "Gửi thông tin sao kê tới <PII_EMAIL> trước 17h hôm nay.",
    notes: "Personal customer email"
  },

  // ── 2. Phone Cases ──
  {
    id: "case-phone-1",
    category: "phone",
    input: "Khách hàng yêu cầu gọi lại vào số SĐT: 0912.345.678 trong giờ hành chính.",
    expectedEntities: [{ entityType: "VN_PHONE", placeholder: "<PII_PHONE>" }],
    expectedMaskedText: "Khách hàng yêu cầu gọi lại vào số SĐT: <PII_PHONE> trong giờ hành chính.",
    notes: "VN mobile format 4-3-3 with dots"
  },
  {
    id: "case-phone-2",
    category: "phone",
    input: "Hotline hỗ trợ dịch vụ thẻ là 098 765 4321 hoặc tổng đài nội bộ.",
    expectedEntities: [{ entityType: "VN_PHONE", placeholder: "<PII_PHONE>" }],
    expectedMaskedText: "Hotline hỗ trợ dịch vụ thẻ là <PII_PHONE> hoặc tổng đài nội bộ.",
    notes: "VN mobile format 3-3-4 with spaces"
  },
  {
    id: "case-phone-3",
    category: "phone",
    input: "Điện thoại liên hệ khẩn cấp: +84912345678 phục vụ 24/7.",
    expectedEntities: [{ entityType: "VN_PHONE", placeholder: "<PII_PHONE>" }],
    expectedMaskedText: "Điện thoại liên hệ khẩn cấp: <PII_PHONE> phục vụ 24/7.",
    notes: "International +84 mobile format"
  },
  {
    id: "case-phone-4",
    category: "phone",
    input: "Số điện thoại người thụ hưởng là 0903123456.",
    expectedEntities: [{ entityType: "VN_PHONE", placeholder: "<PII_PHONE>" }],
    expectedMaskedText: "Số điện thoại người thụ hưởng là <PII_PHONE>.",
    notes: "Continuous 10-digit mobile"
  },

  // ── 3. CCCD / CMND Cases ──
  {
    id: "case-cccd-1",
    category: "cccd",
    input: "Số căn cước công dân của khách là 001099012345 cấp ngày 15/08/2021.",
    expectedEntities: [{ entityType: "VN_CCCD", placeholder: "<PII_CCCD>" }],
    expectedMaskedText: "Số căn cước công dân của khách là <PII_CCCD> cấp ngày 15/08/2021.",
    notes: "12-digit CCCD with accented context"
  },
  {
    id: "case-cccd-2",
    category: "cccd",
    input: "Xác thực tài khoản bằng số CCCD 079198005678 đã hoàn tất.",
    expectedEntities: [{ entityType: "VN_CCCD", placeholder: "<PII_CCCD>" }],
    expectedMaskedText: "Xác thực tài khoản bằng số CCCD <PII_CCCD> đã hoàn tất.",
    notes: "12-digit CCCD with abbreviation context"
  },
  {
    id: "case-cccd-3",
    category: "cccd",
    input: "Hồ sơ đính kèm bản sao CMND số 123456789 do Công an Hà Nội cấp.",
    expectedEntities: [{ entityType: "VN_CCCD", placeholder: "<PII_CCCD>" }],
    expectedMaskedText: "Hồ sơ đính kèm bản sao CMND số <PII_CCCD> do Công an Hà Nội cấp.",
    notes: "9-digit CMND with explicit context"
  },

  // ── 4. Bank Account Cases ──
  {
    id: "case-account-1",
    category: "account",
    input: "Ủy nhiệm chi số tiền sang STK: 1029384756 mở tại Ngân hàng Việt Á.",
    expectedEntities: [{ entityType: "VN_BANK_ACCOUNT", placeholder: "<PII_ACCOUNT>" }],
    expectedMaskedText: "Ủy nhiệm chi số tiền sang STK: <PII_ACCOUNT> mở tại Ngân hàng Việt Á.",
    notes: "10-digit account with STK context"
  },
  {
    id: "case-account-2",
    category: "account",
    input: "Số tài khoản nhận giải ngân là 9876543210123 chi nhánh Cầu Giấy.",
    expectedEntities: [{ entityType: "VN_BANK_ACCOUNT", placeholder: "<PII_ACCOUNT>" }],
    expectedMaskedText: "Số tài khoản nhận giải ngân là <PII_ACCOUNT> chi nhánh Cầu Giấy.",
    notes: "13-digit account with full Vietnamese context"
  },

  // ── 5. Payment Card Cases ──
  {
    id: "case-card-1",
    category: "card",
    input: "Khách hàng khiếu nại giao dịch trên thẻ Napas: 9704-1234-5678-9012 vào sáng nay.",
    expectedEntities: [{ entityType: "CREDIT_CARD", placeholder: "<PII_CARD>" }],
    expectedMaskedText: "Khách hàng khiếu nại giao dịch trên thẻ Napas: <PII_CARD> vào sáng nay.",
    notes: "16-digit Napas card formatted with dashes"
  },
  {
    id: "case-card-2",
    category: "card",
    input: "Thẻ thanh toán quốc tế Visa 4111 2222 3333 4444 đã được khóa tạm thời.",
    expectedEntities: [{ entityType: "CREDIT_CARD", placeholder: "<PII_CARD>" }],
    expectedMaskedText: "Thẻ thanh toán quốc tế Visa <PII_CARD> đã được khóa tạm thời.",
    notes: "16-digit Visa card formatted with spaces"
  },

  // ── 6. Tax ID Cases ──
  {
    id: "case-tax-1",
    category: "tax_id",
    input: "Thông tin xuất hóa đơn GTGT: Doanh nghiệp MST: 0101234567 tại Hà Nội.",
    expectedEntities: [{ entityType: "VN_TAX_ID", placeholder: "<PII_TAX_ID>" }],
    expectedMaskedText: "Thông tin xuất hóa đơn GTGT: Doanh nghiệp MST: <PII_TAX_ID> tại Hà Nội.",
    notes: "10-digit enterprise Tax ID with MST context"
  },
  {
    id: "case-tax-2",
    category: "tax_id",
    input: "Chi nhánh hạch toán phụ thuộc có mã số thuế là 0101234567-001.",
    expectedEntities: [{ entityType: "VN_TAX_ID", placeholder: "<PII_TAX_ID>" }],
    expectedMaskedText: "Chi nhánh hạch toán phụ thuộc có mã số thuế là <PII_TAX_ID>.",
    notes: "13-digit branch Tax ID with hyphen"
  },

  // ── 7. IP Address Cases ──
  {
    id: "case-ip-1",
    category: "ip",
    input:
      "Hệ thống ghi nhận lượt đăng nhập Internet Banking từ địa chỉ IP: 192.168.1.105 bất thường.",
    expectedEntities: [{ entityType: "IP_ADDRESS", placeholder: "<PII_IP>" }],
    expectedMaskedText:
      "Hệ thống ghi nhận lượt đăng nhập Internet Banking từ địa chỉ IP: <PII_IP> bất thường.",
    notes: "IPv4 address"
  },

  // ── 8. Multi-Entity Cases ──
  {
    id: "case-multi-1",
    category: "multi_entity",
    input:
      "Khách hàng Nguyễn Văn A, CCCD: 001099012345, SĐT: 0912.345.678, email: nguyenvana@vab.com.vn yêu cầu cấp lại mã PIN.",
    expectedEntities: [
      { entityType: "VN_CCCD", placeholder: "<PII_CCCD>" },
      { entityType: "VN_PHONE", placeholder: "<PII_PHONE>" },
      { entityType: "EMAIL_ADDRESS", placeholder: "<PII_EMAIL>" }
    ],
    expectedMaskedText:
      "Khách hàng Nguyễn Văn A, CCCD: <PII_CCCD>, SĐT: <PII_PHONE>, email: <PII_EMAIL> yêu cầu cấp lại mã PIN.",
    notes: "Triple entity: CCCD + Phone + Email"
  },
  {
    id: "case-multi-2",
    category: "multi_entity",
    input:
      "Xác nhận chuyển 50,000,000 VND từ STK 1029384756 đến số thẻ 9704-5678-1234-4321 cho khách hàng.",
    expectedEntities: [
      { entityType: "VN_BANK_ACCOUNT", placeholder: "<PII_ACCOUNT>" },
      { entityType: "CREDIT_CARD", placeholder: "<PII_CARD>" }
    ],
    expectedMaskedText:
      "Xác nhận chuyển 50,000,000 VND từ STK <PII_ACCOUNT> đến số thẻ <PII_CARD> cho khách hàng.",
    notes: "Double entity with currency amount: STK + Card (amount preserved)"
  },

  // ── 9. Negative False-Positive Cases (Must NOT be masked) ──
  {
    id: "case-neg-amount-1",
    category: "negative_amount",
    input:
      "Hạn mức thấu chi tín dụng tối đa dành cho khách hàng cá nhân là 500,000,000 VND theo quy định.",
    expectedEntities: [],
    expectedMaskedText:
      "Hạn mức thấu chi tín dụng tối đa dành cho khách hàng cá nhân là 500,000,000 VND theo quy định.",
    notes: "Currency amount with commas must not be masked as account or tax ID"
  },
  {
    id: "case-neg-amount-2",
    category: "negative_amount",
    input:
      "Phí dịch vụ chuyển tiền quốc tế tối thiểu là 100000 VND và tối đa 10000000 VND mỗi giao dịch.",
    expectedEntities: [],
    expectedMaskedText:
      "Phí dịch vụ chuyển tiền quốc tế tối thiểu là 100000 VND và tối đa 10000000 VND mỗi giao dịch.",
    notes: "Consecutive digit amounts with VND must not be masked as bank account"
  },
  {
    id: "case-neg-date-1",
    category: "negative_date",
    input:
      "Nghị định 13/2023/NĐ-CP được ban hành ngày 17/04/2023 và có hiệu lực từ ngày 01/07/2023.",
    expectedEntities: [],
    expectedMaskedText:
      "Nghị định 13/2023/NĐ-CP được ban hành ngày 17/04/2023 và có hiệu lực từ ngày 01/07/2023.",
    notes: "Calendar dates and decree numbers must not be masked as phone or ID"
  },
  {
    id: "case-neg-policy-1",
    category: "negative_policy_code",
    input:
      "Áp dụng theo Quyết định số QD-1234/NHNN và văn bản nội bộ số 20240930 của Tổng Giám đốc.",
    expectedEntities: [],
    expectedMaskedText:
      "Áp dụng theo Quyết định số QD-1234/NHNN và văn bản nội bộ số 20240930 của Tổng Giám đốc.",
    notes: "Resolution code and 8-digit date/tracking number without account context"
  },
  {
    id: "case-neg-doc-id-1",
    category: "negative_policy_code",
    input: "Mã tài liệu tham chiếu 45678912 lưu trữ tại kho lưu trữ số 3 tầng hầm.",
    expectedEntities: [],
    expectedMaskedText: "Mã tài liệu tham chiếu 45678912 lưu trữ tại kho lưu trữ số 3 tầng hầm.",
    notes: "8-digit document reference without STK/account keyword"
  },
  {
    id: "case-neg-general-1",
    category: "negative_general",
    input:
      "Ngân hàng TMCP Việt Á chi nhánh Hà Nội công bố biểu lãi suất tiết kiệm kỳ hạn 12 tháng là 5.5% p.a.",
    expectedEntities: [],
    expectedMaskedText:
      "Ngân hàng TMCP Việt Á chi nhánh Hà Nội công bố biểu lãi suất tiết kiệm kỳ hạn 12 tháng là 5.5% p.a.",
    notes: "General banking text, interest rate, and term"
  }
];
