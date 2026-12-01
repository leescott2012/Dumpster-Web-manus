/**
 * EXIF extraction — runs on the ORIGINAL File before downscale.
 *
 * The downscale step (imageDownscale.ts) re-encodes through a canvas and
 * drops the entire EXIF block. So we read what we want first, stash it on
 * the Photo, then continue with the existing downscale pipeline.
 *
 * We deliberately only return a small curated subset — full EXIF can be
 * 50+ fields per photo and most are noise (lens model, exposure mode, etc.).
 *
 * Privacy notes:
 *   - GPS coordinates are personally identifiable. They're stored alongside
 *     the photo locally and are included in the AI prompt context when
 *     present, so Claude can do location-aware clustering / captions. They
 *     are NEVER sent to Sentry or any analytics path. They ARE saved with the photo in the
 *     user's own cloud workspace (owner decision 2026-10-26) so they survive reloads/devices.
 *   - If a photo has no EXIF (screenshots, downloaded images, photos already
 *     processed), all fields stay undefined and the rest of the app behaves
 *     exactly like before this feature shipped.
 */
import type { PhotoMeta } from "./photoData";

/**
 * Decode an image File just far enough to read its true pixel dimensions.
 * Uses createImageBitmap (fast header decode) with an <img> fallback. Resolves
 * null if the file can't be decoded. Never throws.
 */
function decodeDimensions(file: File): Promise<{ w: number; h: number } | null> {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file)
      .then(function (b) { var r = { w: b.width, h: b.height }; if (b.close) b.close(); return r; })
      .catch(function () { return null; });
  }
  return new Promise(function (resolve) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () { resolve({ w: img.naturalWidth, h: img.naturalHeight }); URL.revokeObjectURL(url); };
    img.onerror = function () { resolve(null); URL.revokeObjectURL(url); };
    img.src = url;
  });
}

/**
 * Pull a small, useful EXIF subset from an uploaded file.
 * Returns an empty object if the file has no EXIF or parsing fails — never
 * throws, so callers can drop the result into the photo unconditionally.
 */
export async function extractPhotoMeta(file: File, knownDims?: { w: number; h: number }): Promise<PhotoMeta> {
  // Bail fast for non-images — videos and screenshots have no useful EXIF.
  if (!file.type.startsWith("image/")) return {};

  // File-level details we can populate even if EXIF parse fails (screenshots,
  // re-saved photos, etc.). These don't require EXIF.
  var fallback: PhotoMeta = { fileSize: file.size };
  if (file.type === "image/heic" || file.type === "image/heif") fallback.format = "HEIF";
  else if (file.type === "image/jpeg") fallback.format = "JPEG";
  else if (file.type === "image/png") fallback.format = "PNG";
  else if (file.type === "image/webp") fallback.format = "WEBP";
  else if (file.type === "image/gif") fallback.format = "GIF";

  // Guarantee true pixel dimensions by decoding the image — EXIF dimension tags
  // are missing on PNGs, screenshots, and many re-saved JPEGs, and the duplicate
  // detector needs fileSize+w+h to recognize a re-uploaded file. Cheap + safe.
  try {
    // Upload path passes dims from its own decode — avoids a 2nd full-res decode.
    var dims = knownDims || await decodeDimensions(file);
    if (dims) { fallback.width = dims.w; fallback.height = dims.h; }
  } catch { /* dimensions are best-effort */ }

  try {
    // exifr is ~74 kB and only needed once a user actually imports a photo —
    // load it on first parse instead of in the entry chunk.
    var exifr = (await import("exifr")).default;
    var raw = await exifr.parse(file, {
      // Only ask for the tags we'll actually use — keeps the parse light.
      pick: [
        "DateTimeOriginal",
        "CreateDate",
        "GPSLatitude",
        "GPSLongitude",
        // Refs carry N/S and E/W — without them western/southern coordinates come out with the wrong sign.
        "GPSLatitudeRef",
        "GPSLongitudeRef",
        "Make",
        "Model",
        "LensModel",
        "ISO",
        "FocalLength",
        "FocalLengthIn35mmFormat",
        "FNumber",
        "ExposureTime",
        "Orientation",
        "ExifImageWidth",
        "ExifImageHeight",
        "PixelXDimension",
        "PixelYDimension",
      ],
      // Get GPS as decimal degrees with hemisphere applied
      gps: true,
      // Don't try to load IPTC/XMP — saves bandwidth/CPU
      iptc: false,
      xmp: false,
    });

    if (!raw) return fallback;

    var meta: PhotoMeta = Object.assign({}, fallback);

    var taken = raw.DateTimeOriginal || raw.CreateDate;
    if (taken instanceof Date) {
      meta.takenAt = taken.getTime();
    } else if (typeof taken === "string") {
      var t = Date.parse(taken);
      if (!isNaN(t)) meta.takenAt = t;
    }

    if (typeof raw.latitude === "number" && typeof raw.longitude === "number") {
      meta.lat = raw.latitude;
      meta.lng = raw.longitude;
    }

    if (raw.Make || raw.Model) {
      var make = (raw.Make || "").trim();
      var model = (raw.Model || "").trim();
      // De-duplicate ("Apple Apple iPhone 14" → "Apple iPhone 14")
      if (model.toLowerCase().indexOf(make.toLowerCase()) === 0) {
        meta.camera = model;
      } else {
        meta.camera = (make + " " + model).trim();
      }
    }

    if (raw.LensModel) meta.lens = String(raw.LensModel).trim();
    if (typeof raw.ISO === "number") meta.iso = raw.ISO;
    // Prefer 35mm-equivalent focal length when available (matches what iOS shows)
    var fl = raw.FocalLengthIn35mmFormat || raw.FocalLength;
    if (typeof fl === "number") meta.focalLength = fl;
    if (typeof raw.FNumber === "number") meta.fStop = raw.FNumber;
    if (typeof raw.ExposureTime === "number") meta.shutterSpeed = raw.ExposureTime;

    if (typeof raw.Orientation === "number") meta.orientation = raw.Orientation;

    var w = raw.ExifImageWidth || raw.PixelXDimension;
    var h = raw.ExifImageHeight || raw.PixelYDimension;
    if (typeof w === "number") meta.width = w;
    if (typeof h === "number") meta.height = h;

    return meta;
  } catch (_err) {
    // exifr throws on malformed/unknown formats — still return what we know
    return fallback;
  }
}

/**
 * Compact a PhotoMeta into a short string suitable for inclusion in an AI
 * prompt. Returns "" if nothing useful is present so callers can join() safely.
 *
 *   "taken 2024-09-12 14:32 · iPhone 14 Pro · 37.78, -122.41"
 */
export function metaToPromptLine(m?: PhotoMeta): string {
  if (!m) return "";
  var parts: string[] = [];
  if (m.takenAt) {
    var d = new Date(m.takenAt);
    parts.push(
      "taken " +
      d.getUTCFullYear() + "-" +
      String(d.getUTCMonth() + 1).padStart(2, "0") + "-" +
      String(d.getUTCDate()).padStart(2, "0") + " " +
      String(d.getUTCHours()).padStart(2, "0") + ":" +
      String(d.getUTCMinutes()).padStart(2, "0")
    );
  }
  if (m.camera) parts.push(m.camera);
  if (typeof m.lat === "number" && typeof m.lng === "number") {
    parts.push(m.lat.toFixed(3) + ", " + m.lng.toFixed(3));
  }
  return parts.join(" · ");
}

/** Photo meta as sent to the AI routes. The server prints takenAt in UTC, so send the
 *  camera's clock time encoded as UTC — otherwise an 8 PM photo reads as 1 AM. */
export function aiMeta(m: PhotoMeta | undefined): PhotoMeta | undefined {
  if (!m || !m.takenAt) return m;
  return Object.assign({}, m, { takenAt: m.takenAt - new Date(m.takenAt).getTimezoneOffset() * 60000 });
}
