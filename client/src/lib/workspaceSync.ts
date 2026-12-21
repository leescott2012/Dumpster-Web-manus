/**
 * Workspace cloud sync — OWNER ACCOUNT ONLY (beta).
 *
 * Reads the owner's dumps + photos from the EXISTING normalized Supabase
 * schema so the same content shows on every device:
 *
 *   photos(id, user_id, url, category, "order")
 *   dumps(id, user_id, title, subtitle, description)
 *   dump_photos(id, dump_id, photo_id, "order")   -- junction, ordered
 *
 * Pool = the user's photos that aren't attached to any dump.
 *
 * SCOPE: read-only for now (Phase 1). This makes already-synced content appear
 * cross-device without any risk to the seeded data. Writing local edits back to
 * the normalized tables is Phase 2 (see scheduleWorkspaceSave stub below).
 *
 * SAFETY: every call is wrapped. If RLS blocks the read, the tables are empty,
 * or anything errors, loadWorkspace returns null and the app keeps its existing
 * device-local state. Nothing here can break the live app.
 */
import { supabase } from "./supabase";
import { type Dump, type Photo, type PhotoMeta } from "./photoData";
import { notVideo } from "./videoStore";

// Sync runs for ANY signed-in user. RLS scopes every query to the user's own
// rows, so a user only ever loads their own workspace. Users without a cloud
// workspace get an empty result and keep their device-local state. No special
// "?owner=1" link is required — logging in is enough.
function syncEnabled(userId: string | null): userId is string {
  return !!userId;
}

interface PhotoRow {
  id: string; url: string; category: string | null; label: string | null; order: number | null;
  dup_meta: PhotoMeta | null; // despite the name: the full photo metadata (time, GPS, camera…)
}
interface DumpRow { id: string; title: string | null; subtitle: string | null; description: string | null; public: boolean | null; captions: string[] | null; }
interface DumpPhotoRow { dump_id: string; photo_id: string; order: number | null; }

function toPhoto(r: PhotoRow): Photo {
  // dup_meta round-trips only the byte-exact duplicate signature (see
  // photoDupes.ts) — without this, cross-device/reloaded photos lose their
  // EXIF fileSize signature and duplicate detection silently falls back to
  // exact-URL matching, which can never match two distinct uploads.
  // label round-trips the AI-generated description (photo.alt) — without
  // this, the scanned description shows once then vanishes on next reload.
  return {
    id: r.id, url: r.url, alt: r.label || "", isFavorite: false, category: r.category || "",
    meta: r.dup_meta || undefined,
  };
}

/**
 * Load the owner's workspace from the existing tables. Returns null when sync
 * is disabled, nothing is found, or on any error — caller keeps device-local.
 */
// What this tab last saw in the account, sent with every save so the server can tell "I removed
// this" from "another device added this and I never knew". Null until a load or save succeeds.
var _base: { userId: string; photos: string[]; dumps: Record<string, string[]> } | null = null;
var _saving = 0;
// What the account had for each dump's captions the last time this tab looked or saved. Lets a tab tell
// "the iPhone changed them" from "I changed them", so neither side wipes the other.
var _capsSeen: Record<string, string[]> = {};
function sameCaps(a?: string[], b?: string[]) { return JSON.stringify(a || []) === JSON.stringify(b || []); }
export function mergeCaps(id: string, mine?: string[], theirs?: string[]): string[] | undefined {
  var last = _capsSeen[id];
  var out: string[] | undefined;
  if (sameCaps(mine, theirs)) out = mine;
  else if (last !== undefined && sameCaps(mine, last)) out = theirs;      // only the other device changed them
  else if (last !== undefined && sameCaps(theirs, last)) out = mine;      // only this tab did
  else out = Array.from(new Set((mine || []).concat(theirs || [])));     // both did (or first meeting): keep both
  _capsSeen[id] = (theirs || []).slice();
  return out;
}
var _loadedAt = 0;

export function hasPendingWorkspaceSave(): boolean { return !!_pending || _saving > 0; }

/** True when it's safe and worthwhile to re-read the account (nothing waiting to be saved). */
export function canRefreshWorkspace(): boolean {
  return !_pending && _saving === 0 && Date.now() - _loadedAt > 20000;
}

export async function loadWorkspace(
  userId: string | null
): Promise<{ dumps: Dump[]; pool: Photo[] } | null> {
  if (!syncEnabled(userId)) return null;
  try {
    var photosRes = await supabase
      .from("photos")
      .select("id, url, category, label, order, dup_meta")
      .eq("user_id", userId);
    if (photosRes.error) return null;
    var photoRows = (photosRes.data || []) as PhotoRow[];
    if (photoRows.length === 0) return null; // nothing seeded → don't wipe local

    var dumpsRes = await supabase
      .from("dumps")
      .select("id, title, subtitle, description, captions, public")
      .eq("user_id", userId);
    if (dumpsRes.error) return null;
    var dumpRows = (dumpsRes.data || []) as DumpRow[];

    // Junction rows for this user's dumps (filter client-side by known dump ids).
    var dumpIds = dumpRows.map(function (d) { return d.id; });
    var links: DumpPhotoRow[] = [];
    if (dumpIds.length > 0) {
      var linkRes = await supabase
        .from("dump_photos")
        .select("dump_id, photo_id, order")
        .in("dump_id", dumpIds);
      if (linkRes.error) return null;
      links = (linkRes.data || []) as DumpPhotoRow[];
    }

    var photoById: Record<string, PhotoRow> = {};
    for (var i = 0; i < photoRows.length; i++) photoById[photoRows[i].id] = photoRows[i];

    var usedPhotoIds = new Set<string>();
    var linksByDump: Record<string, DumpPhotoRow[]> = {};
    for (var j = 0; j < links.length; j++) {
      var ln = links[j];
      if (!linksByDump[ln.dump_id]) linksByDump[ln.dump_id] = [];
      linksByDump[ln.dump_id].push(ln);
      usedPhotoIds.add(ln.photo_id);
    }

    var dumps: Dump[] = dumpRows.map(function (d, idx): Dump {
      var dl = (linksByDump[d.id] || []).slice().sort(function (a, b) {
        return (a.order || 0) - (b.order || 0);
      });
      var photos: Photo[] = [];
      for (var k = 0; k < dl.length; k++) {
        var pr = photoById[dl[k].photo_id];
        if (pr) photos.push(toPhoto(pr));
      }
      return {
        id: d.id,
        number: idx + 1,
        title: d.title || "Untitled",
        subtitle: d.subtitle || d.description || "",
        captions: Array.isArray(d.captions) && d.captions.length ? d.captions : undefined,
        photos: photos,
        public: !!d.public,
      };
    });

    // Pool = photos not attached to any dump, ordered by their "order".
    var pool: Photo[] = photoRows
      .filter(function (p) { return !usedPhotoIds.has(p.id); })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); })
      .map(toPhoto);

    var seenDumps: Record<string, string[]> = {};
    dumps.forEach(function (d) { seenDumps[d.id] = d.photos.map(function (p) { return p.id; }); });
    _base = { userId: userId as string, photos: photoRows.map(function (r) { return r.id; }), dumps: seenDumps };
    _loadedAt = Date.now();
    return { dumps: dumps, pool: pool };
  } catch {
    return null;
  }
}

// ── Phase 2: write-back ─────────────────────────────────────────────────────
// Local edits (reorder, move, rename, create/delete dump, new uploads) are
// pushed to /api/workspace, which reconciles them into the normalized tables
// and uploads any new photo bytes to Storage (service role, server-side).
// Saves are debounced; the server has a wipe-guard against empty payloads.

import { getAuthHeaders } from "./supabase";

function isCloudUrl(url: string) { return url.startsWith("http"); }
// videos are device-only by owner decision — never in the workspace payload.
function syncable(p: Photo) { return notVideo(p) && isCloudUrl(p.url); }

// Full photo metadata (owner decision 2026-10-26: save everything). The server allowlists it.
function dupMeta(p: Photo) {
  return p.meta && Object.keys(p.meta).length ? p.meta : undefined;
}

function serialize(dumps: Dump[], pool: Photo[]) {
  // Data-URL photos are too large for the workspace JSON (hits Vercel's 4.5 MB
  // body limit fast). They live in IndexedDB only; only HTTPS-URL photos sync.
  return {
    dumps: dumps.map(function (d) {
      var capsChanged = d.captions !== undefined && !sameCaps(d.captions, _capsSeen[d.id]);
      return {
        id: d.id, title: d.title, subtitle: d.subtitle,
        captions: capsChanged ? d.captions : undefined,   // only when this tab changed them
        photos: d.photos
          .filter(syncable)
          .map(function (p) { return { id: p.id, url: p.url, category: p.category, alt: p.alt, meta: dupMeta(p) }; }),
      };
    }),
    pool: pool
      .filter(syncable)
      // alt (the AI label) must be sent for pool photos too — the server writes label: alt || null,
      // so omitting it blanked every pool photo's saved label on each save.
      .map(function (p) { return { id: p.id, url: p.url, category: p.category, alt: p.alt, meta: dupMeta(p) }; }),
  };
}

export async function saveWorkspaceNow(
  userId: string | null,
  dumps: Dump[],
  pool: Photo[]
): Promise<void> {
  if (!syncEnabled(userId)) return;
  // Client-side wipe guard mirrors the server's — never push an empty workspace.
  if (dumps.length === 0 && pool.length === 0) return;
  var headers = await getAuthHeaders();
  if (!headers.Authorization) return; // not signed in → nothing to sync
  var sent = serialize(dumps, pool);
  var base = _base && _base.userId === userId ? { photos: _base.photos, dumps: _base.dumps } : undefined;
  var body = JSON.stringify(Object.assign({}, sent, { base: base }));
  // Browsers refuse keepalive requests over 64 KB, which made big libraries stop saving.
  var small = new Blob([body]).size < 60000;
  _saving++;
  try {
  // One retry — this is the only thing that makes an add/delete durable
  // (see api/workspace.ts), so a single dropped request otherwise silently
  // reverts the edit on next load. A network blip shouldn't do that.
  for (var attempt = 0; attempt < 2; attempt++) {
    try {
      var res = await fetch("/api/workspace", {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, headers),
        body: body,
        keepalive: small,
      });
      if (res.ok) {
        var savedDumps: Record<string, string[]> = {};
        var savedPhotos = sent.pool.map(function (p) { return p.id; });
        sent.dumps.forEach(function (d) {
          if (d.captions) _capsSeen[d.id] = d.captions.slice();
          savedDumps[d.id] = d.photos.map(function (p) { return p.id; });
          savedPhotos = savedPhotos.concat(savedDumps[d.id]);
        });
        _base = { userId: userId as string, photos: savedPhotos, dumps: savedDumps };
        return;
      }
    } catch (e) {
      if (attempt === 1) console.warn("[workspaceSync] save failed after retry:", e);
    }
    if (attempt === 0) await new Promise(function (r) { setTimeout(r, 1000); });
  }
  } finally { _saving--; }
}

/**
 * Upload one photo's bytes to Supabase Storage at import time and return its
 * public HTTPS URL. Returns null when not signed in, the url isn't a data URL,
 * or anything fails — caller keeps the data URL (device-local fallback).
 */
/** Toggle a dump's public/private flag. Owner-only server-side. */
export async function setDumpPublic(dumpId: string, isPublic: boolean): Promise<boolean> {
  try {
    var headers = await getAuthHeaders();
    if (!headers.Authorization) return false;
    var res = await fetch("/api/dump-visibility", {
      method: "PATCH",
      headers: Object.assign({ "Content-Type": "application/json" }, headers),
      body: JSON.stringify({ dumpId: dumpId, public: isPublic }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function uploadPhotoToCloud(id: string, dataUrl: string): Promise<string | null> {
  if (!dataUrl || dataUrl.indexOf("data:") !== 0) return null;
  if (dataUrl.indexOf("data:video/") === 0) return null; // videos are device-only by owner decision
  try {
    var headers = await getAuthHeaders();
    if (!headers.Authorization) return null; // guest → stays local
    var res = await fetch("/api/upload-photo", {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json" }, headers),
      body: JSON.stringify({ id: id, dataUrl: dataUrl }),
    });
    if (!res.ok) return null;
    var data = await res.json();
    return data && typeof data.url === "string" ? data.url : null;
  } catch {
    return null;
  }
}

var _timer: ReturnType<typeof setTimeout> | null = null;
var _pending: { userId: string; dumps: Dump[]; pool: Photo[] } | null = null;

export function scheduleWorkspaceSave(
  userId: string | null,
  dumps: Dump[],
  pool: Photo[]
): void {
  if (!syncEnabled(userId)) return;
  _pending = { userId: userId, dumps: dumps, pool: pool };
  if (_timer) clearTimeout(_timer);
  _timer = setTimeout(function () {
    _timer = null;
    var p = _pending; _pending = null;
    if (p) saveWorkspaceNow(p.userId, p.dumps, p.pool);
  }, 4000);
}

export function flushWorkspaceSave(): void {
  if (_timer) { clearTimeout(_timer); _timer = null; }
  var p = _pending; _pending = null;
  if (p) saveWorkspaceNow(p.userId, p.dumps, p.pool);
}

// ── Archived dump ids ────────────────────────────────────────────────────────
// Archive state lives client-side as an id list (useCarouselState). Two things
// used to lose it on re-sign-in:
//   1. /api/workspace rewrites non-UUID dump ids via normId(), so after a cloud
//      reload the dumps carry UUIDs the local archive list doesn't contain.
//   2. The list itself never left the device.
// normDumpId mirrors the server's normId so the client can store the id a dump
// WILL have after sync; the list itself is persisted per-user in the otherwise
// retired user_workspaces table (RLS already scopes rows to auth.uid()).

var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Client mirror of server/normId.ts normId() — must stay byte-identical. */
export async function normDumpId(id: string): Promise<string> {
  if (UUID_RE.test(id)) return id.toLowerCase();
  var buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode("dumpster:" + id));
  var bytes = new Uint8Array(buf);
  var h = "";
  for (var i = 0; i < bytes.length; i++) h += bytes[i].toString(16).padStart(2, "0");
  return (
    h.slice(0, 8) + "-" + h.slice(8, 12) + "-5" + h.slice(13, 16) + "-" +
    ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16) + h.slice(18, 20) +
    "-" + h.slice(20, 32)
  );
}

/** Pull the user's archived dump ids from the cloud. Null = none saved / error. */
export async function loadArchivedDumpIds(userId: string | null): Promise<string[] | null> {
  if (!syncEnabled(userId)) return null;
  try {
    // Own column: dumps_json has a CHECK (dumps_is_array), so the ids can't live in it.
    var res = await supabase.from("user_workspaces").select("archived_dump_ids").eq("id", userId).maybeSingle();
    if (res.error || !res.data) return null;
    var j = res.data.archived_dump_ids as unknown;
    if (Array.isArray(j)) return j.filter(function (x) { return typeof x === "string"; }) as string[];
    return null;
  } catch {
    return null;
  }
}

var _archiveTimer: ReturnType<typeof setTimeout> | null = null;
var _archivePending: { userId: string; ids: string[] } | null = null;

/** Debounced version of saveArchivedDumpIds — mirrors scheduleWorkspaceSave. */
export function scheduleArchivedDumpIdsSave(userId: string | null, ids: string[]): void {
  if (!syncEnabled(userId)) return;
  _archivePending = { userId: userId, ids: ids };
  if (_archiveTimer) clearTimeout(_archiveTimer);
  _archiveTimer = setTimeout(function () {
    _archiveTimer = null;
    var p = _archivePending; _archivePending = null;
    if (p) saveArchivedDumpIds(p.userId, p.ids);
  }, 2000);
}

/** Flush a pending archive-id save immediately — call on beforeunload. */
export function flushArchivedDumpIdsSave(): void {
  if (_archiveTimer) { clearTimeout(_archiveTimer); _archiveTimer = null; }
  var p = _archivePending; _archivePending = null;
  if (p) saveArchivedDumpIds(p.userId, p.ids);
}

/** Replace the user's cloud archive list. Last write wins (single-user data). */
export async function saveArchivedDumpIds(userId: string | null, ids: string[]): Promise<void> {
  if (!syncEnabled(userId)) return;
  try {
    // Update-only: the workspace row is created by the normal workspace save, and
    // dumps_json must stay an array (CHECK dumps_is_array), so never touch it here.
    var up = await supabase.from("user_workspaces")
      .update({ archived_dump_ids: ids, updated_at: new Date().toISOString() })
      .eq("id", userId);
    if (up.error) console.warn("[workspaceSync] archived-ids save failed:", up.error.message);
  } catch (e) {
    console.warn("[workspaceSync] archived-ids save failed:", e);
  }
}
