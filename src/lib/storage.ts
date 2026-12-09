import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getStore } from "@netlify/blobs";

export const NETLIFY_MEDIA_STORE = "studio-media";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50 MB

export interface StoredFileResult {
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  mediaType: "IMAGE" | "VIDEO";
}

export function isNetlifyRuntime(): boolean {
  return Boolean(
    process.env.NETLIFY === "true" ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      (globalThis as { netlifyBlobsContext?: unknown }).netlifyBlobsContext
  );
}

export async function saveUploadedFile(
  file: File,
  folder: "students" | "instructors" | "events" | "gallery" = "gallery"
): Promise<StoredFileResult> {
  const mimeType = file.type;
  const isImage = ALLOWED_IMAGE_TYPES.has(mimeType);
  const isVideo = ALLOWED_VIDEO_TYPES.has(mimeType);

  if (!isImage && !isVideo) {
    throw new Error(
      "Unsupported file type. Allowed: JPEG, PNG, WebP, GIF, SVG, MP4, WebM, MOV."
    );
  }

  if (isImage && file.size > MAX_IMAGE_SIZE) {
    throw new Error("Image file exceeds 10 MB limit.");
  }
  if (isVideo && file.size > MAX_VIDEO_SIZE) {
    throw new Error("Video file exceeds 50 MB limit.");
  }

  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const ext = path.extname(file.name) || (isImage ? ".png" : ".mp4");
  const safeBase = file.name
    .replace(ext, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .slice(0, 40);
  const uniqueName = `${safeBase || "media"}-${crypto.randomBytes(4).toString("hex")}${ext}`;
  const arrayBuffer = await file.arrayBuffer();

  // Use Netlify Blobs when deployed on Netlify
  if (isNetlifyRuntime()) {
    const blobKey = `${folder}/${ym}/${uniqueName}`;
    const store = getStore(NETLIFY_MEDIA_STORE);
    await store.set(blobKey, arrayBuffer, {
      metadata: {
        mimeType,
        fileName: file.name,
        fileSize: file.size,
      },
    });
    return {
      fileUrl: `/api/media/${blobKey}`,
      fileName: file.name,
      mimeType,
      fileSize: file.size,
      mediaType: isVideo ? "VIDEO" : "IMAGE",
    };
  }

  // Local development disk storage under public/uploads/
  const relDir = path.join("uploads", folder, ym);
  const absDir = path.join(process.cwd(), "public", relDir);
  await mkdir(absDir, { recursive: true });

  const absPath = path.join(absDir, uniqueName);
  await writeFile(absPath, Buffer.from(arrayBuffer));

  const fileUrl = `/${relDir.replace(/\\/g, "/")}/${uniqueName}`;
  return {
    fileUrl,
    fileName: file.name,
    mimeType,
    fileSize: file.size,
    mediaType: isVideo ? "VIDEO" : "IMAGE",
  };
}

export async function deleteUploadedFile(fileUrl: string) {
  if (!fileUrl) return;

  if (fileUrl.startsWith("/api/media/") && isNetlifyRuntime()) {
    try {
      const blobKey = fileUrl.replace(/^\/api\/media\//, "");
      const store = getStore(NETLIFY_MEDIA_STORE);
      await store.delete(blobKey);
    } catch {
      // Ignore if already removed
    }
    return;
  }

  if (fileUrl.startsWith("/uploads/")) {
    try {
      const absPath = path.join(process.cwd(), "public", fileUrl.replace(/^\//, ""));
      await unlink(absPath);
    } catch {
      // Ignore if file was already removed
    }
  }
}
