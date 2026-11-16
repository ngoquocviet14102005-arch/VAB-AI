import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { createCase, listCases } from "@/modules/cases/application/service";
import { CASE_STATUSES } from "@/modules/cases/domain/types";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

const priority = z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]);
export async function GET(request: Request) {
  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const params = new URL(request.url).searchParams;
  const parsed = z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(20),
      status: z.enum(CASE_STATUSES).optional(),
      search: z.string().trim().max(120).optional()
    })
    .safeParse(Object.fromEntries(params));
  if (!parsed.success) return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  return Response.json(await listCases(auth.user, parsed.data), {
    headers: { "Cache-Control": "no-store" }
  });
}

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
      title: z.string().trim().min(1).max(180),
      description: z.string().trim().max(4000).optional(),
      priority: priority.optional(),
      departmentId: z.uuid().optional(),
      conversationId: z.uuid().optional(),
      selectedMessageIds: z.array(z.uuid()).max(100).optional()
    })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  try {
    return Response.json(await createCase(auth.user, parsed.data), { status: 201 });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
