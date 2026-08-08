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
 * this endpoint just stores whatever bytes it's given.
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
    });

    return { key, contentType: file.type, size: object.size };
  } catch (error) {
    console.error("Failed to store media object.", error);
    throw new MediaUploadError("The file could not be stored.", 500);
  }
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

/**
 * Serves an R2 object with ETag + byte-range support (needed for video
 * scrubbing). A Worker's own responses aren't put through Cloudflare's edge
 * cache automatically the way the static-asset binding is — without this,
 * every hit here, even for an immutable image never touched since upload,
 * would re-read from R2. Range requests (video scrubbing) skip the cache
 * entirely and always go to R2, since only whole-object responses are safe
 * to cache and reuse across byte-range requests.
 */
export async function serveMediaObject(
  bucket: R2Bucket,
  key: string,
  request: Request,
  waitUntil: (promise: Promise<unknown>) => void,
): Promise<Response> {
  if (!isSafeMediaKey(key)) return new Response("Not found.", { status: 404 });

  const rangeHeader = request.headers.get("Range");
  const cache = rangeHeader ? undefined : await caches.open("media");
  const cached = await cache?.match(request);
  // A cached match's headers are immutable, but middleware.ts sets security
  // headers on every response — re-wrap so downstream mutation doesn't throw.
  if (cached) return new Response(cached.body, cached);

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
  const response = new Response(object.body, { status: 200, headers });
  if (cache) waitUntil(cache.put(request, response.clone()));
  return response;
}

function parseRangeHeader(rangeHeader: string): R2Range | undefined {
  const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader);
  if (!match) return undefined;
  const offset = Number(match[1]);
  const end = match[2] ? Number(match[2]) : undefined;
  return end !== undefined ? { offset, length: end - offset + 1 } : { offset };
}
