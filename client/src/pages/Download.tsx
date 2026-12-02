/**
 * Marketing page at "/". Layout follows the West download page: floating nav pill,
 * big headline beside a phone, feature blocks, FAQ, footer. Two jobs: explain the
 * iPhone app plainly, get people to download it. The old web app lives at /app (unlisted).
 * Set VITE_APP_STORE_URL once the App Store listing exists; until then the
 * button points at the public TestFlight beta and says so.
 * No fake ratings or reviews: add real ones only when they exist.
 */
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "wouter";

const TESTFLIGHT_URL = "https://testflight.apple.com/join/eEXYR4xH";
const STORE_URL = import.meta.env.VITE_APP_STORE_URL as string | undefined;
const DOWNLOAD_URL = STORE_URL || TESTFLIGHT_URL;
const DOWNLOAD_LABEL = STORE_URL ? "Download" : "Join the beta";

const GOLD = "#c9a96a";

// Screens are cropped on purpose: no faces, and the phones bleed off the bottom like West's.
const SHOTS = {
  home: { src: "/shots/home.jpg", alt: "Dumpstr home screen with dump cards and photo counts", w: 690, h: 1100 },
  filed: { src: "/shots/filed.jpg", alt: "A dump of nightlife and architecture photos, each labelled by AI", w: 690, h: 830 },
  auto: { src: "/shots/auto.jpg", alt: "The Auto-generate and New dump buttons above the photo pool", w: 690, h: 480 },
  actions: { src: "/shots/actions.jpg", alt: "Dump menu with Valet, Generate Captions and Export", w: 750, h: 1624 },
};

const STEPS = [
  ["1", "Add your photos", "Pull photos from your camera roll into one pool. Dumpstr flags near-duplicates so you pick the best one."],
  ["2", "Let AI sort them", "Each photo gets a label (nightlife, architecture, selfie…) and a score, so you can see what is strong."],
  ["3", "Build the dump", "Drag up to 20 photos into order. Tap Auto-generate and AI builds a flow for you."],
  ["4", "Caption and post", "Write or generate a caption in your voice, then save the set and share it to Instagram."],
];

const FEATURES = [
  {
    kicker: "Your sequence",
    title: "See the flow before you post",
    body: "A dump is an Instagram carousel of up to 20 photos. Drag photos into order, see the first and last frame, and spot where the set drags. Each dump shows a peak marker for its strongest photo.",
    shot: SHOTS.filed,
  },
  {
    kicker: "AI that gets the vibe",
    title: "Auto-generate a dump in one tap",
    body: "Tap Auto-generate and Dumpstr picks the best photos from your pool, labels each one, and builds a dump that matches your taste. Not happy? Generate again.",
    shot: SHOTS.auto,
  },
  {
    kicker: "Valet and captions",
    title: "Chat it into shape, then caption it",
    body: "Valet is the built-in assistant: ask it to reorder, swap photos or change the mood. Then generate three caption options in your voice, and export the set when it feels right.",
    shot: SHOTS.actions,
  },
];

const SMALL = [
  ["Duplicate finder", "Near-identical shots are tagged so you keep the best one."],
  ["Taste profile", "Describe your style, or scan your own Instagram account to build it."],
  ["Caption library", "Save the captions you like and ban the ones you don't."],
  ["3D preview", "Flip through the whole dump like a carousel before it goes live."],
  ["Videos stay private", "Videos are stored on your device only and never uploaded."],
  ["Sync with sign-in", "Sign in with Google or a text code to keep your photos on every device."],
];

const FAQ = [
  ["What is a dump?", "A photo dump is a carousel post on Instagram: a set of up to 20 photos shared in one go. Dumpstr helps you choose and order them."],
  ["Is Dumpstr free?", "The beta is free to join. AI actions use credits, and you can buy credit packs inside the app."],
  ["Does it post to Instagram for me?", "No. You save or share the finished set and post it yourself, so nothing goes out without you."],
  ["Does AI see my photos?", "Only when you use an AI feature, and the app asks your permission first. Videos are never sent anywhere."],
  ["Can I scan other people's Instagram accounts?", "No. The Instagram scan is for your own account only."],
  ["Which devices work?", "iPhone with iOS 17 or later. Android is not available."],
];

const CSS = `
.dl{background:#0a0a0a;color:#e8e8e8;min-height:100dvh;overflow-x:hidden;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter",system-ui,sans-serif}
.dl a{color:inherit}
.dl-nav{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:20;width:min(1080px,calc(100% - 24px));display:flex;align-items:center;justify-content:space-between;padding:10px 12px 10px 16px;border-radius:24px;background:rgba(24,24,24,.78);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.06)}
.dl-brand{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.22em;font-size:15px;text-decoration:none}
.dl-brand img{width:32px;height:32px;border-radius:9px}
.dl-links{display:flex;gap:28px;font-size:14px;font-weight:600}
.dl-links a{text-decoration:none;color:#d6d6d6}
.dl-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 24px;border-radius:999px;background:#f4f4f4;color:#0a0a0a!important;font-weight:700;font-size:15px;text-decoration:none}
.dl-btn.gold{background:${GOLD};box-shadow:0 8px 32px rgba(201,169,106,.25)}
.dl-hero{max-width:1080px;margin:0 auto;padding:130px 24px 40px;display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center;min-height:100dvh}
.dl-hero h1{font-size:clamp(52px,8vw,92px);line-height:.95;margin:0 0 20px;font-weight:900;letter-spacing:-.03em}
.dl-hero h1 span{color:${GOLD}}
.dl-lead{font-size:clamp(18px,2.2vw,24px);line-height:1.35;color:#b4b4b4;margin:0 0 28px;max-width:30ch}
.dl-note{font-size:13px;color:#8a8a8a;margin:14px 0 0}
.dl-phone{border:3px solid #2a2a2a;border-radius:44px;overflow:hidden;background:#111;box-shadow:0 40px 90px rgba(0,0,0,.6),0 0 80px rgba(201,169,106,.08)}
.dl-phone img{display:block;width:100%;height:auto}
.dl-hero .dl-phone{width:min(100%,300px);justify-self:center}
.dl-sec{max-width:1080px;margin:0 auto;padding:72px 24px}
.dl-sec h2{font-size:clamp(30px,4.4vw,48px);line-height:1.05;margin:0 0 14px;font-weight:800;letter-spacing:-.02em}
.dl-kick{color:${GOLD};font-weight:700;letter-spacing:.2em;font-size:12px;text-transform:uppercase;margin:0 0 12px}
.dl-sub{color:#a0a0a0;font-size:18px;line-height:1.5;max-width:56ch;margin:0 0 36px}
.dl-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.dl-card{border:1px solid #1e1e1e;background:#111;border-radius:22px;padding:22px}
.dl-card h3{margin:0 0 6px;font-size:18px;font-weight:700}
.dl-sec{scroll-margin-top:90px}
.dl-card p{margin:0;color:#a0a0a0;line-height:1.5;font-size:15px}
.dl-num{width:34px;height:34px;border-radius:50%;background:${GOLD};color:#0a0a0a;font-weight:800;display:grid;place-items:center;margin-bottom:14px}
.dl-feat{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center;padding:48px 48px 0;margin-bottom:20px;border:1px solid #1e1e1e;border-radius:36px;background:linear-gradient(180deg,#141414,#0e0e0e);overflow:hidden;min-height:460px}
.dl-feat>div:first-child{padding-bottom:48px}
.dl-feat>div:last-child{align-self:end}
.dl-feat:nth-child(even)>div:first-child{order:2}
.dl-feat .dl-phone{width:min(100%,290px);margin:0 auto;align-self:end;border-bottom:none;border-radius:44px 44px 0 0;box-shadow:0 -10px 70px rgba(201,169,106,.10);max-height:440px}
.dl-feat p.b{color:#a0a0a0;font-size:18px;line-height:1.55;margin:0;max-width:44ch}
.dl-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.dl-faq details{border-bottom:1px solid #1e1e1e;padding:18px 0}
.dl-faq summary{cursor:pointer;font-weight:700;font-size:18px;list-style:none}
.dl-faq summary::-webkit-details-marker{display:none}
.dl-faq summary::after{content:"+";float:right;color:${GOLD}}
.dl-faq details[open] summary::after{content:"–"}
.dl-faq p{color:#a0a0a0;line-height:1.55;margin:10px 0 0;max-width:62ch}
.dl-cta{text-align:center;padding:80px 24px}
.dl-foot{text-align:center;color:#8a8a8a;font-size:13px;padding:28px 24px max(env(safe-area-inset-bottom),32px);border-top:1px solid #1e1e1e}
.dl-foot nav{display:flex;gap:22px;justify-content:center;flex-wrap:wrap}
.dl-foot a{color:#a0a0a0}
@media(max-width:820px){
 .dl-links{display:none}
 .dl-hero{grid-template-columns:1fr;text-align:center;padding-top:110px;min-height:0}
 .dl-lead{margin-left:auto;margin-right:auto}
 .dl-steps,.dl-grid{grid-template-columns:1fr}
 .dl-feat{grid-template-columns:1fr;gap:28px;padding:32px 24px 0;min-height:0}
 .dl-feat>div:first-child{padding-bottom:0}
 .dl-feat:nth-child(even)>div:first-child{order:0}
 .dl-sec{padding:48px 20px}
}
`;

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

function Phone({ shot, eager }: { shot: { src: string; alt: string; w: number; h: number }; eager?: boolean }) {
  return (
    <div className="dl-phone">
      <img src={shot.src} alt={shot.alt} width={shot.w} height={shot.h} loading={eager ? "eager" : "lazy"} decoding="async" />
    </div>
  );
}

export default function Download() {
  return (
    <div className="dl">
      <style>{CSS}</style>

      <header className="dl-nav">
        <a href="#top" className="dl-brand"><img src="/icon-192.png" alt="" />DUMPSTR</a>
        <nav className="dl-links" aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
          <a href="mailto:support@chamillioncollective.com">Contact</a>
        </nav>
        <a className="dl-btn" href={DOWNLOAD_URL} rel="noopener">{DOWNLOAD_LABEL}</a>
      </header>

      <main id="top">
        <section className="dl-hero">
          <Reveal>
            <h1>DUMP<span>STR</span></h1>
            <p className="dl-lead">The photo dump planner for Instagram. Pick your best shots, put them in order, and write the caption.</p>
            <a className="dl-btn gold" href={DOWNLOAD_URL} rel="noopener">{DOWNLOAD_LABEL}</a>
            <p className="dl-note">
              {STORE_URL ? "Free for iPhone." : "Free iPhone beta through TestFlight. App Store release coming soon."}
            </p>
          </Reveal>
          <Reveal delay={0.1}><Phone shot={SHOTS.home} eager /></Reveal>
        </section>

        <section className="dl-sec" id="how">
          <Reveal>
            <p className="dl-kick">How it works</p>
            <h2>From camera roll to carousel in four steps</h2>
            <p className="dl-sub">Dumpstr is an iPhone app for planning an Instagram photo dump: a carousel of up to 20 photos. It does not post for you. It helps you choose, order and caption.</p>
          </Reveal>
          <div className="dl-steps">
            {STEPS.map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 0.06}>
                <div className="dl-card"><div className="dl-num">{n}</div><h3>{t}</h3><p>{d}</p></div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="dl-sec" id="features" style={{ paddingTop: 24 }}>
          {FEATURES.map((f) => (
            <div className="dl-feat" key={f.title}>
              <Reveal>
                <div className="dl-ft">
                  <p className="dl-kick">{f.kicker}</p>
                  <h2>{f.title}</h2>
                  <p className="b">{f.body}</p>
                </div>
              </Reveal>
              <Reveal delay={0.1}><Phone shot={f.shot} /></Reveal>
            </div>
          ))}
        </section>

        <section className="dl-sec" style={{ paddingTop: 24 }}>
          <Reveal>
            <p className="dl-kick">And more</p>
            <h2>Built for how people actually post</h2>
          </Reveal>
          <div className="dl-grid" style={{ marginTop: 28 }}>
            {SMALL.map(([t, d], i) => (
              <Reveal key={t} delay={(i % 3) * 0.05}>
                <div className="dl-card"><h3 style={{ color: GOLD }}>{t}</h3><p>{d}</p></div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="dl-sec dl-faq" id="faq">
          <Reveal>
            <p className="dl-kick">Questions</p>
            <h2>Good to know</h2>
          </Reveal>
          <div style={{ marginTop: 20 }}>
            {FAQ.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>

        <section className="dl-cta">
          <Reveal>
            <h2 style={{ fontSize: "clamp(30px,5vw,52px)", margin: "0 0 22px", fontWeight: 800, letterSpacing: "-.02em" }}>Ready to dump?</h2>
            <a className="dl-btn gold" href={DOWNLOAD_URL} rel="noopener">{DOWNLOAD_LABEL}</a>
          </Reveal>
        </section>
      </main>

      <footer className="dl-foot">
        <nav aria-label="Footer">
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms of Service</Link>
          <a href="mailto:support@chamillioncollective.com">Contact</a>
        </nav>
        <p style={{ marginTop: 16 }}>© Chamillion Collective. Not affiliated with Instagram or Meta.</p>
      </footer>
    </div>
  );
}
