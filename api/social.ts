/**
 * /api/social — consolidated router for username/connections/DM/notifications/
 * dump-visibility endpoints. Same reasoning as api/admin.ts: Vercel Hobby caps
 * a deployment at 12 Serverless Functions, so new user-facing endpoints are
 * bundled behind this one function and dispatched by the `fn` query param.
 * Friendly public URLs are preserved via rewrites in vercel.json.
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";
import checkUsername from "../server/handlers/check-username.js";
import connections from "../server/handlers/connections.js";
import dm from "../server/handlers/dm.js";
import notifications from "../server/handlers/notifications.js";
import dumpComments from "../server/handlers/dump-comments.js";
import dumpVisibility from "../server/handlers/dump-visibility.js";
import dumpUpload from "../server/handlers/dump-upload.js";
import iapVerify from "../server/handlers/iap-verify.js";
import apiKeyTest from "../server/handlers/api-key-test.js";
import aiSuggestRefund from "../server/handlers/ai-suggest-refund.js";
import referralClaim from "../server/handlers/referral-claim.js";
import otpSend from "../server/handlers/otp-send.js";
import appleWebhook from "../server/handlers/apple-webhook.js";
import deleteAccount from "../server/handlers/delete-account.js";
import { captureServerError } from "../server/sentry.js";

type Handler = (req: VercelRequest, res: VercelResponse) => unknown | Promise<unknown>;

const ROUTES: Record<string, Handler> = {
  "check-username": checkUsername as Handler,
  "connections": connections as Handler,
  "dm": dm as Handler,
  "notifications": notifications as Handler,
  "dump-visibility": dumpVisibility as Handler,
  "dump-upload": dumpUpload as Handler,
  "dump-comments": dumpComments as Handler,
  "iap-verify": iapVerify as Handler,
  "apple-webhook": appleWebhook as Handler,
  "api-key-test": apiKeyTest as Handler,
  "otp-send": otpSend as Handler,
  "ai-suggest-refund": aiSuggestRefund as Handler,
  "referral-claim": referralClaim as Handler,
  "delete-account": deleteAccount as Handler,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const fn = String((req.query.fn as string | undefined) ?? "");
  const route = ROUTES[fn];
  if (!route) {
    return res.status(404).json({ error: `Unknown social route: ${fn || "(none)"}` });
  }
  try {
    return await route(req, res);
  } catch (err) {
    captureServerError(err, "social-router", { fn });
    if (!res.headersSent) res.status(500).json({ error: "Internal error" });
  }
}
