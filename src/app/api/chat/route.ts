import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import {
  ask,
  ownedConversation,
  reserveChatRequest,
  ChatError
} from "@/modules/conversations/application/service";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return Response.json(
      { error: "FORBIDDEN_ORIGIN", message: "Yêu cầu bị từ chối do nguồn gốc không hợp lệ." },
      { status: 403 }
    );
  }

  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const parsed = z
    .object({
      conversationId: z.uuid(),
      query: z.string().trim().min(1).max(6000),
      attachmentIds: z.array(z.uuid()).max(4).optional()
    })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  try {
    await ownedConversation(auth.user, parsed.data.conversationId, true);
    await reserveChatRequest(auth.user);
  } catch (error) {
    if (error instanceof ChatError && error.status === 429)
      return Response.json(
        { error: error.code, retryAfterSeconds: error.retryAfter },
        { status: 429, headers: { "Retry-After": String(error.retryAfter) } }
      );
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const encoder = new TextEncoder();
  const abort = new AbortController();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (type: string, data: unknown) => {
        if (!abort.signal.aborted)
          controller.enqueue(encoder.encode(JSON.stringify({ type, data }) + "\n"));
      };
      try {
        const result = await ask(auth.user, parsed.data.conversationId, parsed.data.query, {
          attachmentIds: parsed.data.attachmentIds,
          rateLimitReserved: true,
          signal: AbortSignal.any([request.signal, abort.signal]),
          emit: (state) => send("state", state),
          preview: (text) => send("preview", text)
        });
        send("complete", result);
      } catch {
        send("error", { error: "REQUEST_FAILED", retryAfterSeconds: 60 });
      } finally {
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel() {
      abort.abort();
    }
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no"
    }
  });
}
