/**
 * POST /api/dump-upload — add one dump to the signed-in user's account (iPhone share).
 *   { action: "photo", photoId, dataUrl, category?, label? }   one JPEG per request
 *   { action: "dump", dumpId, title?, photoIds }               after its photos
 *   { action: "set_dump", dumpId, title?, photoIds, expected }   see ../dumpSync.ts
 *   { action: "merge_photo", removeId, keepId }
 *   { action: "delete_dump", dumpId }
 *   { action: "set_captions", dumpId, captions }
 * The first two only ever add; see ../dumpUpload.ts.
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getUserFromRequest } from "../creditGate.js";
import { enforceRateLimit } from "../rateLimit.js";
import { supabaseAdmin } from "../supabaseAdmin.js";
import { captureServerError } from "../sentry.js";
import { addDump, addPhoto } from "../dumpUpload.js";
import { mergePhoto, removeDump, setCaptions, setDump } from "../dumpSync.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "POST") return res.status(405).end();
    const userId = await getUserFromRequest(req);
    if (!userId) return res.status(401).json({ error: "Sign in required." });
    if (!(await enforceRateLimit(req, res, "dump_upload", userId))) return;

    const body = (req.body || {}) as Record<string, unknown>;
    const run = body.action === "photo" ? addPhoto : body.action === "dump" ? addDump
      : body.action === "set_dump" ? setDump : body.action === "merge_photo" ? mergePhoto : body.action === "delete_dump" ? removeDump : body.action === "set_captions" ? setCaptions : null;
    if (!run) return res.status(400).json({ error: "Unknown action" });

    const result = await run(supabaseAdmin, userId, body);
    if (result.status >= 500) captureServerError(new Error(String(result.body.code)), "dump-upload", { userId });
    return res.status(result.status).json(result.body);
  } catch (err) {
    captureServerError(err, "dump-upload", { method: req.method });
    if (!res.headersSent) return res.status(500).json({ error: "Couldn't save to your account. Try again." });
  }
}
