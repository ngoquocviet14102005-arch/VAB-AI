import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ObjectStorage, StoredObject } from "../application/contracts";
import { FILE_AREAS } from "../domain/allowed-files";

const root = path.resolve(
  /* turbopackIgnore: true */
  process.env.OBJECT_STORAGE_LOCAL_ROOT ?? path.join(process.cwd(), ".data", "storage")
);

function resolveKey(key: string): string {
  const normalized = key.replaceAll("\\", "/").replace(/^\/+/, "");
  if (!FILE_AREAS.some((area) => normalized === area || normalized.startsWith(`${area}/`))) {
    throw new Error("Invalid storage area");
  }
  const resolved = path.resolve(root, normalized);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`))
    throw new Error("Invalid storage key");
  return resolved;
}

function signingSecret(): string {
  return (
    process.env.STORAGE_SIGNING_SECRET ??
    process.env.AUTH_SECRET ??
    "development-only-storage-secret-change-me"
  );
}

export class LocalObjectStorage implements ObjectStorage {
  async put(key: string, content: Uint8Array, contentType: string): Promise<StoredObject> {
    const destination = resolveKey(key);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, content, { flag: "wx" });
    return {
      key,
      size: content.byteLength,
      contentType,
      checksum: createHash("sha256").update(content).digest("hex")
    };
  }

  async read(key: string): Promise<Uint8Array> {
    return new Uint8Array(await readFile(/* turbopackIgnore: true */ resolveKey(key)));
  }

  async move(sourceKey: string, destinationKey: string): Promise<StoredObject> {
    const source = resolveKey(sourceKey);
    const destination = resolveKey(destinationKey);
    await mkdir(path.dirname(destination), { recursive: true });
    await rename(source, destination);
    const bytes = new Uint8Array(await readFile(/* turbopackIgnore: true */ destination));
    return {
      key: destinationKey,
      size: bytes.byteLength,
      contentType: "application/octet-stream",
      checksum: createHash("sha256").update(bytes).digest("hex")
    };
  }

  async exists(key: string): Promise<boolean> {
    try {
      await stat(/* turbopackIgnore: true */ resolveKey(key));
      return true;
    } catch {
      return false;
    }
  }

  async getSignedReadUrl(key: string, expiresInSeconds: number): Promise<string> {
    const expires = Math.floor(Date.now() / 1000) + Math.min(Math.max(expiresInSeconds, 1), 300);
    const iv = randomBytes(12);
    const cipher = createCipheriv(
      "aes-256-gcm",
      createHash("sha256").update(signingSecret()).digest(),
      iv
    );
    const encrypted = Buffer.concat([
      cipher.update(JSON.stringify({ key, expires }), "utf8"),
      cipher.final()
    ]);
    const token = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
    return `/api/documents/file?token=${encodeURIComponent(token)}`;
  }

  async delete(key: string): Promise<void> {
    await rm(resolveKey(key), { force: true });
  }
}

export function verifyStorageToken(token: string): { key: string } | null {
  try {
    const packed = Buffer.from(token, "base64url");
    if (packed.length < 29) return null;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      createHash("sha256").update(signingSecret()).digest(),
      packed.subarray(0, 12)
    );
    decipher.setAuthTag(packed.subarray(12, 28));
    const plaintext = Buffer.concat([decipher.update(packed.subarray(28)), decipher.final()]);
    const data = JSON.parse(plaintext.toString("utf8")) as {
      key?: unknown;
      expires?: unknown;
    };
    if (typeof data.key !== "string" || typeof data.expires !== "number") return null;
    if (data.expires < Math.floor(Date.now() / 1000)) return null;
    resolveKey(data.key);
    return { key: data.key };
  } catch {
    return null;
  }
}

export const objectStorage = new LocalObjectStorage();
