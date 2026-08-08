const MAX_DIMENSION = 2000;
const JPEG_QUALITY = 0.82;

const COMPRESSIBLE_TYPES = new Set(["image/jpeg", "image/png"]);

/**
 * Resizes/re-encodes an image in the browser before upload — runs on the
 * admin's own machine, so there's no Worker CPU budget to worry about
 * (Cloudflare Workers on the Free plan hard-cap CPU time at 10ms per
 * request, which a full decode/resize/encode of a real camera photo blows
 * past). Re-encoding from decoded pixels also strips EXIF as a side effect.
 * GIF/WebP are left untouched (GIFs may be animated; WebP is already a
 * reasonably efficient format).
 */
export async function compressImageFile(file: File): Promise<File> {
  if (!COMPRESSIBLE_TYPES.has(file.type)) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }

  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
  );
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const quality = file.type === "image/jpeg" ? JPEG_QUALITY : undefined;
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, file.type, quality),
  );

  if (!blob || blob.size >= file.size) return file;

  return new File([blob], file.name, { type: file.type });
}
