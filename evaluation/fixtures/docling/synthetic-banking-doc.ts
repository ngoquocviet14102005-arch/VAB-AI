/**
 * Synthetic Banking Policy Document Fixture (Phase 4.8B)
 *
 * Designed to benchmark document parser fidelity between LEGACY and DOCLING parsers.
 * Contains:
 * - Multi-level headings (H1, H2)
 * - Structured multi-column financial tables (Limits, Fees, Conditions)
 * - Multi-page structure (Page 1: Transaction Limits, Page 2: Service Fee Schedule)
 * - Zero real or confidential bank customer data.
 */

export interface SyntheticTableData {
  title: string;
  page: number;
  headers: string[];
  rows: string[][];
}

export const SYNTHETIC_FIXTURE_METADATA = {
  documentTitle: "Quy định Hạn mức Giao dịch và Biểu phí Dịch vụ Ngân hàng số",
  documentCode: "VAB-SOP-DIGITAL-042",
  department: "DIGITAL_BANKING",
  classification: "INTERNAL",
  pageCount: 2,
  expectedHeadings: [
    "1. QUY ĐỊNH HẠN MỨC GIAO DỊCH TRỰC TUYẾN",
    "1.1 Phân cấp hạn mức theo phương thức xác thực",
    "2. BIỂU PHÍ DỊCH VỤ VÀ ĐIỀU KIỆN MIỄN PHÍ"
  ],
  expectedTables: [
    {
      title: "Hạn mức giao dịch theo phương thức xác thực",
      page: 1,
      headers: [
        "Phương thức xác thực",
        "Hạn mức lần (VND)",
        "Hạn mức ngày (VND)",
        "Đối tượng áp dụng"
      ],
      rows: [
        ["SMS OTP", "20.000.000", "100.000.000", "Khách hàng cá nhân chuẩn"],
        ["Soft OTP / Smart OTP", "500.000.000", "2.000.000.000", "Khách hàng nâng cao"],
        [
          "Chữ ký số PKI / Biometric",
          "Không giới hạn",
          "10.000.000.000",
          "Khách hàng VIP & Doanh nghiệp"
        ]
      ]
    },
    {
      title: "Biểu phí dịch vụ và điều kiện miễn trừ",
      page: 2,
      headers: ["Loại phí dịch vụ", "Mức phí chuẩn", "Điều kiện miễn phí"],
      rows: [
        ["Phí duy trì tài khoản", "10.000 VND/tháng", "Số dư bình quân >= 2.000.000 VND"],
        ["Chuyển khoản Napas 24/7", "Miễn phí", "Toàn bộ giao dịch trên App VAB"],
        ["SMS biến động số dư", "15.000 VND/tháng", "Chuyển sang nhận biến động qua OTT App"]
      ]
    }
  ] satisfies SyntheticTableData[]
};

/**
 * Builds a minimalist, valid 2-page PDF-1.4 file containing the synthetic banking text & tables.
 * Can be parsed natively by pdf-parse, Docling, or any standard PDF reader.
 */
export function buildSyntheticBankingPdf(): Uint8Array {
  const lines1 = [
    "1. QUY DINH HAN MUC GIAO DICH TRUC TUYEN",
    "Quy dinh nay ap dung cho toan bo khach hang ca nhan mo tai khoan thanh toan tai VietABank.",
    "Giao dich chuyen tien tren kenh Ngan hang so phai tuan thu cac nguong han muc theo quy dinh.",
    "1.1 Phan cap han muc theo phuong thuc xac thuc",
    "Phuong thuc xac thuc | Han muc lan (VND) | Han muc ngay (VND) | Doi tuong ap dung",
    "SMS OTP | 20.000.000 | 100.000.000 | Khach hang ca nhan chuan",
    "Soft OTP / Smart OTP | 500.000.000 | 2.000.000.000 | Khach hang nang cao",
    "Chu ky so PKI / Biometric | Khong gioi han | 10.000.000.000 | Khach hang VIP & Doanh nghiep"
  ];

  const lines2 = [
    "2. BIEU PHI DICH VU VA DIEU KIEN MIEN PHI",
    "Bang bieu phi dich vu thanh toan va duy tri tai khoan ap dung tu nam 2026.",
    "Loai phi dich vu | Muc phi chuan | Dieu kien mien phi",
    "Phi duy tri tai khoan | 10.000 VND/thang | So du binh quan >= 2.000.000 VND",
    "Chuyen khoan Napas 24/7 | Mien phi | Toan bo giao dich tren App VAB",
    "SMS bien dong so du | 15.000 VND/thang | Chuyen sang nhan bien dong qua OTT App"
  ];

  let s1 = "BT /F1 12 Tf 50 720 Td ";
  lines1.forEach((l, i) => {
    s1 += "(" + l + ") Tj ";
    if (i < lines1.length - 1) s1 += "0 -22 Td ";
  });
  s1 += "ET";

  let s2 = "BT /F1 12 Tf 50 720 Td ";
  lines2.forEach((l, i) => {
    s2 += "(" + l + ") Tj ";
    if (i < lines2.length - 1) s2 += "0 -22 Td ";
  });
  s2 += "ET";

  const o1 = "<< /Type /Catalog /Pages 2 0 R >>";
  const o2 = "<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>";
  const o3 =
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 7 0 R >> >> >>";
  const o4 = "<< /Length " + s1.length + " >>\nstream\n" + s1 + "\nendstream";
  const o5 =
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >>";
  const o6 = "<< /Length " + s2.length + " >>\nstream\n" + s2 + "\nendstream";
  const o7 = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  const objs = [o1, o2, o3, o4, o5, o6, o7];
  let b = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objs.length; i++) {
    offsets.push(b.length);
    b += i + 1 + " 0 obj\n" + objs[i] + "\nendobj\n";
  }
  const xrefOff = b.length;
  b += "xref\n0 " + (objs.length + 1) + "\n";
  b += "0000000000 65535 f\r\n";
  for (let i = 1; i <= objs.length; i++) {
    b += String(offsets[i]).padStart(10, "0") + " 00000 n\r\n";
  }
  b +=
    "trailer\n<< /Size " +
    (objs.length + 1) +
    " /Root 1 0 R >>\nstartxref\n" +
    xrefOff +
    "\n%%EOF\n";

  return Buffer.from(b, "latin1");
}

/**
 * Returns the ground-truth Markdown representations of tables in the synthetic fixture.
 */
export function getExpectedMarkdownTable(index: 0 | 1): string {
  const table = SYNTHETIC_FIXTURE_METADATA.expectedTables[index];
  const headerLine = `| ${table.headers.join(" | ")} |`;
  const sepLine = `| ${table.headers.map(() => "---").join(" | ")} |`;
  const rowLines = table.rows.map((r) => `| ${r.join(" | ")} |`);
  return [headerLine, sepLine, ...rowLines].join("\n");
}
