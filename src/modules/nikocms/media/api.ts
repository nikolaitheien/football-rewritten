import { isSafeMediaKey } from "./url";

export const MAX_IMAGE_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_BYTES = 200 * 1024 * 1024;
export const MAX_MEDIA_UPLOAD_REQUEST_BYTES =
  MAX_VIDEO_UPLOAD_BYTES + 1024 * 1024;

export type MediaUploadKind = "image" | "video";

const UPLOAD_EXTENSIONS_BY_KIND: Record<
  MediaUploadKind,
  Record<string, string>
> = {
  image: {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  },
  video: {
    "video/mp4": "mp4",
    "video/webm": "webm",
  },
};

/** Content types the browser-side compressor (and thus the backfill) knows how to re-encode. */
const COMPRESSIBLE_CONTENT_TYPES = new Set(["image/jpeg", "image/png"]);

export interface StoredMedia {
  key: string;
  contentType: string;
  size: number;
}

export class MediaUploadError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "MediaUploadError";
  }
}

/**
 * Uploads a file to R2 under `<kind>/<uuid>.<ext>`, validating size and MIME
 * type by kind. Images are expected to already be resized/compressed
 * client-side (see editor/lib/compressImage.ts) before they reach here —
 * this endpoint just stores whatever bytes it's given, tagged `optimized`
 * so the backfill listing (for images uploaded before that existed) skips
 * them.
 */
export async function storeMediaObject(
  bucket: R2Bucket,
  kind: MediaUploadKind,
  file: File,
): Promise<StoredMedia> {
  if (file.size === 0) {
    throw new MediaUploadError("Choose a file that is not empty.", 400);
  }

  const limit =
    kind === "image" ? MAX_IMAGE_UPLOAD_BYTES : MAX_VIDEO_UPLOAD_BYTES;

  if (file.size > limit) {
    throw new MediaUploadError(
      `The file must be ${limit / 1024 / 1024} MB or smaller.`,
      413,
    );
  }

  const extension = UPLOAD_EXTENSIONS_BY_KIND[kind][file.type];

  if (!extension) {
    throw new MediaUploadError(
      kind === "image"
        ? "Images must be JPEG, PNG, WebP, or GIF."
        : "Videos must be MP4 or WebM.",
      415,
    );
  }

  const key = `${kind}/${crypto.randomUUID()}.${extension}`;

  try {
    const object = await bucket.put(key, file.stream(), {
      httpMetadata: {
        contentType: file.type,
        cacheControl: "public, max-age=31536000, immutable",
      },
      customMetadata: { optimized: "1" },
    });

    return { key, contentType: file.type, size: object.size };
  } catch (error) {
    console.error("Failed to store media object.", error);
    throw new MediaUploadError("The file could not be stored.", 500);
  }
}

export interface UnoptimizedMediaEntry {
  key: string;
  size: number;
  contentType: string;
}

export interface ListUnoptimizedResult {
  entries: UnoptimizedMediaEntry[];
  done: boolean;
  cursor?: string;
}

/**
 * Lists existing `image/*` objects that predate client-side upload
 * compression (no `optimized` tag yet). An admin walks these in the
 * browser — fetch, recompress via the same canvas pipeline as new uploads,
 * replaceMediaObject() — since that keeps the CPU-heavy work off the
 * Worker entirely. Paginated via cursor/limit.
 */
export async function listUnoptimizedMedia(
  bucket: R2Bucket,
  { cursor, limit = 25 }: { cursor?: string; limit?: number } = {},
): Promise<ListUnoptimizedResult> {
  const listing = await bucket.list({
    prefix: "image/",
    cursor,
    limit,
    include: ["customMetadata", "httpMetadata"],
  });

  const entries = listing.objects
    .filter((entry) => entry.customMetadata?.optimized !== "1")
    .map((entry) => ({
      key: entry.key,
      size: entry.size,
      contentType: entry.httpMetadata?.contentType ?? contentTypeFor(entry.key),
    }))
    .filter((entry) => COMPRESSIBLE_CONTENT_TYPES.has(entry.contentType));

  return {
    entries,
    done: listing.truncated === false,
    cursor: listing.truncated ? listing.cursor : undefined,
  };
}

/** Overwrites an existing media object in place with browser-compressed bytes — same key, so no content references need to change. */
export async function replaceMediaObject(
  bucket: R2Bucket,
  key: string,
  file: File,
): Promise<void> {
  if (!isSafeMediaKey(key)) {
    throw new MediaUploadError("Invalid media key.", 400);
  }

  if (!COMPRESSIBLE_CONTENT_TYPES.has(file.type)) {
    throw new MediaUploadError("Unsupported content type.", 415);
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new MediaUploadError(
      `The file must be ${MAX_IMAGE_UPLOAD_BYTES / 1024 / 1024} MB or smaller.`,
      413,
    );
  }

  const existing = await bucket.head(key);
  if (!existing) {
    throw new MediaUploadError("Media object not found.", 404);
  }

  await bucket.put(key, file.stream(), {
    httpMetadata: {
      contentType: file.type,
      cacheControl: "public, max-age=31536000, immutable",
    },
    customMetadata: { optimized: "1" },
  });
}

function contentTypeFor(key: string) {
  const ext = key.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "svg":
      return "image/svg+xml";
    case "mp4":
      return "video/mp4";
    case "webm":
      return "video/webm";
    default:
      return "application/octet-stream";
  }
}

/** Serves an R2 object with ETag + byte-range support (needed for video scrubbing). */
export async function serveMediaObject(
  bucket: R2Bucket,
  key: string,
  request: Request,
): Promise<Response> {
  if (!isSafeMediaKey(key)) return new Response("Not found.", { status: 404 });

  const rangeHeader = request.headers.get("Range");
  const object = await bucket.get(key, {
    range: rangeHeader ? parseRangeHeader(rangeHeader) : undefined,
  });

  if (!object) return new Response("Not found.", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "public, max-age=31536000, immutable");
  if (!headers.has("content-type"))
    headers.set("content-type", contentTypeFor(key));

  const range = "range" in object && object.range ? object.range : undefined;
  if (rangeHeader && range && "offset" in range) {
    const total = object.size;
    const start = range.offset ?? 0;
    const length =
      "length" in range && range.length ? range.length : total - start;
    headers.set(
      "content-range",
      `bytes ${start}-${start + length - 1}/${total}`,
    );
    headers.set("content-length", String(length));
    return new Response(object.body, { status: 206, headers });
  }

  headers.set("content-length", String(object.size));
  return new Response(object.body, { status: 200, headers });
}

function parseRangeHeader(rangeHeader: string): R2Range | undefined {
  const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader);
  if (!match) return undefined;
  const offset = Number(match[1]);
  const end = match[2] ? Number(match[2]) : undefined;
  return end !== undefined ? { offset, length: end - offset + 1 } : { offset };
}
