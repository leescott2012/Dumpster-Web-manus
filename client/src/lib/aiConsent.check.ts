// Run: npx tsx client/src/lib/aiConsent.check.ts
import assert from "node:assert/strict";
import { aiFetch } from "./creditSync";

const store = new Map<string, string>();
let asks = 0, sent = 0, answer = false, now = 1_000_000;
Date.now = () => now;
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
(globalThis as any).window = { confirm: () => { asks++; return answer; } };
globalThis.fetch = async () => { sent++; return new Response("{}", { status: 200 }); };

(async () => {
const blocked = await aiFetch("/api/ai-label");
assert.equal(blocked.status, 403);
assert.equal((await blocked.json()).code, "ai_consent_declined");
await aiFetch("/api/ai-label");
assert.deepEqual([asks, sent], [1, 0], "declined: nothing sent, asked once");

now += 31_000; answer = true;
await aiFetch("/api/ai-label");
await aiFetch("/api/ai-caption");
assert.deepEqual([asks, sent], [2, 2], "allowed: asked once more, then remembered");
console.log("aiConsent OK");
})().catch((e) => { console.error(e); process.exit(1); });
