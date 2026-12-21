/**
 * Adds ONE iPhone-made dump to the caller's account (POST /api/dump-upload).
 * Add-only: inserts and upsert:false uploads, never update/upsert/delete. A row that
 * already exists is left exactly as it is, and one owned by someone else is refused.
 * `userId` must come from the verified token; nothing here reads a user id from the body.
 * The db is passed in so dumpUpload.check.ts can run without Supabase.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { normId } from "./normId.js";
import { cleanCaptions } from "./dumpSync.js";

const BUCKET = "workspace-uploads";
// Dots too: the iPhone names its dumps "d-1797540000.123456". Ids are hashed by normId before any use.
const SAFE_ID = /^[a-zA-Z0-9._-]{1,128}$/;
const JPEG_PREFIX = "data:image/jpeg;base64,";
const MAX_BYTES = 3 * 1024 * 1024; // base64 of this stays under Vercel's 4.5 MB body cap
const MAX_PHOTOS = 20;

export type Result = { status: number; body: Record<string, unknown> };
type Body = Record<string, unknown>;

const fail = (status: number, error: string, code: string): Result => ({ status, body: { error, code } });
const ok = (body: Record<string, unknown>): Result => ({ status: 200, body: { ok: true, ...body } });
const conflict = () => fail(409, "That id is already used by another account.", "id_conflict");
const safeId = (v: unknown): v is string => typeof v === "string" && SAFE_ID.test(v);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Owner of a row, or null when there is none. Throws on a read error: never guess "free". */
async function ownerOf(db: SupabaseClient, table: "photos" | "dumps", id: string): Promise<string | null> {
  const { data, error } = await db.from(table).select("user_id").eq("id", id);
  if (error) throw error;
  return data && data.length ? String(data[0].user_id) : null;
}

/** Insert a row unless its id exists; false when the id belongs to someone else. */
async function insertOwned(db: SupabaseClient, table: "photos" | "dumps", row: { id: string; user_id: string } & Body): Promise<boolean> {
  const { error } = await db.from(table).insert(row);
  if (!error) return true;
  if (error.code !== "23505") throw error;
  return (await ownerOf(db, table, row.id)) === row.user_id; // lost a race with ourselves, or a conflict
}

export async function addPhoto(db: SupabaseClient, userId: string, body: Body): Promise<Result> {
  const { photoId, dataUrl } = body;
  if (!safeId(photoId)) return fail(400, "Invalid photo id", "bad_id");
  if (typeof dataUrl !== "string" || !dataUrl.startsWith(JPEG_PREFIX)) return fail(400, "Only JPEG photos can be uploaded", "bad_mime");
  if (dataUrl.length > JPEG_PREFIX.length + Math.ceil(MAX_BYTES / 3) * 4) return fail(413, "Photo is too large", "too_large");
  const buf = Buffer.from(dataUrl.slice(JPEG_PREFIX.length), "base64");
  if (buf.length > MAX_BYTES) return fail(413, "Photo is too large", "too_large");
  // The header is caller-supplied; the bytes must really be a JPEG.
  if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return fail(400, "Only JPEG photos can be uploaded", "mime_mismatch");
  const category = text(body.category, 40);
  if (category.toLowerCase() === "video") return fail(400, "Videos are never uploaded", "no_video");

  const id = normId(photoId);
  const owner = await ownerOf(db, "photos", id);
  if (owner) return owner === userId ? ok({ photoId: id, alreadySaved: true }) : conflict();

  const path = userId + "/" + id + ".jpg";
  const up = await db.storage.from(BUCKET).upload(path, buf, { contentType: "image/jpeg", upsert: false });
  // "Already exists" = an earlier try stored the bytes but not the row; keep that file.
  if (up.error && !/already exists/i.test(up.error.message)) return fail(502, "Upload failed", "storage_error");
  const url = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

  const saved = await insertOwned(db, "photos", {
    id, user_id: userId, url, category, label: text(body.label, 200) || null, order: 0, dup_meta: null,
  });
  return saved ? ok({ photoId: id }) : conflict();
}

export async function addDump(db: SupabaseClient, userId: string, body: Body): Promise<Result> {
  const { dumpId, photoIds } = body;
  if (!safeId(dumpId)) return fail(400, "Invalid dump id", "bad_id");
  if (!Array.isArray(photoIds) || photoIds.length < 1 || photoIds.length > MAX_PHOTOS || !photoIds.every(safeId)) {
    return fail(400, "A dump needs 1 to " + MAX_PHOTOS + " photos", "bad_photos");
  }
  const ids = Array.from(new Set((photoIds as string[]).map(normId))); // keeps the slide order

  const found = await db.from("photos").select("id, user_id").in("id", ids);
  if (found.error) throw found.error;
  if ((found.data || []).some((r) => r.user_id !== userId)) return conflict();
  if ((found.data || []).length !== ids.length) return fail(400, "Upload the photos first", "missing_photo");

  const id = normId(dumpId);
  const owner = await ownerOf(db, "dumps", id);
  if (owner && owner !== userId) return conflict();
  if (!owner) {
    const saved = await insertOwned(db, "dumps", {
      id, user_id: userId, title: text(body.title, 120) || "Untitled Dump", subtitle: "", description: "", public: false, captions: cleanCaptions(body.captions) ?? [],
    });
    if (!saved) return conflict();
  }

  // Slides are only written into a dump that has none, so a saved dump is never rearranged
  // and a try that stopped between the two inserts can still finish.
  const links = await db.from("dump_photos").select("photo_id").eq("dump_id", id).limit(1);
  if (links.error) throw links.error;
  if ((links.data || []).length) return ok({ dumpId: id, alreadySaved: true });
  const ins = await db.from("dump_photos").insert(ids.map((photo_id, order) => ({ dump_id: id, photo_id, order })));
  if (ins.error) throw ins.error;
  return ok({ dumpId: id });
}
