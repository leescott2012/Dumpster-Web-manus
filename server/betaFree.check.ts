// Run: npx tsx server/betaFree.check.ts
import assert from "node:assert";
import { isIosBeta, BETA_FREE_UNTIL } from "./creditGate.js";

const req = (h: Record<string, string>) => ({ headers: h }) as any;
assert.ok(isIosBeta(req({ "x-dumpstr-beta": "ios" }), BETA_FREE_UNTIL - 1), "iPhone testers are free");
assert.ok(!isIosBeta(req({}), BETA_FREE_UNTIL - 1), "web still pays");
assert.ok(!isIosBeta(req({ "x-dumpstr-beta": "ios" }), BETA_FREE_UNTIL), "ends by itself");
console.log("beta checks passed");
