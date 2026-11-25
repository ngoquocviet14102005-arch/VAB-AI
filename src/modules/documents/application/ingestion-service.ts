import "server-only";
import { randomUUID } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";
import { auditService } from "@/modules/audit/application/audit-service";
import { getDb } from "@/modules/database/client";
import {
  documentChunks,
  documentProcessingJobs,
  documentVersions,
  documents
} from "@/modules/database/schema";
import { objectStorage } from "@/modules/files/infrastructure/local-object-storage";
import type { ObjectStorage } from "@/modules/files/application/contracts";
import {
  validateUploadedFile,
  type ValidatedFile
} from "@/modules/files/application/file-validation";
import type { FileScanner } from "@/modules/security/application/contracts";
import { getFileScanner } from "@/modules/security/infrastructure/file-scanner-factory";
import { extractDocument } from "@/modules/knowledge/application/extraction-orchestrator";
import { createChunks } from "@/modules/knowledge/application/chunker";
import { getParserRegistry } from "@/modules/knowledge/infrastructure/parsers";
import { selectOcrProvider } from "@/modules/knowledge/infrastructure/ocr-provider-factory";
import type { OCRProvider } from "@/modules/knowledge/application/contracts";
import type { ParserRegistry } from "@/modules/knowledge/application/parser";
import type { z } from "zod";
import type { uploadMetadataSchema } from "@/modules/files/domain/allowed-files";
import { findAuthorizedDuplicate, getAuthorizedDocument } from "./document-repository";
import { processingFailureStatus } from "../domain/processing-jobs";
import { canManageDocumentsOf, DocumentManagementDeniedError } from "../domain/access-policy";

type UploadMetadata = z.infer<typeof uploadMetadataSchema>;

export class DuplicateDocumentError extends Error {
  constructor(
    readonly duplicate: { documentId: string; versionId: string; version: number; title: string }
  ) {
    super("This exact file already exists in a document you can access.");
  }
}

export class IngestionSecurityError extends Error {}

function slugify(title: string): string {
  const base = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
  return `${base || "document"}-${randomUUID().slice(0, 8)}`;
}

async function nextVersion(documentId: string): Promise<number> {
  const [latest] = await getDb()
    .select({ version: documentVersions.version })
    .from(documentVersions)
    .where(eq(documentVersions.documentId, documentId))
    .orderBy(desc(documentVersions.version))
    .limit(1);
  return (latest?.version ?? 0) + 1;
}

async function persistVersion(input: {
  user: AuthenticatedUser;
  metadata: UploadMetadata;
  file: ValidatedFile;
  storageKey: string;
  quarantineKey?: string;
  scanner: Awaited<ReturnType<FileScanner["scan"]>> | null;
  failedReason?: string;
}) {
  return getDb().transaction(async (tx) => {
    let documentId = input.metadata.documentId;
    if (documentId) {
      const authorized = await getAuthorizedDocument(input.user, documentId);
      if (!authorized) throw new Error("Document not found");
    } else {
      const [created] = await tx
        .insert(documents)
        .values({
          title: input.metadata.title,
          description: input.metadata.description,
          slug: slugify(input.metadata.title),
          type: input.metadata.documentType,
          status: "DRAFT",
          classification: input.metadata.classification,
          ownerId: input.user.id,
          ownerDepartmentId: input.metadata.departmentId,
          effectiveAt: input.metadata.effectiveAt
            ? new Date(`${input.metadata.effectiveAt}T00:00:00Z`)
            : null,
          expiresAt: input.metadata.expiresAt
            ? new Date(`${input.metadata.expiresAt}T00:00:00Z`)
            : null,
          tags: input.metadata.tags,
          aiProcessingAllowed: input.metadata.aiProcessingAllowed,
          externalAiProcessingAllowed: input.metadata.externalAiProcessingAllowed
        })
        .returning({ id: documents.id });
      documentId = created.id;
    }
    const versionNumber = await nextVersion(documentId);
    const [version] = await tx
      .insert(documentVersions)
      .values({
        documentId,
        version: versionNumber,
        storageKey: input.storageKey,
        quarantineStorageKey: input.quarantineKey,
        sourceFileName: input.file.fileName,
        mimeType: input.file.mimeType,
        byteSize: input.file.bytes.byteLength,
        checksumSha256: input.file.checksumSha256,
        status: "DRAFT",
        processingStatus: input.failedReason ? "FAILED" : "PROCESSING",
        scannerStatus: input.failedReason ? "FAILED" : "CLEAN",
        scannerProvider: input.scanner?.provider,
        scannerResult: input.scanner
          ? {
              safe: input.scanner.safe,
              productionReady: input.scanner.productionReady,
              signature: input.scanner.signature,
              reason: input.scanner.reason,
              scannedAt: input.scanner.scannedAt.toISOString()
            }
          : {},
        processingError: input.failedReason,
        createdById: input.user.id,
        changeNote: input.metadata.changeNote
      })
      .returning();
    if (!input.failedReason) {
      const [job] = await tx
        .insert(documentProcessingJobs)
        .values({ documentVersionId: version.id, status: "QUEUED", jobType: "INGEST" })
        .returning();
      return { documentId, version, job };
    }
    return { documentId, version, job: null };
  });
}

export async function ingestDocument(
  user: AuthenticatedUser,
  fileInput: { bytes: Uint8Array; fileName: string; claimedMimeType?: string },
  metadata: UploadMetadata,
  dependencies: { storage?: ObjectStorage; scanner?: FileScanner } = {}
) {
  // Uploads are department-scoped for non-ADMIN managers: the target department, and for a new version the
  // existing document's department, must both be ones this user manages.
  if (!canManageDocumentsOf(user, metadata.departmentId)) throw new DocumentManagementDeniedError();
  if (metadata.documentId) {
    const existing = await getAuthorizedDocument(user, metadata.documentId);
    if (existing && !canManageDocumentsOf(user, existing.document.ownerDepartmentId)) {
      throw new DocumentManagementDeniedError();
    }
  }

  const storage = dependencies.storage ?? objectStorage;
  const scanner = dependencies.scanner ?? getFileScanner(storage);
  const file = await validateUploadedFile(fileInput);
  const duplicate = await findAuthorizedDuplicate(user, file.checksumSha256);
  if (duplicate && (!metadata.documentId || duplicate.documentId === metadata.documentId)) {
    throw new DuplicateDocumentError(duplicate);
  }

  const objectId = randomUUID();
  const quarantineKey = `quarantine/${objectId}/${file.fileName}`;
  const approvedKey = `approved/originals/${objectId}/${file.fileName}`;
  await storage.put(quarantineKey, file.bytes, file.mimeType);

  let scanResult: Awaited<ReturnType<FileScanner["scan"]>> | null = null;
  try {
    scanResult = await scanner.scan({
      storageKey: quarantineKey,
      mimeType: file.mimeType,
      fileName: file.fileName
    });
    if (!scanResult.safe) {
      let persisted;
      try {
        persisted = await persistVersion({
          user,
          metadata,
          file,
          storageKey: quarantineKey,
          quarantineKey,
          scanner: scanResult,
          failedReason: scanResult.reason ?? "Security validation failed"
        });
      } catch (persistenceError) {
        await storage.delete(quarantineKey);
        console.error(
          "Rejected upload persistence failed",
          persistenceError instanceof Error ? persistenceError.message : "unknown"
        );
        throw new IngestionSecurityError(
          "The rejected upload could not be recorded and was removed safely."
        );
      }
      await auditService.record({
        actorId: user.id,
        action: "DOCUMENT_SCAN_FAILED",
        resourceType: "document_version",
        resourceId: persisted.version.id,
        outcome: "DENIED",
        metadata: { signature: scanResult.signature ?? "unknown" }
      });
      throw new IngestionSecurityError("The upload did not pass security validation.");
    }
  } catch (error) {
    if (error instanceof IngestionSecurityError) throw error;
    let persisted;
    try {
      persisted = await persistVersion({
        user,
        metadata,
        file,
        storageKey: quarantineKey,
        quarantineKey,
        scanner: scanResult,
        failedReason: "Scanner unavailable"
      });
    } catch (persistenceError) {
      await storage.delete(quarantineKey);
      throw persistenceError;
    }
    await auditService.record({
      actorId: user.id,
      action: "DOCUMENT_SCAN_FAILED",
      resourceType: "document_version",
      resourceId: persisted.version.id,
      outcome: "FAILURE"
    });
    throw new IngestionSecurityError(
      "Security scanning is unavailable; the file remains quarantined."
    );
  }

  try {
    await storage.move(quarantineKey, approvedKey);
  } catch (error) {
    await storage.delete(quarantineKey);
    throw error;
  }
  try {
    const result = await persistVersion({
      user,
      metadata,
      file,
      storageKey: approvedKey,
      scanner: scanResult
    });
    await auditService.record({
      actorId: user.id,
      action: metadata.documentId ? "DOCUMENT_VERSION_CREATED" : "DOCUMENT_UPLOAD",
      resourceType: "document_version",
      resourceId: result.version.id,
      outcome: "SUCCESS",
      metadata: { mimeType: file.mimeType, byteSize: file.bytes.byteLength }
    });
    return result;
  } catch (error) {
    await storage.delete(approvedKey);
    throw error;
  }
}

export async function processDocumentVersion(
  user: AuthenticatedUser,
  versionId: string,
  dependencies: { storage?: ObjectStorage; parsers?: ParserRegistry; ocr?: OCRProvider } = {}
) {
  const storage = dependencies.storage ?? objectStorage;
  const parsers = dependencies.parsers ?? getParserRegistry();
  const db = getDb();
  const [version] = await db
    .select()
    .from(documentVersions)
    .where(eq(documentVersions.id, versionId))
    .limit(1);
  if (!version) throw new Error("Document version not found");
  if (version.scannerStatus !== "CLEAN" || !version.storageKey.startsWith("approved/originals/")) {
    throw new Error("Only security-approved originals can be processed");
  }
  const authorized = await getAuthorizedDocument(user, version.documentId);
  if (!authorized) throw new Error("Document not found");
  const [document] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, version.documentId))
    .limit(1);
  // Per document: external OCR (Gemini) only when this document allows external AI processing.
  const ocr =
    dependencies.ocr ??
    selectOcrProvider({
      storage,
      aiProcessingAllowed: document?.aiProcessingAllowed ?? false,
      externalAiProcessingAllowed: document?.externalAiProcessingAllowed ?? false
    });
  const [job] = await db
    .select()
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.documentVersionId, versionId))
    .orderBy(desc(documentProcessingJobs.createdAt))
    .limit(1);
  if (!job) throw new Error("Processing job not found");

  await db
    .update(documentProcessingJobs)
    .set({
      status: "RUNNING",
      attempts: sql`${documentProcessingJobs.attempts} + 1`,
      startedAt: new Date(),
      updatedAt: new Date()
    })
    .where(eq(documentProcessingJobs.id, job.id));
  await db
    .update(documentVersions)
    .set({ processingStatus: "PROCESSING", processingError: null })
    .where(eq(documentVersions.id, versionId));

  try {
    const bytes = await storage.read(version.storageKey);
    const extracted = await extractDocument({
      bytes,
      storageKey: version.storageKey,
      mimeType: version.mimeType,
      parsers,
      ocr
    });
    await db
      .update(documentVersions)
      .set({
        processingStatus: "PARSED",
        parsedText: extracted.plainText,
        parserProvider: extracted.parser,
        ocrStatus: extracted.ocr.used
          ? extracted.ocr.requiresReview
            ? "REVIEW_REQUIRED"
            : "COMPLETED"
          : "NOT_REQUIRED",
        ocrProvider: extracted.ocr.provider,
        ocrProvenance: extracted.ocr
      })
      .where(eq(documentVersions.id, versionId));

    const chunks = createChunks(extracted.blocks);
    if (chunks.length === 0) throw new Error("No usable text was extracted");
    await db.transaction(async (tx) => {
      await tx.delete(documentChunks).where(eq(documentChunks.documentVersionId, versionId));
      await tx.insert(documentChunks).values(
        chunks.map((chunk) => ({
          documentId: document.id,
          documentVersionId: versionId,
          ordinal: chunk.ordinal,
          content: chunk.content,
          tokenCount: Math.ceil(chunk.content.length / 4),
          pageNumber: chunk.page,
          sheetName: chunk.sheet,
          heading: chunk.heading,
          section: chunk.section,
          classification: document.classification,
          departmentId: document.ownerDepartmentId,
          documentStatus: version.status,
          documentType: document.type,
          version: version.version,
          effectiveAt: document.effectiveAt,
          metadata: chunk.metadata
        }))
      );
      await tx
        .update(documentVersions)
        .set({ processingStatus: "CHUNKED", updatedAt: new Date() })
        .where(eq(documentVersions.id, versionId));
      await tx
        .update(documentVersions)
        .set({ processingStatus: "INDEX_READY", updatedAt: new Date() })
        .where(eq(documentVersions.id, versionId));
      await tx
        .update(documentProcessingJobs)
        .set({
          status: "COMPLETED",
          completedAt: new Date(),
          updatedAt: new Date(),
          lastErrorCode: null,
          lastErrorMessage: null
        })
        .where(eq(documentProcessingJobs.id, job.id));
    });
    return { chunks: chunks.length, ocr: extracted.ocr };
  } catch (error) {
    const message =
      error instanceof Error ? error.message.slice(0, 500) : "Unknown processing error";
    const nextAttempts = job.attempts + 1;
    await db.transaction(async (tx) => {
      await tx
        .update(documentVersions)
        .set({ processingStatus: "FAILED", processingError: message })
        .where(eq(documentVersions.id, versionId));
      await tx
        .update(documentProcessingJobs)
        .set({
          status: processingFailureStatus(nextAttempts, job.maxAttempts),
          lastErrorCode: "PROCESSING_FAILED",
          lastErrorMessage: message,
          nextAttemptAt: nextAttempts < job.maxAttempts ? new Date(Date.now() + 60_000) : null,
          completedAt: nextAttempts >= job.maxAttempts ? new Date() : null,
          updatedAt: new Date()
        })
        .where(eq(documentProcessingJobs.id, job.id));
    });
    await auditService.record({
      actorId: user.id,
      action: "DOCUMENT_PROCESSING_FAILED",
      resourceType: "document_version",
      resourceId: versionId,
      outcome: "FAILURE",
      metadata: { attempt: nextAttempts, errorCode: "PROCESSING_FAILED" }
    });
    throw error;
  }
}
