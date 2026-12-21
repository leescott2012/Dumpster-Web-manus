// Run: npx tsx server/dumpSync.check.ts
import assert from "node:assert";
import { mergeOrder } from "./mergeOrder.js";
import { mergePhoto, removeDump, setCaptions, setDump } from "./dumpSync.js";
import { normId } from "./normId.js";

const L = (s: string) => s.split("").filter(Boolean);
const M = (b: string | undefined, m: string, t: string) => mergeOrder(b === undefined ? undefined : L(b), L(m), L(t)).join("");
assert.equal(M(undefined, "abc", "cbd"), "abcd", "first meeting keeps both");
assert.equal(M("abc", "abc", "cab"), "cab", "their reorder");
assert.equal(M("abc", "cba", "abc"), "cba", "my reorder");
assert.equal(M("abc", "ab", "abc"), "ab", "my removal sticks");
assert.equal(M("abc", "abc", "bc"), "bc", "their removal sticks");
assert.equal(M("abc", "abcx", "aybc"), "aybcx", "both additions");
assert.equal(M("abc", "bca", "zabc"), "zbca", "new cover from the other side");
assert.equal(M("abc", "abc", "abc"), "abc");
assert.equal(M("", "ab", "ab"), "ab");

const t: Record<string, any[]> = { photos: [], dumps: [], dump_photos: [] };
const db: any = { from: (name: string) => {
  let test: ((r: any) => boolean)[] = [], op = "select", patch: any;
  const q: any = {
    select: () => q, delete: () => { op = "delete"; return q; }, update: (p: any) => { op = "update"; patch = p; return q; },
    eq: (k: string, v: any) => { test.push((r) => r[k] === v); return q; },
    in: (k: string, v: any[]) => { test.push((r) => v.includes(r[k])); return q; },
    insert: async (r: any) => { t[name].push(...[].concat(r)); return { error: null }; },
    then: (done: any) => {
      const hit = t[name].filter((r) => test.every((f) => f(r)));
      if (op === "delete") t[name] = t[name].filter((r) => !hit.includes(r));
      if (op === "update") hit.forEach((r) => Object.assign(r, patch));
      return done({ data: hit, error: null });
    },
  };
  return q;
} };
const [A, B, C, X, D, E] = ["a", "b", "c", "x", "d1", "d2"].map(normId);
t.photos.push(...[A, B, C].map((id) => ({ id, user_id: "me" })), { id: X, user_id: "other" });
t.dumps.push({ id: D, user_id: "me", title: "Old" }, { id: E, user_id: "other" });
t.dump_photos.push({ dump_id: D, photo_id: A, order: 0 }, { dump_id: D, photo_id: B, order: 1 });
const slides = () => t.dump_photos.filter((l) => l.dump_id === D).sort((a, b) => a.order - b.order).map((l) => l.photo_id);

async function main() {
  assert.equal((await setDump(db, "me", { dumpId: D, photoIds: [C], expected: [A] })).status, 409, "stale view refused");
  assert.equal((await setDump(db, "me", { dumpId: D, photoIds: [X], expected: [A, B] })).status, 400, "someone else's photo");
  assert.equal((await setDump(db, "me", { dumpId: E, photoIds: [A], expected: [] })).status, 404, "someone else's dump");
  assert.deepEqual(slides(), [A, B], "refusals change nothing");
  assert.equal((await setDump(db, "me", { dumpId: D, photoIds: [C, A, B], expected: [A, B], title: "New" })).status, 200);
  assert.deepEqual(slides(), [C, A, B]); assert.equal(t.dumps[0].title, "New");
  assert.equal((await mergePhoto(db, "me", { removeId: X, keepId: A })).body.already, true, "other account's photo untouched");
  assert.ok(t.photos.some((p) => p.id === X));
  await mergePhoto(db, "me", { removeId: B, keepId: A });
  assert.deepEqual(slides(), [C, A], "both copies in one dump become one");
  await mergePhoto(db, "me", { removeId: A, keepId: B }).then((r) => assert.equal(r.status, 400, "keeper must exist"));
  t.photos.push({ id: B, user_id: "me" });
  await mergePhoto(db, "me", { removeId: A, keepId: B });
  assert.deepEqual(slides(), [C, B], "dump now uses the kept copy"); assert.ok(!t.photos.some((p) => p.id === A));
  await setCaptions(db, "me", { dumpId: D, captions: [" a ", "a", "b", 5, ""] });
  assert.deepEqual((t.dumps.find((d) => d.id === D) as any).captions, ["a", "b"], "captions cleaned and saved");
  assert.equal((await setCaptions(db, "me", { dumpId: E, captions: ["x"] })).status, 404, "not someone else's dump");
  assert.equal((await setCaptions(db, "me", { dumpId: D, captions: "no" })).status, 400, "must be a list");
  await removeDump(db, "me", { dumpId: E });
  assert.ok(t.dumps.some((d) => d.id === E), "someone else's dump stays");
  await removeDump(db, "me", { dumpId: D });
  assert.ok(!t.dumps.some((d) => d.id === D)); assert.deepEqual(slides(), []); assert.ok(t.photos.some((p) => p.id === C), "photos stay");
  assert.equal((await removeDump(db, "me", { dumpId: D })).body.already, true, "safe to repeat");
  console.log("dumpSync ok");
}
void main();
