import { createHash } from "crypto";

var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Already a UUID → keep. Otherwise derive a stable UUID (v5-style) from the id.
 * Mirrored by the web (workspaceSync.ts normDumpId) and iPhone (cloudDumpId) clients.
 */
export function normId(id: string): string {
  if (UUID_RE.test(id)) return id.toLowerCase();
  var h = createHash("sha1").update("dumpster:" + id).digest("hex");
  return (
    h.slice(0, 8) + "-" + h.slice(8, 12) + "-5" + h.slice(13, 16) + "-" +
    ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16) + h.slice(18, 20) +
    "-" + h.slice(20, 32)
  );
}
