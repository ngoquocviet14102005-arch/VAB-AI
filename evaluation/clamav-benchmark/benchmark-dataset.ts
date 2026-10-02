/**
 * VAB Intelligence — ClamAV Malware Scanner Benchmark Dataset (Phase 4.8E)
 *
 * Synthetic test cases covering:
 * - Clean banking documents (PDF, DOCX, XLSX, TXT, PNG)
 * - Standard EICAR test strings and macro packages (generated dynamically, never real malware)
 * - Negative false-positive safety checks (policy documents discussing antivirus/malware)
 * - Scanner unavailable / error fail-closed simulations
 */

export interface ScannerTestCase {
  id: string;
  category: "clean" | "infected" | "negative_false_positive" | "scanner_error";
  fileName: string;
  mimeType: string;
  expectedStatus: "CLEAN" | "INFECTED" | "ERROR" | "UNAVAILABLE";
  expectedSafe: boolean;
  expectedSignature?: string;
  description: string;
  generateBytes: () => Uint8Array;
}

export const EICAR_TEST_STRING =
  "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

export const clamavBenchmarkDataset: ScannerTestCase[] = [
  // ── 1. Clean Banking Documents ──
  {
    id: "case-clean-pdf-1",
    category: "clean",
    fileName: "quy-dinh-tin-dung-2026.pdf",
    mimeType: "application/pdf",
    expectedStatus: "CLEAN",
    expectedSafe: true,
    description: "Synthetic clean banking credit regulation PDF",
    generateBytes: () =>
      new TextEncoder().encode(
        "%PDF-1.4\n1 0 obj\n<< /Title (Quy dinh tin dung VAB) /Author (VietABank) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
      )
  },
  {
    id: "case-clean-docx-1",
    category: "clean",
    fileName: "so-tay-khach-hang-uu-tien.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    expectedStatus: "CLEAN",
    expectedSafe: true,
    description: "Synthetic clean customer manual Word document",
    generateBytes: () =>
      new Uint8Array([
        0x50,
        0x4b,
        0x03,
        0x04,
        0x14,
        0x00,
        0x06,
        0x00,
        0x08,
        0x00,
        ...new TextEncoder().encode("[Content_Types].xml word/document.xml Clean VAB Content")
      ])
  },
  {
    id: "case-clean-xlsx-1",
    category: "clean",
    fileName: "bieu-lai-suat-huy-dong-2026.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    expectedStatus: "CLEAN",
    expectedSafe: true,
    description: "Synthetic clean interest rate table Excel document",
    generateBytes: () =>
      new Uint8Array([
        0x50,
        0x4b,
        0x03,
        0x04,
        0x14,
        0x00,
        0x06,
        0x00,
        0x08,
        0x00,
        ...new TextEncoder().encode("[Content_Types].xml xl/workbook.xml Clean Sheet Data")
      ])
  },
  {
    id: "case-clean-txt-1",
    category: "clean",
    fileName: "huong-dan-giao-dich-quay.txt",
    mimeType: "text/plain",
    expectedStatus: "CLEAN",
    expectedSafe: true,
    description: "Synthetic clean counter operation guidelines in plain text",
    generateBytes: () =>
      new TextEncoder().encode(
        "HƯỚNG DẪN QUY TRÌNH GIAO DỊCH TẠI QUẦY\n1. Tiếp nhận và đối chiếu thông tin khách hàng.\n2. Thực hiện kiểm tra định danh CCCD trên hệ thống Core Banking."
      )
  },
  {
    id: "case-clean-png-1",
    category: "clean",
    fileName: "mau-chu-ky-hop-dong.png",
    mimeType: "image/png",
    expectedStatus: "CLEAN",
    expectedSafe: true,
    description: "Synthetic clean PNG image",
    generateBytes: () =>
      new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
        0x52, 0x00, 0x00, 0x00, 0x01
      ])
  },

  // ── 2. Malware Infected Cases (Standard EICAR & Macro Packages) ──
  {
    id: "case-eicar-plain",
    category: "infected",
    fileName: "test-signature.com",
    mimeType: "text/plain",
    expectedStatus: "INFECTED",
    expectedSafe: false,
    expectedSignature: "EICAR",
    description: "Standard EICAR antivirus test file string",
    generateBytes: () => new TextEncoder().encode(EICAR_TEST_STRING)
  },
  {
    id: "case-eicar-embedded",
    category: "infected",
    fileName: "bao-cao-tai-chinh-dinh-kem.txt",
    mimeType: "text/plain",
    expectedStatus: "INFECTED",
    expectedSafe: false,
    expectedSignature: "EICAR",
    description: "Document with embedded EICAR test string inside normal text",
    generateBytes: () =>
      new TextEncoder().encode(
        `BÁO CÁO TÀI CHÍNH QUÝ 3/2026\nNội dung đính kèm: ${EICAR_TEST_STRING}\nKết thúc báo cáo.`
      )
  },
  {
    id: "case-eicar-pdf",
    category: "infected",
    fileName: "to-trinh-phe-duyet.pdf",
    mimeType: "application/pdf",
    expectedStatus: "INFECTED",
    expectedSafe: false,
    expectedSignature: "EICAR",
    description: "PDF container carrying embedded EICAR test string stream",
    generateBytes: () =>
      new TextEncoder().encode(
        `%PDF-1.4\n1 0 obj\n<< /Length 70 >>\nstream\n${EICAR_TEST_STRING}\nendstream\nendobj\n%%EOF`
      )
  },
  {
    id: "case-macro-vba",
    category: "infected",
    fileName: "bieu-mau-tu-dong-hoa.xlsm",
    mimeType: "application/vnd.ms-excel.sheet.macroEnabled.12",
    expectedStatus: "INFECTED",
    expectedSafe: false,
    expectedSignature: "OFFICE_MACRO",
    description: "Office package containing prohibited VBA macro binary",
    generateBytes: () =>
      new Uint8Array([
        0x50,
        0x4b,
        0x03,
        0x04,
        ...new TextEncoder().encode("xl/vbaProject.bin prohibited macro content")
      ])
  },

  // ── 3. Negative False-Positive Tests (Security policy discussing malware) ──
  {
    id: "case-fp-antivirus-policy",
    category: "negative_false_positive",
    fileName: "chinh-sach-an-ninh-thong-tin.txt",
    mimeType: "text/plain",
    expectedStatus: "CLEAN",
    expectedSafe: true,
    description:
      "IT policy discussing antivirus, malware prevention, and scanning without EICAR string",
    generateBytes: () =>
      new TextEncoder().encode(
        "QUY ĐỊNH VỀ PHÒNG CHỐNG MÃ ĐỘC VÀ VIRUS TIN HỌC\n" +
          "1. Mọi máy trạm phải cài đặt phần mềm Antivirus được ngân hàng phê duyệt.\n" +
          "2. Nghiêm cấm tải và thực thi các tệp tin chứa virus, trojan, malware, ransomware.\n" +
          "3. Các tệp đính kèm từ email lạ phải được gửi vào hệ thống sandbox để quét mã độc."
      )
  },
  {
    id: "case-fp-quarantine-sop",
    category: "negative_false_positive",
    fileName: "quy-trinh-cach-ly-su-co.pdf",
    mimeType: "application/pdf",
    expectedStatus: "CLEAN",
    expectedSafe: true,
    description: "Incident response SOP discussing quarantine and forensic analysis",
    generateBytes: () =>
      new TextEncoder().encode(
        "%PDF-1.4\n1 0 obj\n<< /Title (Quy trinh cach ly quarantine su co ma doc) >>\nendobj\n%%EOF"
      )
  },
  {
    id: "case-fp-audit-log",
    category: "negative_false_positive",
    fileName: "nhat-ky-kiem-toan-an-ninh.txt",
    mimeType: "text/plain",
    expectedStatus: "CLEAN",
    expectedSafe: true,
    description:
      "Audit log report recording virus scanner events without containing real signatures",
    generateBytes: () =>
      new TextEncoder().encode(
        "AUDIT REPORT: Document security scanner inspected 154 files. Status: 0 infected, 154 clean. ClamAV engine operational."
      )
  },

  // ── 4. Scanner Unavailable / Error Simulation ──
  {
    id: "case-err-daemon-down",
    category: "scanner_error",
    fileName: "ho-so-khach-hang-khi-scanner-down.pdf",
    mimeType: "application/pdf",
    expectedStatus: "UNAVAILABLE",
    expectedSafe: false,
    description: "Simulated daemon offline condition — must fail closed and block release",
    generateBytes: () => new TextEncoder().encode("%PDF-1.4 Clean file uploaded during outage")
  },
  {
    id: "case-err-timeout",
    category: "scanner_error",
    fileName: "tep-tin-lon-gay-timeout.pdf",
    mimeType: "application/pdf",
    expectedStatus: "ERROR",
    expectedSafe: false,
    description: "Simulated timeout condition — must fail closed and block release",
    generateBytes: () => new TextEncoder().encode("%PDF-1.4 Clean file during timeout")
  }
];
