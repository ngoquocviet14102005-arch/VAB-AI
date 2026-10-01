import "server-only";

export type ProductCapability = {
  id: "CHAT" | "KNOWLEDGE" | "SOURCES" | "ATTACHMENTS" | "CASES" | "DOCUMENTS";
  label: string;
  description: string;
  href: string;
};

export const productCapabilities = [
  {
    id: "CHAT",
    label: "Trợ lý công việc",
    description:
      "Trao đổi, viết lại, dịch, tóm tắt và trả lời câu hỏi nghiệp vụ bằng nguồn nội bộ khi cần.",
    href: "/app"
  },
  {
    id: "KNOWLEDGE",
    label: "Kho tri thức",
    description:
      "Tìm tài liệu nội bộ hiện hành trong phạm vi bạn được phép xem, bằng từ khóa hoặc theo ngữ nghĩa.",
    href: "/app/knowledge"
  },
  {
    id: "SOURCES",
    label: "Nguồn trích dẫn",
    description:
      "Mở đúng tài liệu, phiên bản và đoạn nguồn; quyền truy cập được kiểm tra lại mỗi lần mở.",
    href: "/app/knowledge"
  },
  {
    id: "ATTACHMENTS",
    label: "Tệp đính kèm",
    description:
      "Quét, trích xuất và phân tích tệp được hỗ trợ trong hội thoại; tệp không tự trở thành tri thức đã duyệt.",
    href: "/app"
  },
  {
    id: "CASES",
    label: "Hồ sơ xử lý",
    description:
      "Lưu tình huống cần theo dõi, liên kết tin nhắn và nguồn trích dẫn, quản lý bằng chứng và tiến trình xử lý.",
    href: "/app/cases"
  },
  {
    id: "DOCUMENTS",
    label: "Tài liệu",
    description:
      "Người có quyền có thể tải lên, tạo phiên bản, kích hoạt và quản trị phạm vi truy cập tài liệu.",
    href: "/app/documents"
  }
] as const satisfies readonly ProductCapability[];

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
}

export function productHelpAnswer(query: string) {
  const text = normalize(query);
  if (/\brag\b/.test(text))
    return "RAG là cách trợ lý tìm thông tin liên quan trong kho tri thức mà bạn được phép truy cập, rồi dùng chính thông tin đó để soạn câu trả lời kèm nguồn trích dẫn. Với hướng dẫn nội bộ, trợ lý chỉ dựa trên tài liệu hiện hành đã được phê duyệt.";
  const selected = text.includes("knowledge")
    ? productCapabilities.find((item) => item.id === "KNOWLEDGE")
    : text.includes("case")
      ? productCapabilities.find((item) => item.id === "CASES")
      : /tai|upload|document/.test(text)
        ? productCapabilities.find((item) => item.id === "DOCUMENTS")
        : undefined;
  if (selected) return `${selected.description} Bạn có thể mở tính năng này tại ${selected.href}.`;
  return "Tôi là trợ lý công việc nội bộ của VAB Intelligence. Tôi có thể giúp bạn viết lại, dịch, tóm tắt, làm việc với tệp đính kèm, tra cứu kho tri thức và theo dõi hồ sơ xử lý. Với câu hỏi về quy trình hoặc chính sách nội bộ, tôi chỉ dùng tài liệu hiện hành đã được phê duyệt mà bạn có quyền truy cập.";
}
