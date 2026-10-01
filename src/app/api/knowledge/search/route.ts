import { z } from "zod";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { searchKnowledge } from "@/modules/knowledge/application/search";

export async function GET(request: Request) {
  const auth = await authorizeApi("documents:read");
  if (auth.response) return auth.response;
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = z
    .object({
      q: z.string().trim().min(2).max(500),
      mode: z.enum(["lexical", "vector", "hybrid"]).default("hybrid"),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(20),
      departmentId: z.uuid().optional(),
      documentType: z.string().max(40).optional(),
      classification: z.enum(["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"]).optional(),
      status: z.string().max(40).optional(),
      effectiveFrom: z.iso.datetime().optional(),
      effectiveTo: z.iso.datetime().optional(),
      tag: z.string().trim().max(60).optional(),
      historical: z
        .enum(["true", "false"])
        .default("false")
        .transform((value) => value === "true")
    })
    .safeParse(params);
  if (!parsed.success) return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  const { q, mode, page, pageSize, ...filters } = parsed.data;
  return Response.json(await searchKnowledge(auth.user, q, { mode, page, pageSize, filters }), {
    headers: { "Cache-Control": "private, no-store" }
  });
}
