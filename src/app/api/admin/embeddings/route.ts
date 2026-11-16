import { NextResponse } from "next/server";
import { authorizeApi } from "@/modules/auth/application/api-authorization";
import { embedEligibleChunks } from "@/modules/rag/application/embeddings";
import { getDb } from "@/modules/database/client";
import { sql } from "drizzle-orm";
import { handleAdminApiError } from "@/modules/admin/application/api-errors";
import { verifyRequestOrigin } from "@/modules/security/application/origin-guard";

export async function GET() {
  const auth = await authorizeApi("admin:access");
  if (auth.response) return auth.response;

  try {
    const counts = await getDb().execute(
      sql`select embedding_status as status,count(*)::int as count from document_chunks group by embedding_status`
    );
    return NextResponse.json(counts);
  } catch (error) {
    return handleAdminApiError(error, "embeddings:get", {
      status: 503,
      fallbackMessage: "Dịch vụ thống kê embedding tạm thời không khả dụng."
    });
  }
}

export async function POST(request: Request) {
  const originResult = verifyRequestOrigin(request);
  if (!originResult.valid) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin.", code: "FORBIDDEN_ORIGIN", message: "Nguồn gốc yêu cầu không hợp lệ." },
      { status: 403 }
    );
  }

  const auth = await authorizeApi("admin:access");
  if (auth.response) return auth.response;

  try {
    const result = await embedEligibleChunks({ limit: 50, signal: request.signal });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      {
        error: "Dịch vụ embedding tạm thời không khả dụng.",
        code: "EMBEDDING_FAILED",
        message: "Dịch vụ embedding tạm thời không khả dụng."
      },
      { status: 503 }
    );
  }
}
