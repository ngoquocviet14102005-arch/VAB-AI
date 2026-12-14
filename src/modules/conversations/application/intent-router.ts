export const conversationModes = [
  "CONVERSATIONAL",
  "PRODUCT_HELP",
  "GENERAL_WORK_ASSIST",
  "ATTACHMENT_ASSIST",
  "INTERNAL_KNOWLEDGE",
  "CASE_CONTEXT",
  "OUT_OF_SCOPE"
] as const;

export type ConversationMode = (typeof conversationModes)[number];

export type IntentDecision = {
  mode: ConversationMode;
  requiresKnowledge: boolean;
  reusePriorAnswer: boolean;
  generalKnowledgeNotice: boolean;
  /**
   * Banking question the keyword rules could not place: the service checks the knowledge base first and
   * answers from approved sources when any match, otherwise it answers as general knowledge.
   */
  probeKnowledge?: boolean;
  reason:
    | "UNSAFE_OR_UNSUPPORTED"
    | "SOCIAL_TURN"
    | "PRODUCT_CAPABILITY"
    | "FOLLOW_UP_TRANSFORM"
    | "USER_ATTACHMENT"
    | "INTERNAL_GUIDANCE"
    | "CASE_LINKED"
    | "GENERAL_WORK";
};

function normalized(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const socialTurn =
  /^(xin chao|chao( ban)?|hello|hi|hey|cam on( nhe| ban)?|thanks?|thank you|hom nay ho tro toi nhe|ban khoe khong|may gio|may gio roi|bay gio la may gio|ngay may|hom nay ngay may|hom nay la ngay bao nhieu|hom nay la thu may|thoi gian hien tai|what time is it|current time|today('s)? date)[.!? ]*$/i;
const productHelp =
  /\b(vab la gi|vab intelligence|ban co the lam gi|what can you do|rag la gi|rag hoat dong|cach dung knowledge|knowledge dung|case dung|tai tai lieu o dau|tai lieu o dau|cach tao case|cach tai|huong dan su dung vab)\b/i;
const followUpTransform =
  /^(ngan hon|viet (lai )?de hieu hon|viet (lai )?trang trong hon|dich sang (tieng )?(anh|viet)|translate (it )?(to|into) (english|vietnamese)|lap thanh bang|chuyen thanh bang|cho thanh bang|rut gon|tom tat lai|rewrite it|make it shorter|shorter)[.!? ]*$/i;
const attachmentAction =
  /\b(tom tat|summari[sz]e|giai thich|explain|trich xuat|extract|so sanh|compare|phan tich|analy[sz]e|dich|translate|viet lai|rewrite)\b/i;
const internalGuidance =
  /\b(quy trinh|quy dinh|chinh sach|noi bo|sop|policy|procedure|regulation|approved guidance|approved procedure|approved handling|internal guidance|identity evidence|xac minh danh tinh|tai lieu phe duyet|theo tai lieu|nhan vien (can|phai|nen)|what should staff|xu ly the nao|huong dan nghiep vu|kiem tra quy dinh|cac buoc|buoc (xu ly|thuc hien)|thu tuc|dieu kien (de|mo|cap|vay|ap dung)|ho so (can|gom|mo|giai ngan|vay|de nghi)|bieu phi|muc phi|phi (dich vu|chuyen|thuong nien|giao dich)|han muc|thong tu|nghi dinh|quyet dinh|cong van|cam nang|huong dan (su dung|thuc hien|quy trinh)|vab direct|ibank|giai ngan|bao lanh|thu ho|chung chi tien gui|mau bieu|phu luc|dieu khoan)\b/i;
const generalWork =
  /\b(viet lai|rewrite|dich|translate|tom tat|summari[sz]e|soan|draft|email|tin nhan|message|brainstorm|y tuong|cau truc|structure|ghi chu|notes|giai thich|explain|khai niem|concept|thuat ngu|terminology)\b/i;
const caseDiscussion =
  /\b(case|ho so|vu viec|truong hop nay|khach nay|bang chung|evidence|tinh huong nay)\b/i;
const generalBanking =
  /\b(ngan hang|banking|tin dung|credit|lai suat|interest|chuyen khoan|transfer|the tin dung|tai khoan|account|smart banking)\b/i;
/** Question wording plus a banking/product word: worth checking the approved knowledge base first. */
const bankingQuestion =
  /\b(vab|khach hang|doanh nghiep|ca nhan|to chuc|chi nhanh|phong giao dich|the |phi|tien gui|vay|khoan vay|giao dich|thanh toan|nop|rut|mo |dong |khoa |ma pin|otp|ung dung|app|internet banking|mobile banking)\b.*\b(gi|nao|the nao|ra sao|bao nhieu|bao lau|khi nao|o dau|co duoc|duoc khong|can gi|lam sao)\b|\b(gi|nao|the nao|ra sao|bao nhieu|bao lau|khi nao|o dau|co duoc|duoc khong|can gi|lam sao)\b.*\b(vab|khach hang|doanh nghiep|the |phi|tien gui|vay|giao dich|thanh toan|tai khoan)\b/i;
const unsupportedRequest =
  /\b(malware|phishing|hack an account|bypass security|illegal access|du doan ty so|sports score|cong thuc nau an|recipe|xem boi|boi toan)\b/i;

export function routeConversationIntent(input: {
  query: string;
  hasAttachments: boolean;
  hasCaseContext: boolean;
  previousMode?: ConversationMode;
  hasPriorAssistant: boolean;
  unsafe: boolean;
}): IntentDecision {
  const query = normalized(input.query);
  if (input.unsafe || unsupportedRequest.test(query))
    return {
      mode: "OUT_OF_SCOPE",
      requiresKnowledge: false,
      reusePriorAnswer: false,
      generalKnowledgeNotice: false,
      reason: "UNSAFE_OR_UNSUPPORTED"
    };
  if (socialTurn.test(query))
    return {
      mode: "CONVERSATIONAL",
      requiresKnowledge: false,
      reusePriorAnswer: false,
      generalKnowledgeNotice: false,
      reason: "SOCIAL_TURN"
    };
  if (productHelp.test(query))
    return {
      mode: "PRODUCT_HELP",
      requiresKnowledge: false,
      reusePriorAnswer: false,
      generalKnowledgeNotice: false,
      reason: "PRODUCT_CAPABILITY"
    };
  if (input.hasPriorAssistant && followUpTransform.test(query))
    return {
      mode: "GENERAL_WORK_ASSIST",
      requiresKnowledge: false,
      reusePriorAnswer: true,
      generalKnowledgeNotice: false,
      reason: "FOLLOW_UP_TRANSFORM"
    };
  const asksForInternalGuidance = internalGuidance.test(query);
  if (input.hasAttachments && attachmentAction.test(query) && !asksForInternalGuidance)
    return {
      mode: "ATTACHMENT_ASSIST",
      requiresKnowledge: false,
      reusePriorAnswer: false,
      generalKnowledgeNotice: false,
      reason: "USER_ATTACHMENT"
    };
  if (input.hasCaseContext && caseDiscussion.test(query))
    return {
      mode: "CASE_CONTEXT",
      requiresKnowledge: asksForInternalGuidance,
      reusePriorAnswer: false,
      generalKnowledgeNotice: !asksForInternalGuidance,
      reason: "CASE_LINKED"
    };
  if (
    asksForInternalGuidance ||
    (input.previousMode === "INTERNAL_KNOWLEDGE" &&
      /^(neu|con neu|truong hop|what about|what else|what should be recorded|and if|if the customer|sau do|can ghi nhan)\b/i.test(
        query
      ))
  )
    return {
      mode: "INTERNAL_KNOWLEDGE",
      requiresKnowledge: true,
      reusePriorAnswer: false,
      generalKnowledgeNotice: false,
      reason: "INTERNAL_GUIDANCE"
    };
  const writingTask = generalWork.test(query);
  return {
    mode: "GENERAL_WORK_ASSIST",
    requiresKnowledge: false,
    reusePriorAnswer: false,
    generalKnowledgeNotice: generalBanking.test(query) || !writingTask,
    probeKnowledge: !writingTask && (generalBanking.test(query) || bankingQuestion.test(query)),
    reason: "GENERAL_WORK"
  };
}
