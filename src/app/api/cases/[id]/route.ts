import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { getCaseDetail, updateCase, CaseError } from "@/modules/cases/application/service";
import { CASE_STATUSES } from "@/modules/cases/domain/types";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, context: Context) {
  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success)
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    return Response.json(await getCaseDetail(auth.user, id), {
      headers: { "Cache-Control": "no-store" }
    });
  } catch {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}

export async function PATCH(request: Request, context: Context) {
  const originCheck = verifyRequestOrigin(request);
  if (!originCheck.valid) {
    return Response.json(
      { error: "FORBIDDEN_ORIGIN", message: "Yêu cầu bị từ chối do nguồn gốc không hợp lệ." },
      { status: 403 }
    );
  }

  const auth = await authorizeApi("workspace:access");
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const parsed = z
    .object({
      title: z.string().trim().min(1).max(180).optional(),
      description: z.string().trim().max(4000).optional(),
      priority: z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]).optional(),
      status: z.enum(CASE_STATUSES).optional(),
      assignedToId: z.uuid().optional(),
      resolution: z.string().trim().max(4000).optional(),
      escalationReason: z.string().trim().max(500).optional(),
      targetDepartmentId: z.uuid().optional()
    })
    .refine((value) => Object.values(value).some((item) => item !== undefined))
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success || !z.uuid().safeParse(id).success)
    return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  try {
    return Response.json(await updateCase(auth.user, id, parsed.data));
  } catch (error) {
    const status = error instanceof CaseError ? error.status : 404;
    return Response.json(
      { error: status === 404 ? "NOT_FOUND" : (error as Error).message },
      { status }
    );
  }
}
