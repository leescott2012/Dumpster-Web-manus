/**
 * Marketing page at "/". Two jobs: show the iPhone app, get people to download it.
 * The old web app lives at /app (unlisted) until the owner decides its fate.
 * Set VITE_APP_STORE_URL once the App Store listing exists; until then the
 * button points at the public TestFlight beta and says so.
 */
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "wouter";

const TESTFLIGHT_URL = "https://testflight.apple.com/join/eEXYR4xH";
const STORE_URL = import.meta.env.VITE_APP_STORE_URL as string | undefined;
const DOWNLOAD_URL = STORE_URL || TESTFLIGHT_URL;
const DOWNLOAD_LABEL = STORE_URL ? "Download on the App Store" : "Join the iPhone beta";

const GOLD = "#c9a96a";

const SHOTS = [
  { src: "/shots/sequence.jpg", alt: "Dumpstr app showing a dump of nightlife and architecture photos in sequence", title: "Build the sequence" },
  { src: "/shots/ai.jpg", alt: "Dumpstr app showing an AI-labelled dump with a peak photo score", title: "AI sorts and scores" },
  { src: "/shots/build.jpg", alt: "Dumpstr app home screen with dump cards and photo counts", title: "All your dumps in one place" },
];

const FEATURES = [
  ["Drag into order", "Arrange up to 20 photos and see the flow before you post."],
  ["AI that gets the vibe", "Auto-generate a dump, label photos and write captions in your style."],
  ["Your photos stay yours", "Built for iPhone. Videos never leave your device."],
];

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function DownloadButton() {
  return (
    <a
      href={DOWNLOAD_URL}
      rel="noopener"
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        minHeight: 52, padding: "0 32px", borderRadius: 999,
        background: GOLD, color: "#0a0a0a", fontWeight: 700, fontSize: 17,
        textDecoration: "none", boxShadow: "0 8px 32px rgba(201,169,106,0.25)",
      }}
    >
      {DOWNLOAD_LABEL}
    </a>
  );
}

export default function Download() {
  return (
    <div style={{ background: "#0a0a0a", color: "#e8e8e8", minHeight: "100dvh", overflowX: "hidden" }}>
      <main>
        <section style={{ textAlign: "center", padding: "max(env(safe-area-inset-top),56px) 24px 40px", maxWidth: 720, margin: "0 auto" }}>
          <Reveal>
            <img src="/icon-192.png" width={72} height={72} alt="" style={{ borderRadius: 18, margin: "0 auto 20px" }} />
            <p style={{ letterSpacing: "0.3em", color: GOLD, fontWeight: 700, fontSize: 14, margin: 0 }}>DUMPSTR</p>
            <h1 style={{ fontSize: "clamp(36px, 9vw, 64px)", lineHeight: 1.05, fontWeight: 700, margin: "16px 0" }}>
              Make the perfect <span style={{ color: GOLD }}>Instagram dump</span>
            </h1>
            <p style={{ fontSize: 18, color: "#a0a0a0", margin: "0 auto 28px", maxWidth: 480 }}>
              Sequence your photos, let AI find the flow, and post a carousel that feels intentional.
            </p>
            <DownloadButton />
            {!STORE_URL && (
              <p style={{ fontSize: 13, color: "#8a8a8a", marginTop: 12 }}>
                Free beta on iPhone via TestFlight. App Store release coming soon.
              </p>
            )}
          </Reveal>
        </section>

        <section aria-label="App screenshots" style={{ padding: "16px 0 40px" }}>
          <div
            style={{
              display: "flex", gap: 20, overflowX: "auto", scrollSnapType: "x mandatory",
              padding: "8px max(24px, calc(50vw - 400px))", WebkitOverflowScrolling: "touch",
            }}
          >
            {SHOTS.map((s, i) => (
              <figure key={s.src} style={{ flex: "0 0 min(72vw, 280px)", scrollSnapAlign: "center", margin: 0 }}>
                <Reveal delay={i * 0.08}>
                  <div style={{ border: "3px solid #2a2a2a", borderRadius: 36, overflow: "hidden", background: "#111" }}>
                    <img
                      src={s.src} alt={s.alt} width={773} height={1500}
                      loading={i === 0 ? "eager" : "lazy"} decoding="async"
                      style={{ display: "block", width: "100%", height: "auto" }}
                    />
                  </div>
                  <figcaption style={{ textAlign: "center", color: "#a0a0a0", fontSize: 14, marginTop: 12 }}>{s.title}</figcaption>
                </Reveal>
              </figure>
            ))}
          </div>
        </section>

        <section style={{ maxWidth: 720, margin: "0 auto", padding: "0 24px 56px", display: "grid", gap: 16 }}>
          {FEATURES.map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.05}>
              <div style={{ border: "1px solid #1e1e1e", background: "#111", borderRadius: 20, padding: "20px 22px" }}>
                <h2 style={{ fontSize: 20, margin: 0, color: GOLD }}>{t}</h2>
                <p style={{ margin: "6px 0 0", color: "#a0a0a0", lineHeight: 1.5 }}>{d}</p>
              </div>
            </Reveal>
          ))}
        </section>

        <section style={{ textAlign: "center", padding: "0 24px 64px" }}>
          <Reveal>
            <h2 style={{ fontSize: 28, margin: "0 0 20px" }}>Ready to dump?</h2>
            <DownloadButton />
          </Reveal>
        </section>
      </main>

      <footer style={{ textAlign: "center", color: "#8a8a8a", fontSize: 13, padding: "24px 24px max(env(safe-area-inset-bottom),32px)", borderTop: "1px solid #1e1e1e" }}>
        <nav aria-label="Footer" style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/privacy" style={{ color: "#a0a0a0" }}>Privacy Policy</Link>
          <Link href="/terms" style={{ color: "#a0a0a0" }}>Terms of Service</Link>
          <a href="mailto:support@chamillioncollective.com" style={{ color: "#a0a0a0" }}>Contact</a>
        </nav>
        <p style={{ marginTop: 16 }}>© Chamillion Collective</p>
      </footer>
    </div>
  );
}
