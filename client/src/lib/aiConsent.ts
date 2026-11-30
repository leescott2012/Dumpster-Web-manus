/**
 * Ask before photos or text go to a third-party AI (App Review 5.1.2; same
 * question as iOS AIConsent). Asked once per browser; "Cancel" blocks the call.
 */
export var AI_CONSENT_KEY = "dumpster_ai_consent";
export var AI_CONSENT_MESSAGE =
  "Use AI features?\n\nTo use AI, Dumpster sends the photos and text involved to outside AI companies: " +
  "Anthropic (Claude), with Google, OpenAI or OpenRouter as backups, or the provider whose key you add. " +
  "Instagram scans also use Apify. Videos are never sent.\n\nOK to allow, Cancel for not now.";

var declinedAt = 0;

export function hasAIConsent(): boolean {
  try {
    if (localStorage.getItem(AI_CONSENT_KEY) === "yes") return true;
  } catch (e) { /* storage blocked: ask each time */ }
  // A batch of requests right after "Cancel" must not ask again for each one.
  if (Date.now() - declinedAt < 30000) return false;
  if (!window.confirm(AI_CONSENT_MESSAGE)) {
    declinedAt = Date.now();
    return false;
  }
  try { localStorage.setItem(AI_CONSENT_KEY, "yes"); } catch (e) { /* ignore */ }
  return true;
}
