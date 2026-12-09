/**
 * IGScrubSheet — learn your own Instagram account's style and save it as a Dump Style.
 * It never adds photos: the only photos in the app are ones the user picks from their device.
 */
import { useTrackWhenOpen } from "@/lib/analytics";
import { useState, useEffect } from "react";
import { X, Instagram, AlertCircle, Loader } from "lucide-react";
import { toast } from "sonner";
import { scrubInstagramProfile, parseIgHandle, saveAccountAsDumpStyle } from "@/lib/igProfileScrub";

interface IGScrubSheetProps {
  open: boolean;
  onClose: () => void;
}

export default function IGScrubSheet({ open, onClose }: IGScrubSheetProps) {
  useTrackWhenOpen(open, "feature_igscrub");
  var [text, setText] = useState("");
  // Beta: scanning is limited to your own account (self-attested). Other people's profiles are an Instagram-terms risk.
  var [isOwn, setIsOwn] = useState(false);
  var [error, setError] = useState<string | null>(null);
  var [busy, setBusy] = useState(false);
  var [done, setDone] = useState<string | null>(null);
  var handle = parseIgHandle(text.trim());

  useEffect(function() {
    if (open) { setText(""); setError(null); setBusy(false); setDone(null); }
  }, [open]);

  var saveStyle = async function() {
    if (!handle) return;
    setBusy(true); setError(null); setDone(null);
    try {
      saveAccountAsDumpStyle(handle, await scrubInstagramProfile(handle));
      setDone("@" + handle);
      toast.success("Saved @" + handle + " as a Dump Style");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Couldn't read that account. Try again in a minute.");
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;
  var ready = !!handle && isOwn && !busy;

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)", zIndex: 430 }} />
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 431, background: "#0e0e0e",
        borderTop: "1px solid #2a2a2a", borderRadius: "20px 20px 0 0", maxHeight: "92vh", overflowY: "auto",
        padding: "18px 24px 40px",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Instagram size={18} color="#C87EC8" />
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>Instagram Scrub</div>
              <div style={{ fontSize: 11, color: "#8a8a8a" }}>Learns your style. Never adds photos.</div>
            </div>
          </div>
          <button aria-label="Close" onClick={onClose} style={{
            width: 32, height: 32, borderRadius: "50%", background: "#1a1a1a", border: "1px solid #2a2a2a",
            display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#8a8a8a",
          }}>
            <X size={15} />
          </button>
        </div>

        <input
          value={text}
          onChange={function(e) { setText(e.target.value); setError(null); setDone(null); }}
          placeholder="@yourname"
          aria-label="Your Instagram name"
          autoCapitalize="none"
          autoFocus
          style={{
            width: "100%", boxSizing: "border-box", background: "#141414", border: "1px solid #2a2a2a", borderRadius: 10,
            padding: "12px 14px", fontSize: 14, color: "#e8e8e8", fontFamily: "inherit",
          }}
        />

        <label style={{ marginTop: 12, display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12, color: "#aaa", lineHeight: 1.5, cursor: "pointer" }}>
          <input type="checkbox" checked={isOwn} onChange={function(e) { setIsOwn(e.target.checked); }} style={{ marginTop: 3 }} />
          <span>This is my own Instagram account.</span>
        </label>

        {error && (
          <div style={{ marginTop: 12, display: "flex", gap: 8, fontSize: 12, color: "#ef4444", lineHeight: 1.5 }}>
            <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 2 }} /> {error}
          </div>
        )}

        <button
          onClick={saveStyle}
          disabled={!ready}
          style={{
            marginTop: 16, width: "100%", borderRadius: 12, padding: 14, border: "none",
            background: ready ? "var(--accent)" : "#1a1a1a", color: ready ? "#000" : "#666",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            fontSize: 14, fontWeight: 700, fontFamily: "inherit", cursor: ready ? "pointer" : "not-allowed",
          }}
        >
          {busy
            ? <><Loader size={14} style={{ animation: "spin 0.8s linear infinite" }} /> Reading your style… (up to a minute)</>
            : "Save my style (free)"}
        </button>
        {done && (
          <div style={{ marginTop: 10, fontSize: 12, color: "#4ade80", lineHeight: 1.5 }}>
            Saved {done} as a Dump Style. Find it under Dump Styles in AI Tools and turn it on.
          </div>
        )}
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </>
  );
}
