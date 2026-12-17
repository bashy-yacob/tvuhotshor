"use client";
// Scaling an image down in the browser before it is sent (spec 2.4: 2000px wide at most).
// A request to a Netlify function is limited to 6 MB, so the full 8 MB file never travels.
// The server checks and writes the image again anyway (lib/media.ts).
import { MAX_IMAGE_WIDTH, MAX_UPLOAD_BYTES } from "@/lib/validation/media";

const QUALITY = 0.9;

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Returns a file no wider than 2000px, in the same format when possible.
 * A file already small enough in both width and size is returned as it is.
 * If a PNG is still too large after scaling, it is sent as WEBP.
 */
export async function scaleImageForUpload(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    if (bitmap.width <= MAX_IMAGE_WIDTH && file.size <= MAX_UPLOAD_BYTES) return file;
    const scale = Math.min(1, MAX_IMAGE_WIDTH / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    let blob = await toBlob(canvas, file.type, file.type === "image/png" ? undefined : QUALITY);
    if (!blob || blob.size > MAX_UPLOAD_BYTES) blob = await toBlob(canvas, "image/webp", QUALITY);
    if (!blob) return file;
    const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
    return new File([blob], `image.${ext}`, { type: blob.type });
  } finally {
    bitmap.close();
  }
}
