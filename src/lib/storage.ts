import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export interface StoredFileResult {
  url: string;
  key: string;
  provider: "local" | "supabase";
  bytes: number;
}

export interface StorageAdapter {
  saveImage(params: {
    buffer: Buffer;
    mimeType: string;
    prefix?: string;
  }): Promise<StoredFileResult>;
  deleteImage(key: string): Promise<void>;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Local filesystem adapter writing anonymized images into /public/uploads.
 * Works out of the box with zero external credentials.
 */
class LocalStorageAdapter implements StorageAdapter {
  private uploadDir = path.join(process.cwd(), "public", "uploads");

  async saveImage({
    buffer,
    mimeType,
    prefix = "case",
  }: {
    buffer: Buffer;
    mimeType: string;
    prefix?: string;
  }): Promise<StoredFileResult> {
    await fs.mkdir(this.uploadDir, { recursive: true });
    const ext = MIME_TO_EXT[mimeType.toLowerCase()] ?? "jpg";
    const id = crypto.randomBytes(10).toString("hex");
    const filename = `${prefix}-${Date.now()}-${id}.${ext}`;
    const fullPath = path.join(this.uploadDir, filename);
    await fs.writeFile(fullPath, buffer);
    return {
      url: `/uploads/${filename}`,
      key: filename,
      provider: "local",
      bytes: buffer.length,
    };
  }

  async deleteImage(key: string): Promise<void> {
    const safeKey = path.basename(key);
    const fullPath = path.join(this.uploadDir, safeKey);
    await fs.unlink(fullPath).catch(() => {});
  }
}

/**
 * Drop-in Supabase Storage adapter ready for production migration.
 * Set STORAGE_PROVIDER=supabase, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 * and SUPABASE_STORAGE_BUCKET in .env to enable.
 */
class SupabaseStorageAdapter implements StorageAdapter {
  private url = process.env.SUPABASE_URL ?? "";
  private serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  private bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "embryo-cases";

  async saveImage({
    buffer,
    mimeType,
    prefix = "case",
  }: {
    buffer: Buffer;
    mimeType: string;
    prefix?: string;
  }): Promise<StoredFileResult> {
    if (!this.url || !this.serviceKey) {
      throw new Error(
        "Supabase Storage is configured but SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing."
      );
    }
    const ext = MIME_TO_EXT[mimeType.toLowerCase()] ?? "jpg";
    const id = crypto.randomBytes(10).toString("hex");
    const objectKey = `${prefix}/${Date.now()}-${id}.${ext}`;

    const endpoint = `${this.url.replace(/\/$/, "")}/storage/v1/object/${this.bucket}/${objectKey}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.serviceKey}`,
        apikey: this.serviceKey,
        "Content-Type": mimeType,
        "x-upsert": "false",
      },
      body: new Uint8Array(buffer),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => res.statusText);
      throw new Error(`Supabase upload failed (${res.status}): ${detail}`);
    }

    const publicUrl = `${this.url.replace(/\/$/, "")}/storage/v1/object/public/${this.bucket}/${objectKey}`;
    return {
      url: publicUrl,
      key: objectKey,
      provider: "supabase",
      bytes: buffer.length,
    };
  }

  async deleteImage(key: string): Promise<void> {
    if (!this.url || !this.serviceKey) return;
    const endpoint = `${this.url.replace(/\/$/, "")}/storage/v1/object/${this.bucket}/${key}`;
    await fetch(endpoint, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${this.serviceKey}`,
        apikey: this.serviceKey,
      },
    }).catch(() => {});
  }
}

export function getStorageAdapter(): StorageAdapter {
  if (process.env.STORAGE_PROVIDER === "supabase") {
    return new SupabaseStorageAdapter();
  }
  return new LocalStorageAdapter();
}

export function decodeBase64DataUrl(dataUrl: string): {
  buffer: Buffer;
  mimeType: string;
} {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    throw new Error("Invalid sanitized image payload. Expected JPEG, PNG, or WebP data URL.");
  }
  const mimeType = match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 10 * 1024 * 1024) {
    throw new Error("Image exceeds maximum allowed size (10 MB).");
  }
  return { buffer, mimeType };
}
