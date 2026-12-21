/**
 * POST /api/workspace — write-back (Phase 2 of cross-device sync).
 *
 * Persists the caller's full workspace (dumps + pool layout, plus any newly
 * uploaded photo bytes) into the normalized schema so edits sync to every
 * device:
 *   photos(id,user_id,url,category,"order")
 *   dumps(id,user_id,title,subtitle,description)
 *   dump_photos(dump_id,photo_id,"order")
 *
 * userId comes from the Supabase JWT (never the body). Writes use the service
 * role (server-side), so no client-side storage/table RLS write policies are
 * required.
 *
 * SAFETY / scope (v1 — layout sync, non-destructive to photos):
 *   - Upserts photos (uploading base64 → Storage bucket `workspace-uploads`).
 *   - Upserts dumps; rebuilds dump_photos to match the sent layout.
 *   - Deletes dumps that were removed locally (and their links) — photos rows
 *     are NEVER deleted, so nothing is lost; a photo removed from the pool will
 *     reappear in the pool on reload (documented limitation, fixed in a later
 *     pass with explicit photo deletion).
 *   - WIPE GUARD: refuses to save an empty workspace, so a load race can't
 *     blank the account.
 *   - IDs: a value that's already a UUID is kept; any client id (e.g.
 *     "upload-x", "dump-x") is mapped to a STABLE derived UUID (uuid v5-style),
 *     so repeated saves are idempotent without the client tracking ids.
 */
import type { IncomingMessage, ServerResponse } from "http";
import { getUserFromRequest } from "../server/creditGate.js";
import { supabaseAdmin } from "../server/supabaseAdmin.js";
import { captureServerError } from "../server/sentry.js";
import { normId } from "../server/normId.js";
import { mergeOrder } from "../server/mergeOrder.js";
import { cleanCaptions } from "../server/dumpSync.js";

export const config = { runtime: "nodejs", maxDuration: 30, memory: 512 };

var BUCKET = "workspace-uploads";

interface InPhoto {
  id: string; url: string; category?: string;
  // AI-generated specific label (photo.alt in the UI, e.g. "Matte black G-Wagon").
  alt?: string;
  // Full EXIF subset (time, GPS, camera, lens, exposure, dimensions) — see client/src/lib/photoData.ts
  // PhotoMeta. Allowlisted + range-checked by cleanMeta() before it is stored.
  meta?: Record<string, unknown>;
}
const META_NUM = ["takenAt", "lat", "lng", "iso", "focalLength", "fStop", "shutterSpeed", "orientation", "width", "height", "fileSize"] as const;
const META_STR = ["camera", "lens", "format"] as const;
/** Keep only known EXIF fields with sane types/ranges; null when nothing valid is left. */
function cleanMeta(m: Record<string, unknown> | undefined): Record<string, number | string> | null {
  if (!m || typeof m !== "object") return null;
  const out: Record<string, number | string> = {};
  for (const k of META_NUM) { const v = m[k]; if (typeof v === "number" && isFinite(v)) out[k] = v; }
  for (const k of META_STR) { const v = m[k]; if (typeof v === "string" && v) out[k] = v.slice(0, 120); }
  if (typeof out.lat === "number" && (out.lat < -90 || out.lat > 90)) { delete out.lat; delete out.lng; }
  if (typeof out.lng === "number" && (out.lng < -180 || out.lng > 180)) { delete out.lat; delete out.lng; }
  return Object.keys(out).length ? out : null;
}
interface InDump { id: string; title?: string; subtitle?: string; captions?: unknown; photos: InPhoto[] }
/** What the tab last saw in the account. Anything it never saw (added by another device) is kept. */
interface InBase { photos: string[]; dumps: Record<string, string[]> }
interface InBody { dumps: InDump[]; pool: InPhoto[]; base?: InBase }

function parseBody(req: IncomingMessage): Promise<InBody> {
  return new Promise(function (resolve, reject) {
    var chunks: Buffer[] = [];
    req.on("data", function (c: Buffer) { chunks.push(c); });
    req.on("end", function () {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString())); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

/** Upload a data: URL to Storage and return its public URL (or null on failure). */
async function uploadDataUrl(userId: string, photoId: string, dataUrl: string): Promise<string | null> {
  try {
    var comma = dataUrl.indexOf(",");
    if (comma < 0) return null;
    var header = dataUrl.slice(0, comma);
    var mime = (header.match(/data:([^;]+)/) || [])[1] || "image/jpeg";
    var buf = Buffer.from(dataUrl.slice(comma + 1), "base64");
    var path = userId + "/" + photoId + ".jpg";
    var up = await supabaseAdmin.storage.from(BUCKET).upload(path, buf, { contentType: mime, upsert: true });
    if (up.error) { console.warn("[workspace] upload failed:", up.error.message); return null; }
    var pub = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);
    return pub && pub.data ? pub.data.publicUrl : null;
  } catch (e) {
    console.warn("[workspace] upload threw:", e);
    return null;
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  function json(code: number, obj: unknown) {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  }
  if (req.method !== "POST") { res.writeHead(405).end("Method not allowed"); return; }

  var userId: string | null = null;
  try {
    userId = await getUserFromRequest(req);
    if (!userId) return json(401, { error: "Sign in to sync.", code: "auth_required" });

    var body = await parseBody(req);
    var dumps = Array.isArray(body.dumps) ? body.dumps : [];
    var pool = Array.isArray(body.pool) ? body.pool : [];

    // WIPE GUARD — never let an empty payload blank the account.
    var totalPhotos = pool.length + dumps.reduce(function (n, d) { return n + (d.photos ? d.photos.length : 0); }, 0);
    if (dumps.length === 0 && pool.length === 0) return json(400, { error: "Refusing to save empty workspace", code: "empty" });

    // Without a base (a tab opened before this shipped, or one that never finished loading) nothing is removed.
    var knownPhotos = new Set((body.base && Array.isArray(body.base.photos) ? body.base.photos : []).map(String).map(normId));
    var knownDumps: Record<string, string[]> = {};
    var baseDumps = (body.base && body.base.dumps) || {};
    Object.keys(baseDumps).forEach(function (k) {
      if (Array.isArray(baseDumps[k])) knownDumps[normId(k)] = baseDumps[k].map(String).map(normId);
    });

    // 1) Collect every unique photo (dump photos + pool), upload base64, upsert.
    var seen: Record<string, boolean> = {};
    var photoRows: Array<{ id: string; user_id: string; url: string; category: string; label: string | null; order: number; dup_meta: { fileSize?: number; width?: number; height?: number } | null }> = [];
    var idMap: Record<string, string> = {}; // localId -> dbId
    var order = 0;
    var all: InPhoto[] = [];
    for (var di = 0; di < dumps.length; di++) for (var pi = 0; pi < dumps[di].photos.length; pi++) all.push(dumps[di].photos[pi]);
    for (var qi = 0; qi < pool.length; qi++) all.push(pool[qi]);

    for (var i = 0; i < all.length; i++) {
      var ph = all[i];
      // videos are device-only by owner decision — refuse to store any, even if
      // a client sends one. Before `seen` so no dump_photos link is made either.
      if (ph.category === "Video" || (ph.url && (ph.url.indexOf("data:video/") === 0 || ph.url.indexOf("blob:") === 0))) continue;
      var dbId = normId(ph.id);
      idMap[ph.id] = dbId;
      if (seen[dbId]) continue;
      seen[dbId] = true;
      var url = ph.url;
      if (url && url.indexOf("data:") === 0) {
        var uploaded = await uploadDataUrl(userId, dbId, url);
        if (!uploaded) continue; // couldn't store bytes — skip this photo this round
        url = uploaded;
      }
      if (!url) continue;
      // Owner decision (Lee, 2026-10-26): save ALL photo metadata (time, place, camera…) so it
      // survives reloads and devices. Allowlist + validate; never forward the raw client object.
      var dupMeta = cleanMeta(ph.meta);
      photoRows.push({ id: dbId, user_id: userId, url: url, category: ph.category || "", label: ph.alt || null, order: order++, dup_meta: dupMeta });
    }

    // SECURITY: the service role bypasses RLS, so we must manually ensure none
    // of these ids belong to ANOTHER account before upserting (an attacker could
    // otherwise send a known UUID and overwrite someone else's row).
    var photoIds = photoRows.map(function (r) { return r.id; });
    if (photoIds.length > 0) {
      var ownP = await supabaseAdmin.from("photos").select("id, user_id").in("id", photoIds);
      if (!ownP.error && ownP.data && ownP.data.some(function (r) { return r.user_id !== userId; })) {
        return json(409, { error: "Photo id conflict with another account", code: "id_conflict" });
      }
      // This tab had seen it and it's gone now: another device removed or merged it. Don't bring it back.
      if (!ownP.error && ownP.data) {
        var stillThere = new Set(ownP.data.map(function (r) { return r.id as string; }));
        photoRows = photoRows.filter(function (r) {
          var keep = stillThere.has(r.id) || !knownPhotos.has(r.id);
          if (!keep) delete seen[r.id];
          return keep;
        });
      }
    }

    if (photoRows.length > 0) {
      var pUp = await supabaseAdmin.from("photos").upsert(photoRows, { onConflict: "id" });
      if (pUp.error) {
        captureServerError(pUp.error, "workspace.photos_upsert", { userId: userId });
        return json(500, { error: "Failed to save photos" });
      }
    }

    // 2) Upsert dumps.
    // A dump this tab had seen and the account no longer has was deleted elsewhere: don't bring it back.
    // (Its photos are still collected above, so they are not treated as removed.)
    var had = await supabaseAdmin.from("dumps").select("id").eq("user_id", userId);
    if (had.error) {
      captureServerError(had.error, "workspace.dumps_read", { userId: userId });
      return json(500, { error: "Failed to save dumps" });
    }
    var hadIds = new Set((had.data || []).map(function (r) { return r.id as string; }));
    dumps = dumps.filter(function (d) { return hadIds.has(normId(d.id)) || !knownDumps[normId(d.id)]; });
    var dumpRows = dumps.map(function (d) {
      return {
        id: normId(d.id), user_id: userId,
        title: d.title || "Untitled", subtitle: d.subtitle || "", description: d.subtitle || "",
      };
    });
    var keepDumpIds = dumpRows.map(function (d) { return d.id; });
    // SECURITY: same cross-account guard for dumps.
    if (keepDumpIds.length > 0) {
      var ownD = await supabaseAdmin.from("dumps").select("id, user_id").in("id", keepDumpIds);
      if (!ownD.error && ownD.data && ownD.data.some(function (r) { return r.user_id !== userId; })) {
        return json(409, { error: "Dump id conflict with another account", code: "id_conflict" });
      }
    }
    if (dumpRows.length > 0) {
      var dUp = await supabaseAdmin.from("dumps").upsert(dumpRows, { onConflict: "id" });
      if (dUp.error) {
        captureServerError(dUp.error, "workspace.dumps_upsert", { userId: userId });
        return json(500, { error: "Failed to save dumps" });
      }
      // Captions only for tabs that changed them (a tab that didn't send any leaves them alone).
      for (var ci = 0; ci < dumps.length; ci++) {
        var caps = cleanCaptions(dumps[ci].captions);
        if (caps) await supabaseAdmin.from("dumps").update({ captions: caps }).eq("id", normId(dumps[ci].id)).eq("user_id", userId);
      }
    }

    // 3) Delete dumps removed locally (+ their links). Photos are untouched.
    var existing = await supabaseAdmin.from("dumps").select("id").eq("user_id", userId);
    if (!existing.error && existing.data) {
      var stale = existing.data.map(function (r) { return r.id as string; }).filter(function (id) { return keepDumpIds.indexOf(id) < 0 && !!knownDumps[id]; });
      if (stale.length > 0) {
        await supabaseAdmin.from("dump_photos").delete().in("dump_id", stale);
        await supabaseAdmin.from("dumps").delete().in("id", stale);
      }
    }

    // 4) Rebuild dump_photos for each sent dump, merged with what other devices changed meanwhile.
    for (var dd = 0; dd < dumps.length; dd++) {
      var dumpId = normId(dumps[dd].id);
      var cur = await supabaseAdmin.from("dump_photos").select("photo_id, order").eq("dump_id", dumpId);
      if (cur.error) {
        captureServerError(cur.error, "workspace.dump_photos_read", { userId: userId });
        return json(500, { error: "Failed to save dump layout" });
      }
      var theirs = (cur.data || []).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (r) { return String(r.photo_id); });
      var mine = dumps[dd].photos
        .map(function (p) { return idMap[p.id] || normId(p.id); })
        // guard: only link photos we actually persisted
        .filter(function (id) { return seen[id]; });
      var merged = mergeOrder(knownDumps[dumpId], mine, theirs);
      if (merged.join() === theirs.join()) continue;
      await supabaseAdmin.from("dump_photos").delete().eq("dump_id", dumpId);
      var links = merged.map(function (id, idx) { return { dump_id: dumpId, photo_id: id, order: idx }; });
      if (links.length > 0) {
        var lIns = await supabaseAdmin.from("dump_photos").insert(links);
        if (lIns.error) {
          captureServerError(lIns.error, "workspace.dump_photos_insert", { userId: userId });
          return json(500, { error: "Failed to save dump layout" });
        }
      }
    }

    // 5) Delete photos removed locally. The pool is rebuilt on load from
    //    "photos not attached to a dump", so a leftover row reappears in the
    //    pool forever unless we prune it here (this is the explicit photo
    //    deletion the v1 note deferred). SAFETY: only the caller's own rows,
    //    only ids absent from this payload, and only when the payload actually
    //    carried photo entries (all.length > 0) — so a racy empty payload can
    //    never wipe the account. Gating on `all` (what the client sent) rather
    //    than `photoRows` (what survived upload) matters: a delete that leaves
    //    every remaining photo already-synced still has photoRows entries, but
    //    a round where uploads happened to fail shouldn't silently mean "there
    //    were no photos" and skip pruning what the user actually deleted.
    if (all.length > 0) {
      var existingP = await supabaseAdmin.from("photos").select("id, url").eq("user_id", userId);
      if (!existingP.error && existingP.data) {
        var keepPhotoIds: Record<string, boolean> = {};
        for (var kp = 0; kp < photoRows.length; kp++) keepPhotoIds[photoRows[kp].id] = true;
        // Only photos this tab knew about: one another device just added is not "removed".
        var staleRows = existingP.data.filter(function (r) { return !keepPhotoIds[r.id as string] && knownPhotos.has(r.id as string); });
        var staleP = staleRows.map(function (r) { return r.id as string; });
        if (staleP.length > 0) {
          await supabaseAdmin.from("dump_photos").delete().in("photo_id", staleP);
          await supabaseAdmin.from("photos").delete().in("id", staleP);
          // Remove the image bytes too, not just the row — otherwise a deleted
          // photo stays reachable at its URL forever. Only paths inside this
          // user's own folder; best-effort so a storage hiccup never fails the save.
          var stalePaths = staleRows
            .map(function (r) { return String(r.url || "").split("/" + BUCKET + "/")[1] || ""; })
            .filter(function (path) { return path.indexOf(userId + "/") === 0; });
          if (stalePaths.length > 0) {
            var rm = await supabaseAdmin.storage.from(BUCKET).remove(stalePaths);
            if (rm.error) captureServerError(rm.error, "workspace.storage_remove", { userId: userId });
          }
        }
      }
    }

    return json(200, { ok: true, dumps: dumpRows.length, photos: photoRows.length, totalSent: totalPhotos });
  } catch (err) {
    captureServerError(err, "workspace", { userId: userId });
    return json(500, { error: "Server error" });
  }
}
