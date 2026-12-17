/**
 * Two devices changed the same ordered list of photo ids. Combine them against the last version
 * both agreed on (`base`): additions from either side are kept, a removal on either side sticks,
 * and the order comes from `mine` if it changed, else from `theirs`. With no base (first time
 * they meet) nothing can be told apart from a removal, so everything from both is kept.
 * Same rules as SyncLogic.mergeOrder in the iPhone app; keep them in step.
 */
export function mergeOrder(base: string[] | undefined, mine: string[], theirs: string[]): string[] {
  const m = Array.from(new Set(mine)), t = Array.from(new Set(theirs));
  const removed = new Set((base || []).filter((id) => !m.includes(id) || !t.includes(id)));
  const mineChanged = !base || m.length !== base.length || m.some((id, i) => id !== base[i]);
  const [lead, other] = mineChanged ? [m, t] : [t, m];
  const out = lead.filter((id) => !removed.has(id));
  if (!base) return out.concat(other.filter((id) => !out.includes(id)));
  other.forEach((id, i) => {
    if (removed.has(id) || out.includes(id)) return;
    // Put it after the same neighbour it follows on the other device.
    let at = 0;
    for (let k = i - 1; k >= 0; k--) { const j = out.indexOf(other[k]); if (j >= 0) { at = j + 1; break; } }
    out.splice(at, 0, id);
  });
  return out;
}
