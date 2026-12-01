// Run: TZ=America/New_York npx tsx client/src/lib/aiMeta.check.ts
import assert from "node:assert/strict";
import { aiMeta } from "./exif";

const eightPm = new Date(2026, 0, 26, 20, 21).getTime(); // camera clock time, parsed as local
const sent = aiMeta({ takenAt: eightPm, camera: "iPhone" })!;
assert.equal(new Date(sent.takenAt!).getUTCHours(), 20, "server must read the camera's clock hour");
assert.equal(new Date(sent.takenAt!).getUTCDate(), 26);
assert.equal(sent.camera, "iPhone");
assert.equal(aiMeta(undefined), undefined);
console.log("aiMeta ok");
