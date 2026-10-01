import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { chatResponse, groundedResponse } from "@/modules/conversations/application/response";
import { insufficient } from "@/modules/rag/application/answer";
import { AssistantResponseView } from "./assistant-response";

vi.mock("./ai-orb", () => ({ AIOrb: () => <span aria-hidden="true" /> }));

describe("adaptive assistant response rendering", () => {
  it("renders normal chat without operational cards, grounding badge, or sources", () => {
    render(
      <AssistantResponseView response={chatResponse("PRODUCT_HELP", "Tôi có thể hỗ trợ bạn.")} />
    );
    expect(screen.getByTestId("chat-response")).toHaveTextContent("Tôi có thể hỗ trợ bạn.");
    expect(screen.getByTestId("chat-response")).toHaveTextContent("Trợ lý VAB");
    expect(screen.queryByTestId("grounding")).not.toBeInTheDocument();
    expect(screen.queryByText("Vấn đề xác định")).not.toBeInTheDocument();
    expect(screen.queryByText("Hướng xử lý đề xuất")).not.toBeInTheDocument();
    expect(screen.queryByText("Nguồn trích dẫn")).not.toBeInTheDocument();
  });

  it("renders insufficient evidence as a concise explanation instead of an assessment block", () => {
    render(
      <AssistantResponseView
        response={groundedResponse("INTERNAL_KNOWLEDGE", insufficient(false), 0)}
      />
    );
    expect(screen.getByTestId("grounded-insufficient")).toHaveAttribute(
      "data-grounding-status",
      "INSUFFICIENT"
    );
    expect(screen.getByText(/Chưa tìm thấy đủ tài liệu nội bộ được phê duyệt/)).toBeInTheDocument();
    expect(screen.queryByText("Vấn đề xác định")).not.toBeInTheDocument();
    expect(screen.queryByText("Đánh giá")).not.toBeInTheDocument();
    expect(screen.queryByText("Nguồn trích dẫn")).not.toBeInTheDocument();
  });

  it("keeps internal-policy grounding and compact citations visible", () => {
    const answer = insufficient(false);
    answer.assessment = {
      text: "Nhân viên cần đối chiếu giấy tờ nhận dạng còn hiệu lực.",
      citationIds: ["chunk-1"]
    };
    answer.citations = ["chunk-1"];
    answer.groundingStatus = "STRONG";
    answer.escalation = null;
    render(
      <AssistantResponseView
        response={groundedResponse("INTERNAL_KNOWLEDGE", answer, 1)}
        sources={[
          {
            id: "chunk-1",
            citationId: "citation-1",
            documentId: "document-1",
            documentVersionId: "version-1",
            title: "Quy trình xác minh",
            version: 2,
            content: "Đối chiếu giấy tờ nhận dạng.",
            classification: "INTERNAL",
            documentType: "SOP",
            effectiveAt: null,
            pageNumber: 2,
            sheetName: null,
            section: "2",
            heading: "Xác minh",
            externalAllowed: false,
            score: 0.9,
            label: "Quy trình xác minh · trang 2"
          }
        ]}
      />
    );
    expect(screen.getByText(answer.assessment.text)).toBeInTheDocument();
    expect(screen.getByTestId("grounding")).toHaveAttribute("data-grounding-status", "STRONG");
    expect(screen.getByTestId("grounding")).toHaveTextContent("Đã đối chiếu nguồn nội bộ");
    expect(screen.getByText("Nguồn trích dẫn")).toBeInTheDocument();
    expect(screen.getByTestId("citation")).toHaveTextContent("Quy trình xác minh · trang 2");
  });
});
