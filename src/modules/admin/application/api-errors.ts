import { NextResponse } from "next/server";

/**
 * Standard known domain errors from delegation-service and admin-service.
 * Maps known error code prefixes to safe, localized Vietnamese messages.
 */
export const KNOWN_ADMIN_DOMAIN_ERRORS: Record<string, { message: string; status: number }> = {
  // Delegation lifecycle domain errors
  CANNOT_DELEGATE_TO_SELF: {
    message: "Người ủy quyền và người được ủy quyền không thể trùng nhau.",
    status: 400
  },
  INVALID_DATE: {
    message: "Thời gian hiệu lực không hợp lệ.",
    status: 400
  },
  INVALID_WINDOW: {
    message: "Thời điểm kết thúc phải sau thời điểm bắt đầu.",
    status: 400
  },
  WINDOW_ALREADY_EXPIRED: {
    message: "Thời điểm kết thúc phải trong tương lai.",
    status: 400
  },
  REASON_REQUIRED: {
    message: "Vui lòng nhập lý do ủy quyền hợp lệ (tối thiểu 3 ký tự).",
    status: 400
  },
  DELEGATOR_NOT_FOUND_OR_INACTIVE: {
    message: "Người ủy quyền không tồn tại hoặc đã bị vô hiệu hóa.",
    status: 400
  },
  DELEGATEE_NOT_FOUND_OR_INACTIVE: {
    message: "Người được ủy quyền không tồn tại hoặc đã bị vô hiệu hóa.",
    status: 400
  },
  DELEGATOR_HAS_NO_AUTHORITY: {
    message: "Người ủy quyền không có quyền hạn nào trong hệ thống.",
    status: 400
  },
  RESTRICTED_GROUPS_NOT_DELEGATABLE: {
    message: "Nhóm giới hạn (Restricted Groups) không thể ủy quyền.",
    status: 400
  },
  INVALID_DELEGATION_SCOPE: {
    message: "Phạm vi ủy quyền không hợp lệ.",
    status: 400
  },
  ORG_UNIT_REQUIRED_FOR_SCOPED_AUTHORITY: {
    message: "Chức vụ, độ mật và phạm vi truy cập phải gắn với đơn vị tổ chức.",
    status: 400
  },
  DELEGATOR_LACKS_ORG_AUTHORITY: {
    message: "Người ủy quyền không thuộc đơn vị được ủy quyền.",
    status: 400
  },
  DELEGATOR_LACKS_POSITION_AUTHORITY: {
    message: "Người ủy quyền không nắm giữ chức vụ được ủy quyền.",
    status: 400
  },
  DELEGATOR_LACKS_ACCESS_SCOPE: {
    message: "Phạm vi được ủy quyền vượt quá phạm vi của người ủy quyền.",
    status: 400
  },
  DELEGATOR_LACKS_ROLE_AUTHORITY: {
    message: "Người ủy quyền không có vai trò nghiệp vụ được ủy quyền.",
    status: 400
  },
  DELEGATOR_LACKS_CLEARANCE: {
    message: "Cấp độ bảo mật yêu cầu vượt quá cấp độ của người ủy quyền.",
    status: 400
  },
  RESTRICTED_CLEARANCE_REQUIRES_APPROVAL: {
    message: "Ủy quyền độ mật RESTRICTED bắt buộc phải có người phê duyệt.",
    status: 400
  },
  APPROVER_IDENTITY_MISMATCH: {
    message: "Người phê duyệt phải là người đang thực hiện thao tác.",
    status: 400
  },
  APPROVER_CANNOT_BE_DELEGATEE: {
    message: "Người nhận ủy quyền không thể tự phê duyệt.",
    status: 400
  },
  APPROVER_NOT_FOUND_OR_INACTIVE: {
    message: "Người phê duyệt không hợp lệ hoặc đã bị vô hiệu hóa.",
    status: 400
  },
  APPROVER_INSUFFICIENT_CLEARANCE: {
    message: "Người phê duyệt phải có mức bảo mật tối thiểu RESTRICTED.",
    status: 400
  },
  UNAUTHORIZED_DELEGATION: {
    message: "Thẩm quyền ủy quyền vượt quá quyền hạn hiện tại của người ủy quyền.",
    status: 400
  },
  DELEGATION_NOT_FOUND: {
    message: "Ủy quyền không tồn tại.",
    status: 404
  },
  DELEGATION_NOT_ACTIVE_OR_EXPIRED: {
    message: "Ủy quyền đã bị hủy hoặc hết hạn.",
    status: 400
  },
  DELEGATION_NOT_PENDING_APPROVAL: {
    message: "Ủy quyền không ở trạng thái chờ duyệt.",
    status: 400
  },

  // Admin service entity lookups (404)
  USER_NOT_FOUND: {
    message: "Không tìm thấy người dùng.",
    status: 404
  },
  DOCUMENT_NOT_FOUND: {
    message: "Không tìm thấy tài liệu.",
    status: 404
  },
  ORG_UNIT_NOT_FOUND: {
    message: "Không tìm thấy đơn vị tổ chức.",
    status: 404
  },
  OWNER_ORG_UNIT_NOT_FOUND: {
    message: "Không tìm thấy đơn vị sở hữu tài liệu.",
    status: 404
  },
  POSITION_NOT_FOUND: {
    message: "Không tìm thấy chức vụ.",
    status: 404
  },

  // Admin service validation errors (400)
  INVALID_ORG_UNIT_ID: {
    message: "Mã đơn vị tổ chức không hợp lệ.",
    status: 400
  },
  INVALID_POSITION_ID: {
    message: "Mã chức vụ không hợp lệ.",
    status: 400
  },
  INVALID_FUNCTIONAL_ROLE_ID: {
    message: "Mã vai trò chức năng không hợp lệ.",
    status: 400
  },
  INVALID_RESTRICTED_GROUP_ID: {
    message: "Mã nhóm giới hạn không hợp lệ.",
    status: 400
  },
  INVALID_USER_ID: {
    message: "Mã người dùng không hợp lệ.",
    status: 400
  },
  INVALID_ASSIGNMENT_DATA: {
    message: "Dữ liệu phân quyền người dùng không hợp lệ.",
    status: 400
  },
  INVALID_POLICY_DATA: {
    message: "Dữ liệu chính sách tài liệu không hợp lệ.",
    status: 400
  },
  MISSING_REQUIRED_FIELDS: {
    message: "Vui lòng cung cấp đầy đủ thông tin bắt buộc.",
    status: 400
  },
  MISSING_SIMULATION_TARGET: {
    message: "Vui lòng chọn người dùng và tài liệu để mô phỏng.",
    status: 400
  }
};

export const DEFAULT_SAFE_ERROR_MESSAGE = "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.";
export const DEFAULT_SAFE_UNAVAILABLE_MESSAGE =
  "Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.";

// Strict allowlist of standard ECMAScript / Node error names for sanitized logging
const SAFE_ERROR_NAME_ALLOWLIST = new Set([
  "Error",
  "TypeError",
  "RangeError",
  "SyntaxError",
  "ReferenceError",
  "URIError",
  "EvalError"
]);

/**
 * Classifies an error into a safe, bounded internal category string.
 * Strips arbitrary error.name strings to prevent log injection or sentinel leakage.
 */
function getSafeErrorClassification(error: unknown): string {
  if (error instanceof Error) {
    return SAFE_ERROR_NAME_ALLOWLIST.has(error.name) ? error.name : "CustomError";
  }
  return typeof error === "string" ? "StringError" : "NonError";
}

/**
 * Validates and sanitizes a string identifier for server logs (context, correlationId).
 * Enforces a strict alphanumeric + delimiter pattern, falling back to a safe default.
 */
function sanitizeLogIdentifier(val: unknown, fallback: string): string {
  if (typeof val === "string" && /^[a-zA-Z0-9:_-]{1,64}$/.test(val)) {
    return val;
  }
  return fallback;
}

/**
 * Checks whether an error is a known domain error from business services.
 * Strictly uses Object.hasOwn to prevent matching inherited properties (e.g. constructor, toString, __proto__).
 */
export function parseDomainError(
  error: unknown
): { code: string; message: string; status: number } | null {
  if (!error || !(error instanceof Error)) return null;

  // Domain errors from services may be "CODE" or "CODE: Description"
  const colonIndex = error.message.indexOf(":");
  const code = colonIndex > 0 ? error.message.slice(0, colonIndex).trim() : error.message.trim();

  // Strict own-property check prevents prototype property matches
  if (!Object.hasOwn(KNOWN_ADMIN_DOMAIN_ERRORS, code)) {
    return null;
  }

  const entry = KNOWN_ADMIN_DOMAIN_ERRORS[code];
  if (
    !entry ||
    typeof entry.status !== "number" ||
    entry.status < 400 ||
    entry.status >= 500 ||
    typeof entry.message !== "string"
  ) {
    return null;
  }

  return {
    code,
    message: entry.message,
    status: entry.status
  };
}

/**
 * Centralized, sanitized admin API error handler.
 * - Extracts known domain validation errors and returns structured 400/404 with safe Vietnamese copy.
 * - Catches unexpected database, network, or server exceptions and returns generic 500/503.
 * - NEVER leaks raw SQL, database host/credentials, stack trace, or unhandled Error.message.
 * - Emits sanitized console log with bounded error classification and trusted identifiers.
 */
export function handleAdminApiError(
  error: unknown,
  context: string,
  options?: {
    status?: number;
    fallbackMessage?: string;
    correlationId?: string;
  }
): NextResponse<{ error: string; code: string; message: string }> {
  const safeContext = sanitizeLogIdentifier(context, "admin-handler");
  const safeCorrelationId = sanitizeLogIdentifier(
    options?.correlationId,
    `adm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  );

  const domainError = parseDomainError(error);

  if (domainError) {
    // Known domain / validation failure -> safe client response with appropriate 4xx code
    console.warn(`[AdminApi:${safeContext}] ${domainError.code} (ref: ${safeCorrelationId})`);
    return NextResponse.json(
      {
        error: domainError.message,
        code: domainError.code,
        message: domainError.message
      },
      { status: domainError.status }
    );
  }

  // Unexpected exception / query failure / database connection breakdown
  const status =
    typeof options?.status === "number" && options.status >= 400 && options.status <= 599
      ? options.status
      : 500;
  const safeMessage =
    options?.fallbackMessage ??
    (status === 503 ? DEFAULT_SAFE_UNAVAILABLE_MESSAGE : DEFAULT_SAFE_ERROR_MESSAGE);
  const errorCode = status === 503 ? "SERVICE_UNAVAILABLE" : "INTERNAL_SERVER_ERROR";

  // Sanitized logging: Record event code and bounded classification without printing raw error.name or message
  const errorType = getSafeErrorClassification(error);
  console.error(`[AdminApi:${safeContext}] ${errorCode} (${errorType}, ref: ${safeCorrelationId})`);

  return NextResponse.json(
    {
      error: safeMessage,
      code: errorCode,
      message: safeMessage
    },
    { status }
  );
}
