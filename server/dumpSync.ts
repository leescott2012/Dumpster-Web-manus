/**
 * Changes to what is already in the caller's account, from the iPhone (POST /api/dump-upload).
 *  removeDump - the person deleted this dump on the iPhone; its photos stay
 *  setDump    - new photo order/title for one dump, refused when the account changed meanwhile
 *  setCaptions - the dump's caption list (replaces it; the iPhone sends it only when it changed there)
 *  mergePhoto - two copies of one picture: every dump uses the kept copy, the extra row goes.
 *               The image file itself is left in storage, so this can be undone by hand.
 * `userId` must come from the verified token.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { normId } from "./normId.js";
import type { Result } from "./dumpUpload.js";

type Body = Record<string, unknown>;
const SAFE_ID = /^[a-zA-Z0-9._-]{1,128}$/; // dots: iPhone dump ids
const fail = (status: number, error: string, code: string): Result => ({ status, body: { error, code } });
const ok = (body: Record<string, unknown> = {}): Result => ({ status: 200, body: { ok: true, ...body } });
const idList = (v: unknown, max: number): string[] | null =>
  Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string" && SAFE_ID.test(x))
    ? Array.from(new Set((v as string[]).map(normId))) : null;

/** A dump's captions: trimmed, no repeats, up to 30 of up to 1000 characters. null when it isn't a list. */
export function cleanCaptions(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  const list = v.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 1000)).filter(Boolean);
  return Array.from(new Set(list)).slice(0, 30);
}

async function must<T>(q: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as T;
}

export async function setDump(db: SupabaseClient, userId: string, body: Body): Promise<Result> {
  const [dump] = idList([body.dumpId], 1) || [];
  const ids = idList(body.photoIds, 20), expected = idList(body.expected, 200);
  if (!dump || !ids || !expected || ids.length < 1) return fail(400, "Invalid dump", "bad_dump");
  const own = await must<any[]>(db.from("dumps").select("id").eq("id", dump).eq("user_id", userId));
  if (!own.length) return fail(404, "That dump isn't in your account.", "no_dump");
  const photos = await must<any[]>(db.from("photos").select("id").eq("user_id", userId).in("id", ids));
  if (photos.length !== ids.length) return fail(400, "Upload the photos first", "missing_photo");

  const now = (await must<any[]>(db.from("dump_photos").select("photo_id, order").eq("dump_id", dump)))
    .sort((a, b) => a.order - b.order).map((r) => String(r.photo_id));
  if (now.join() !== expected.join()) return fail(409, "This dump changed on another device.", "changed");

  const rows = (list: string[]) => list.map((photo_id, order) => ({ dump_id: dump, photo_id, order }));
  if (ids.join() !== now.join()) {
    await must(db.from("dump_photos").delete().eq("dump_id", dump));
    const ins = await db.from("dump_photos").insert(rows(ids));
    if (ins.error) { await db.from("dump_photos").insert(rows(now)); throw ins.error; } // put it back
  }
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (title) await must(db.from("dumps").update({ title }).eq("id", dump).eq("user_id", userId));
  return ok({ dumpId: dump });
}

export async function setCaptions(db: SupabaseClient, userId: string, body: Body): Promise<Result> {
  const [dump] = idList([body.dumpId], 1) || [];
  const captions = cleanCaptions(body.captions);
  if (!dump || !captions) return fail(400, "Invalid dump", "bad_dump");
  const own = await must<any[]>(db.from("dumps").select("id").eq("id", dump).eq("user_id", userId));
  if (!own.length) return fail(404, "That dump isn't in your account.", "no_dump");
  await must(db.from("dumps").update({ captions }).eq("id", dump).eq("user_id", userId));
  return ok({ dumpId: dump });
}

export async function removeDump(db: SupabaseClient, userId: string, body: Body): Promise<Result> {
  const [dump] = idList([body.dumpId], 1) || [];
  if (!dump) return fail(400, "Invalid dump", "bad_dump");
  const own = await must<any[]>(db.from("dumps").select("id").eq("id", dump).eq("user_id", userId));
  if (!own.length) return ok({ already: true });
  await must(db.from("dump_photos").delete().eq("dump_id", dump));
  await must(db.from("dumps").delete().eq("id", dump).eq("user_id", userId));
  return ok();
}

export async function mergePhoto(db: SupabaseClient, userId: string, body: Body): Promise<Result> {
  const [gone] = idList([body.removeId], 1) || [], [keep] = idList([body.keepId], 1) || [];
  if (!gone || !keep || gone === keep) return fail(400, "Invalid photos", "bad_photos");
  const mine = (await must<any[]>(db.from("photos").select("id").eq("user_id", userId).in("id", [gone, keep]))).map((r) => r.id);
  if (!mine.includes(keep)) return fail(400, "The copy to keep isn't in your account.", "missing_photo");
  if (!mine.includes(gone)) return ok({ already: true });
  const links = await must<any[]>(db.from("dump_photos").select("dump_id, photo_id").in("photo_id", [gone, keep]));
  const hasKeep = new Set(links.filter((l) => l.photo_id === keep).map((l) => l.dump_id));
  for (const l of links.filter((x) => x.photo_id === gone)) {
    const q = hasKeep.has(l.dump_id) ? db.from("dump_photos").delete() : db.from("dump_photos").update({ photo_id: keep });
    await must(q.eq("dump_id", l.dump_id).eq("photo_id", gone));
  }
  await must(db.from("photos").delete().eq("id", gone).eq("user_id", userId));
  return ok();
}
