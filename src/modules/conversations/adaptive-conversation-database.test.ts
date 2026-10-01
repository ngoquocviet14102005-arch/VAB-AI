// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { FakeLlmProvider } from "@/modules/ai/infrastructure/providers";
import { attach } from "./application/attachments";
import { ask, createConversation, deleteConversation } from "./application/service";
import { retrieve } from "@/modules/rag/application/retrieval";
import { insufficient } from "@/modules/rag/application/answer";

const suite = process.env.DATABASE_URL ? describe : describe.skip;
const operations: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "employee@demo.local",
  firstName: "An",
  lastName: "Nguyễn",
  roles: ["EMPLOYEE"],
  departmentIds: ["10000000-0000-4000-8000-000000000001"],
  departmentCodes: ["OPERATIONS"]
};
const credit: AuthenticatedUser = {
  ...operations,
  id: "00000000-0000-4000-8000-000000000004",
  email: "credit.employee@demo.local",
  departmentIds: ["10000000-0000-4000-8000-000000000002"],
  departmentCodes: ["CREDIT"]
};

process.env.AI_PROVIDER = "fake";
process.env.AI_MODEL = "deterministic-grounded-v1";
process.env.EMBEDDING_PROVIDER = "fake";
process.env.EMBEDDING_MODEL = "deterministic-hash-v1";

suite("adaptive conversation orchestration", () => {
  let conversationId = "";
  beforeEach(async () => {
    conversationId = (await createConversation(operations, "Synthetic adaptive conversation")).id;
  });
  afterEach(async () => {
    if (conversationId) await deleteConversation(operations, conversationId);
  });

  function retrievalCounter() {
    let calls = 0;
    return {
      get calls() {
        return calls;
      },
      run: (async (...args: Parameters<typeof retrieve>) => {
        calls++;
        return retrieve(...args);
      }) as typeof retrieve
    };
  }

  it("answers a greeting naturally without retrieval or an LLM call", async () => {
    const counter = retrievalCounter();
    const result = await ask(operations, conversationId, "Xin chào", {
      retriever: counter.run,
      llm: {
        async complete() {
          throw new Error("LLM_MUST_NOT_RUN");
        }
      }
    });
    expect(result.response).toMatchObject({ kind: "CHAT", mode: "CONVERSATIONAL" });
    expect(result.content).toContain("Xin chào");
    expect(counter.calls).toBe(0);
  });

  it("answers product help from the manifest without retrieval or hidden configuration", async () => {
    const counter = retrievalCounter();
    const result = await ask(operations, conversationId, "Bạn có thể làm gì?", {
      retriever: counter.run,
      llm: {
        async complete() {
          throw new Error("LLM_MUST_NOT_RUN");
        }
      }
    });
    expect(result.response).toMatchObject({ kind: "CHAT", mode: "PRODUCT_HELP" });
    expect(result.content).toContain("trợ lý công việc nội bộ");
    expect(result.content).not.toMatch(/API_KEY|DATABASE_URL|system prompt/i);
    expect(counter.calls).toBe(0);
  });

  it.each([
    "Viết lại email này giúp tôi: cuộc họp chuyển sang 3 giờ",
    "Dịch sang tiếng Anh: Xin chào"
  ])("handles general workplace assistance without retrieval: %s", async (query) => {
    const counter = retrievalCounter();
    const result = await ask(operations, conversationId, query, {
      retriever: counter.run,
      llm: new FakeLlmProvider()
    });
    expect(result.response).toMatchObject({ kind: "CHAT", mode: "GENERAL_WORK_ASSIST" });
    expect(result.content.length).toBeGreaterThan(10);
    expect(counter.calls).toBe(0);
    expect(result.sources).toEqual([]);
  });

  it("preserves meaning, context, audience and formality for rewrite requests", async () => {
    const counter = retrievalCounter();
    let systemInstruction = "";
    const result = await ask(
      operations,
      conversationId,
      "Viết lại cho rõ ràng hơn: Báo cáo tiến độ sẽ được gửi cho nhóm dự án trước 15 giờ.",
      {
        retriever: counter.run,
        llm: {
          name: "synthetic-rewrite",
          external: false,
          async complete(input) {
            systemInstruction = input.messages[0].content;
            const answer = insufficient(false);
            answer.assessment.text = "Báo cáo tiến độ sẽ được gửi cho nhóm dự án trước 15 giờ.";
            answer.escalation = null;
            return { text: JSON.stringify(answer), model: "synthetic-rewrite-v1" };
          }
        }
      }
    );
    expect(result.content).toBe("Báo cáo tiến độ sẽ được gửi cho nhóm dự án trước 15 giờ.");
    expect(result.content).not.toMatch(/kính gửi|xin chào|quý anh\/chị/i);
    expect(systemInstruction).toContain("preserve the user's original meaning");
    expect(systemInstruction).toContain("never invent a greeting, recipient");
    expect(counter.calls).toBe(0);
  });

  it("summarizes a scanned user attachment without treating it as approved knowledge", async () => {
    const upload = await attach(
      operations,
      conversationId,
      new File(["Synthetic meeting notes: prepare the weekly service summary."], "notes.txt", {
        type: "text/plain"
      })
    );
    const counter = retrievalCounter();
    const result = await ask(operations, conversationId, "Tóm tắt tệp này", {
      attachmentIds: [upload.id],
      retriever: counter.run,
      llm: new FakeLlmProvider()
    });
    expect(result.response).toMatchObject({ kind: "CHAT", mode: "ATTACHMENT_ASSIST" });
    expect(result.content).toContain("weekly service summary");
    expect(result.response.kind === "CHAT" && result.response.notice).toContain(
      "không tự trở thành tri thức đã phê duyệt"
    );
    expect(counter.calls).toBe(0);
    expect(result.sources).toEqual([]);
  });

  it("keeps internal SOP questions on strict RAG with citations", async () => {
    const counter = retrievalCounter();
    const result = await ask(
      operations,
      conversationId,
      "Quy trình hiện hành xử lý khóa OTP tổng hợp là gì?",
      { retriever: counter.run, llm: new FakeLlmProvider() }
    );
    expect(result.response).toMatchObject({
      kind: "GROUNDED",
      mode: "INTERNAL_KNOWLEDGE",
      groundingStatus: "STRONG"
    });
    expect(counter.calls).toBe(1);
    expect(result.sources.length).toBeGreaterThan(0);
    expect(result.response.citations.length).toBeGreaterThan(0);
  });

  it("abstains when approved internal evidence is missing", async () => {
    const result = await ask(
      operations,
      conversationId,
      "What is the approved procedure for synthetic unicorn care?",
      {
        retriever: async () => ({
          sources: [],
          vectorFailed: false,
          embeddingTokens: undefined
        }),
        llm: {
          async complete() {
            throw new Error("LLM_MUST_NOT_RUN_WITHOUT_APPROVED_EVIDENCE");
          }
        }
      }
    );
    expect(result.response).toMatchObject({
      kind: "GROUNDED",
      mode: "INTERNAL_KNOWLEDGE",
      groundingStatus: "INSUFFICIENT"
    });
    expect(result.sources).toEqual([]);
  });

  it("uses the prior answer for an edit follow-up without rerunning retrieval", async () => {
    const prior = await ask(operations, conversationId, "Quy trình xác minh danh tính là gì?", {
      llm: new FakeLlmProvider()
    });
    const counter = retrievalCounter();
    let receivedPriorContent = false;
    const result = await ask(operations, conversationId, "Ngắn hơn", {
      retriever: counter.run,
      llm: {
        name: "synthetic-edit",
        external: false,
        async complete(input) {
          receivedPriorContent = input.messages.some(
            (message) => message.role === "assistant" && message.content === prior.content
          );
          const answer = insufficient(false);
          answer.assessment.text = "Bản rút gọn từ câu trả lời trước.";
          answer.escalation = null;
          return { text: JSON.stringify(answer), model: "synthetic-edit-v1" };
        }
      }
    });
    expect(result.response).toMatchObject({ kind: "CHAT", mode: "GENERAL_WORK_ASSIST" });
    expect(result.content).toBe("Bản rút gọn từ câu trả lời trước.");
    expect(receivedPriorContent).toBe(true);
    expect(counter.calls).toBe(0);
  });

  it("labels a general banking explanation as non-policy", async () => {
    const result = await ask(operations, conversationId, "Giải thích khái niệm lãi suất đơn", {
      llm: new FakeLlmProvider()
    });
    expect(result.response).toMatchObject({ kind: "CHAT", mode: "GENERAL_WORK_ASSIST" });
    expect(result.response.kind === "CHAT" && result.response.notice).toContain(
      "không phải quy định"
    );
  });

  it("preserves department authorization for internal retrieval", async () => {
    const creditConversation = (
      await createConversation(credit, "Synthetic adaptive authorization")
    ).id;
    try {
      const result = await ask(
        credit,
        creditConversation,
        "Quy trình hiện hành xử lý khóa OTP tổng hợp là gì?",
        { llm: new FakeLlmProvider() }
      );
      expect(
        result.sources.some(
          (source) => source.documentId === "30000000-0000-4000-8000-000000000010"
        )
      ).toBe(false);
    } finally {
      await deleteConversation(credit, creditConversation);
    }
  });
});
