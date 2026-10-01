import "server-only";
import { randomUUID } from "node:crypto";
import { getDb } from "@/modules/database/client";
import { messages, messageAttachments } from "@/modules/database/schema";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { ownedConversation, ChatError } from "./service";
import { validateUploadedFile } from "@/modules/files/application/file-validation";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";
import { DevelopmentFileScanner } from "@/modules/security/infrastructure/dev-file-scanner";
import { parserRegistry } from "@/modules/knowledge/infrastructure/parsers";
import { piiRedactor } from "@/modules/security/application/pii";
import { loginRateLimiter } from "@/modules/security/application/contracts";
import { aiConfig } from "@/modules/ai/application/config";
export async function attach(user: AuthenticatedUser, conversationId: string, file: File) {
  await ownedConversation(user, conversationId, true);
  const rate = await loginRateLimiter.consume(
    "attachment:" + user.id,
    aiConfig().attachmentRate,
    60_000
  );
  if (!rate.allowed) throw new ChatError("RATE_LIMIT", 429, rate.retryAfterSeconds);
  if (file.size > 10 * 1024 * 1024) throw new ChatError("FILE_TOO_LARGE", 413);
  const valid = await validateUploadedFile({
    bytes: new Uint8Array(await file.arrayBuffer()),
    fileName: file.name,
    claimedMimeType: file.type,
    maximumBytes: 10 * 1024 * 1024
  });
  const key = "quarantine/chat/" + randomUUID() + "/" + valid.fileName;
  const destination = "temporary/chat/" + user.id + "/" + randomUUID() + "/" + valid.fileName;
  await objectStorage.put(key, valid.bytes, valid.mimeType);
  try {
    const scan = await new DevelopmentFileScanner(objectStorage).scan({
      storageKey: key,
      mimeType: valid.mimeType,
      fileName: valid.fileName
    });
    if (!scan.safe) throw new ChatError("SCAN_REJECTED");
    let extractedText: string | null = null;
    let extractionStatus = "VISION_UNAVAILABLE";
    if (!valid.mimeType.startsWith("image/")) {
      try {
        extractedText = (
          await piiRedactor.redact(
            (await parserRegistry.get(valid.mimeType).parse(valid.bytes)).plainText.slice(0, 12000)
          )
        ).text;
        extractionStatus = extractedText.trim() ? "READY" : "OCR_REQUIRED";
      } catch {
        extractionStatus = "EXTRACTION_FAILED";
      }
    }
    await objectStorage.move(key, destination);
    const result = await getDb().transaction(async (tx) => {
      const [message] = await tx
        .insert(messages)
        .values({ conversationId, role: "USER", content: "[Attachment evidence]" })
        .returning();
      const [attachment] = await tx
        .insert(messageAttachments)
        .values({
          messageId: message.id,
          storageKey: destination,
          fileName: valid.fileName,
          mimeType: valid.mimeType,
          byteSize: valid.bytes.length,
          scanStatus: "COMPLETED",
          extractionStatus,
          extractedText,
          checksumSha256: valid.checksumSha256
        })
        .returning();
      return { id: attachment.id, fileName: attachment.fileName, extractionStatus };
    });
    return result;
  } catch {
    await objectStorage.delete(key);
    await objectStorage.delete(destination);
    throw new ChatError("ATTACHMENT_FAILED");
  }
}
