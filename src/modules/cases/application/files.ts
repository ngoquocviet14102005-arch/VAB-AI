import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { getDb } from "@/modules/database/client";
import { caseEvents, caseFiles } from "@/modules/database/schema";
import { validateUploadedFile } from "@/modules/files/application/file-validation";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";
import { DevelopmentFileScanner } from "@/modules/security/infrastructure/dev-file-scanner";
import { auditService } from "@/modules/audit/application/audit-service";
import { canManageCase } from "./policy";
import { CaseError, getAuthorizedCase } from "./service";

export async function uploadCaseFile(user: AuthenticatedUser, caseId: string, file: File) {
  const caseRecord = await getAuthorizedCase(user, caseId);
  if (!canManageCase(user, caseRecord)) throw new CaseError("NOT_FOUND", 404);
  const valid = await validateUploadedFile({
    bytes: new Uint8Array(await file.arrayBuffer()),
    fileName: file.name,
    claimedMimeType: file.type,
    maximumBytes: 10 * 1024 * 1024
  });
  const quarantine = `quarantine/cases/${caseId}/${randomUUID()}/${valid.fileName}`;
  const destination = `temporary/cases/${caseId}/${randomUUID()}/${valid.fileName}`;
  await objectStorage.put(quarantine, valid.bytes, valid.mimeType);
  try {
    const scan = await new DevelopmentFileScanner(objectStorage).scan({
      storageKey: quarantine,
      mimeType: valid.mimeType,
      fileName: valid.fileName
    });
    if (!scan.safe) throw new CaseError("SCAN_REJECTED", 400);
    await objectStorage.move(quarantine, destination);
    const result = await getDb().transaction(async (tx) => {
      const [stored] = await tx
        .insert(caseFiles)
        .values({
          caseId,
          storageKey: destination,
          fileName: valid.fileName,
          mimeType: valid.mimeType,
          byteSize: valid.bytes.length,
          uploadedById: user.id,
          scanStatus: "COMPLETED",
          checksumSha256: valid.checksumSha256,
          scannerProvider: scan.provider,
          scannerResult: {
            safe: scan.safe,
            productionReady: scan.productionReady,
            scannedAt: scan.scannedAt.toISOString()
          }
        })
        .returning({
          id: caseFiles.id,
          fileName: caseFiles.fileName,
          mimeType: caseFiles.mimeType,
          byteSize: caseFiles.byteSize,
          scanStatus: caseFiles.scanStatus,
          createdAt: caseFiles.createdAt
        });
      await tx.insert(caseEvents).values({
        caseId,
        actorId: user.id,
        type: "ATTACHMENT_ADDED",
        payload: { fileId: stored.id, mimeType: stored.mimeType, byteSize: stored.byteSize }
      });
      return stored;
    });
    await auditService.record({
      actorId: user.id,
      action: "CASE_FILE_UPLOADED",
      resourceType: "case_file",
      resourceId: result.id,
      outcome: "SUCCESS",
      metadata: { byteSize: result.byteSize }
    });
    return result;
  } catch (error) {
    await objectStorage.delete(quarantine);
    await objectStorage.delete(destination);
    if (error instanceof CaseError) throw error;
    throw new CaseError("ATTACHMENT_FAILED", 400);
  }
}

export async function getCaseFile(user: AuthenticatedUser, caseId: string, fileId: string) {
  await getAuthorizedCase(user, caseId);
  const [file] = await getDb()
    .select()
    .from(caseFiles)
    .where(and(eq(caseFiles.id, fileId), eq(caseFiles.caseId, caseId)));
  if (!file || file.scanStatus !== "COMPLETED") throw new CaseError("NOT_FOUND", 404);
  return file;
}

export async function removeCaseFile(user: AuthenticatedUser, caseId: string, fileId: string) {
  const caseRecord = await getAuthorizedCase(user, caseId);
  if (!canManageCase(user, caseRecord)) throw new CaseError("NOT_FOUND", 404);
  const file = await getCaseFile(user, caseId, fileId);
  await objectStorage.delete(file.storageKey);
  await getDb().transaction(async (tx) => {
    await tx.delete(caseFiles).where(and(eq(caseFiles.id, fileId), eq(caseFiles.caseId, caseId)));
    await tx.insert(caseEvents).values({
      caseId,
      actorId: user.id,
      type: "ATTACHMENT_REMOVED",
      payload: { fileId }
    });
  });
}
