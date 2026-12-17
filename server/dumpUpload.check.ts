// Run: npx tsx server/dumpUpload.check.ts
import assert from "node:assert";
import { addDump, addPhoto } from "./dumpUpload.js";
import { normId } from "./normId.js";

// In-memory stand-in. It has no update/upsert/delete/remove, so using one throws.
type Row = Record<string, any>;
const tables: Record<string, Row[]> = { photos: [], dumps: [], dump_photos: [] };
const files = new Map<string, Buffer>();
const db: any = {
  from: (t: string) => ({
    select: () => {
      let rows = tables[t];
      const q: any = {
        eq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); return q; },
        in: (k: string, v: unknown[]) => { rows = rows.filter((r) => v.includes(r[k])); return q; },
        limit: (n: number) => { rows = rows.slice(0, n); return q; },
        then: (done: (x: unknown) => unknown) => done({ data: rows, error: null }),
      };
      return q;
    },
    insert: async (row: Row | Row[]) => {
      const rows = Array.isArray(row) ? row : [row];
      if (rows.some((r) => r.id && tables[t].some((x) => x.id === r.id))) return { error: { code: "23505" } };
      tables[t].push(...rows);
      return { error: null };
    },
  }),
  storage: {
    from: () => ({
      upload: async (path: string, buf: Buffer, o: { upsert: boolean }) => {
        assert.strictEqual(o.upsert, false, "never overwrite a file");
        if (files.has(path)) return { error: { message: "The resource already exists" } };
        files.set(path, buf);
        return { error: null };
      },
      getPublicUrl: (path: string) => ({ data: { publicUrl: "https://x/" + path } }),
    }),
  },
};

const jpeg = (n: number) => "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, n]).toString("base64");
const snapshot = () => JSON.stringify([tables, Array.from(files)]);

(async () => {
  // Input limits
  const bad = async (r: Promise<{ status: number }>, status: number, why: string) => assert.strictEqual((await r).status, status, why);
  await bad(addPhoto(db, "me", { photoId: "../x", dataUrl: jpeg(1) }), 400, "path traversal id");
  await bad(addPhoto(db, "me", { photoId: "p1", dataUrl: "data:video/mp4;base64,AAAA" }), 400, "video");
  await bad(addPhoto(db, "me", { photoId: "p1", dataUrl: "data:image/jpeg;base64," + Buffer.from("<svg/>").toString("base64") }), 400, "fake jpeg");
  await bad(addPhoto(db, "me", { photoId: "p1", dataUrl: jpeg(1) + "A".repeat(4_300_000) }), 413, "too big");
  await bad(addPhoto(db, "me", { photoId: "p1", dataUrl: jpeg(1), category: "Video" }), 400, "video category");
  await bad(addDump(db, "me", { dumpId: "d1", photoIds: [] }), 400, "empty dump");
  await bad(addDump(db, "me", { dumpId: "d1", photoIds: Array.from({ length: 21 }, (_, i) => "p" + i) }), 400, "21 photos");
  await bad(addDump(db, "me", { dumpId: "d1", photoIds: ["nope"] }), 400, "photos not uploaded");
  assert.strictEqual(snapshot(), JSON.stringify([{ photos: [], dumps: [], dump_photos: [] }, []]), "rejected calls write nothing");

  // Save, in order, under the caller's id even if the body names someone else
  await addPhoto(db, "me", { photoId: "p1", dataUrl: jpeg(1), userId: "them", user_id: "them" });
  await addPhoto(db, "me", { photoId: "p2", dataUrl: jpeg(2) });
  assert.strictEqual((await addDump(db, "me", { dumpId: "d1", title: "Trip", photoIds: ["p2", "p1"], userId: "them" })).status, 200);
  assert.ok(tables.photos.every((r) => r.user_id === "me") && tables.dumps[0].user_id === "me");
  assert.ok(Array.from(files.keys()).every((p) => p.startsWith("me/")));
  assert.strictEqual(tables.dumps[0].public, false);
  assert.deepStrictEqual(tables.dump_photos.map((l) => l.photo_id), [normId("p2"), normId("p1")]);

  // Re-run: no duplicates, nothing changed
  const saved = snapshot();
  assert.strictEqual((await addPhoto(db, "me", { photoId: "p1", dataUrl: jpeg(9) })).body.alreadySaved, true);
  assert.strictEqual((await addDump(db, "me", { dumpId: "d1", title: "Other", photoIds: ["p1"] })).body.alreadySaved, true);
  assert.strictEqual(snapshot(), saved, "add-only");

  // Someone else's ids are refused and untouched
  await bad(addPhoto(db, "them", { photoId: "p1", dataUrl: jpeg(3) }), 409, "their photo id");
  await bad(addDump(db, "them", { dumpId: "d2", photoIds: ["p1"] }), 409, "linking my photo");
  await bad(addPhoto(db, "them", { photoId: normId("p1"), dataUrl: jpeg(3) }), 409, "raw cloud uuid");
  assert.strictEqual(snapshot(), saved);
  await addPhoto(db, "them", { photoId: "q1", dataUrl: jpeg(4) });
  const theirs = snapshot();
  await bad(addDump(db, "them", { dumpId: "d1", photoIds: ["q1"] }), 409, "my dump id");
  assert.strictEqual(snapshot(), theirs);

  // Bytes left by a failed try are reused, not replaced
  files.set("me/" + normId("p3") + ".jpg", Buffer.from("old"));
  assert.strictEqual((await addPhoto(db, "me", { photoId: "p3", dataUrl: jpeg(5) })).status, 200);
  assert.strictEqual(String(files.get("me/" + normId("p3") + ".jpg")), "old");

  // Real iPhone dump ids carry a dot; refusing them kept every phone-made dump off the website.
  assert.strictEqual((await addDump(db, "me", { dumpId: "d-1797540000.123456", title: "Recent", photoIds: ["p1"] })).status, 200);
  console.log("dump upload checks passed");
})().catch((e) => { console.error(e); process.exit(1); });
