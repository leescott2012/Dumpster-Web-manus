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

// Real app screens. Photos are face-free. "pad" = capture lacks the status-bar strip, so it sits lower in the frame.
const SHOTS = {
  home: { src: "/shots/screen-home.jpg", alt: "Dumpstr home screen: Build Your Dumps with three dump cards", w: 690, h: 1338, pad: true },
  sequence: { src: "/shots/screen-sequence.jpg", alt: "A dump of nightlife and architecture photos, each labelled by AI", w: 690, h: 1338, pad: true },
  auto: { src: "/shots/screen-auto.jpg", alt: "A dump with a peak score above the Auto-generate button", w: 690, h: 1338, pad: true },
  valet: { src: "/shots/screen-valet.jpg", alt: "Dump menu with Valet, Generate Captions and Export", w: 750, h: 1624, pad: false },
};

const STEPS = [
  ["1", "Add your photos", "Pull photos from your camera roll into one pool. Dumpstr flags near-duplicates so you pick the best one."],
  ["2", "Let AI sort them", "Each photo gets a label (nightlife, architecture, selfie…) and a score, so you can see what is strong."],
  ["3", "Build the dump", "Drag up to 20 photos into order. Tap Auto-generate and AI builds a flow for you."],
  ["4", "Caption and post", "Write or generate a caption in your voice, then save the set and share it to Instagram."],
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
.dl-device{container-type:inline-size;width:min(100%,300px);margin:0 auto}
.dl-body{position:relative;width:100%;aspect-ratio:424/896;border-radius:15.4cqw;padding:2.6cqw;box-sizing:border-box;background:linear-gradient(145deg,#4a4a4d 0%,#1c1c1e 35%,#2a2a2d 70%,#505053 100%);box-shadow:0 0 0 .3cqw #0b0b0c,inset 0 0 0 .35cqw rgba(255,255,255,.18),0 40px 90px rgba(0,0,0,.65),0 0 90px rgba(201,169,106,.08)}
.dl-screen{position:relative;width:100%;height:100%;border-radius:12.9cqw;overflow:hidden;background:#0a0a0a;box-shadow:0 0 0 .6cqw #000}
.dl-shot{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:top}
.dl-shot.pad{top:11.5cqw;height:auto;object-fit:initial}
.dl-island{position:absolute;top:2.6cqw;left:50%;transform:translateX(-50%);width:29.7cqw;height:8.7cqw;border-radius:99px;background:#000}
.dl-status{position:absolute;top:0;left:0;right:0;height:13.5cqw;display:flex;align-items:center;justify-content:space-between;padding:1.2cqw 9.5cqw 0 10.5cqw;background:linear-gradient(#0a0a0a 55%,rgba(10,10,10,0))}
.dl-time{font-weight:700;font-size:4.2cqw;letter-spacing:-.01em;color:#fff}
.dl-icons{width:15.5cqw;height:auto}
.dl-home{position:absolute;bottom:1.9cqw;left:50%;transform:translateX(-50%);width:32.8cqw;height:1.3cqw;border-radius:99px;background:rgba(255,255,255,.9)}
.dl-body i{position:absolute;background:linear-gradient(90deg,#2a2a2d,#4b4b4f);border-radius:.6cqw}
.dl-btn-a{left:-.55cqw;top:17.5%;width:.9cqw;height:3.6%}
.dl-btn-v1{left:-.55cqw;top:24%;width:.9cqw;height:6.4%}
.dl-btn-v2{left:-.55cqw;top:32%;width:.9cqw;height:6.4%}
.dl-btn-p{right:-.55cqw;top:27%;width:.9cqw;height:10%}
.dl-hero .dl-device{justify-self:center}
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
.dl-bento{display:grid;grid-template-columns:repeat(6,1fr);gap:20px}
.dl-tile{position:relative;overflow:hidden;border-radius:34px;background:linear-gradient(180deg,#1d1d1f,#171718);border:1px solid #242426;padding:36px 32px;text-align:center;display:flex;flex-direction:column;align-items:center}
.dl-tile h3{line-height:1.15;margin:0 0 10px;font-size:clamp(22px,2.6vw,30px);font-weight:800;letter-spacing:-.02em}
.dl-tile p{margin:0;color:#b4b4b4;font-size:16.5px;line-height:1.5;max-width:40ch}
.dl-bento>div>.dl-tile{height:100%;box-sizing:border-box}
.s3{grid-column:span 3}.s6{grid-column:span 6}.s4{grid-column:span 4}.s2{grid-column:span 2}
.dl-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:0;width:100%;border-radius:22px;overflow:hidden;margin-top:28px;flex:1;min-height:230px}
.dl-strip img{width:100%;height:100%;object-fit:cover;display:block}
.dl-clip{position:relative;width:100%;overflow:hidden;display:flex;justify-content:center}
.dl-clip.tall{height:340px;margin-bottom:26px}
.dl-clip.tall .dl-device{position:absolute;bottom:-4px;width:min(78%,290px)}
.dl-clip.top{height:420px}
.dl-clip.top .dl-device{width:min(100%,340px);margin-top:0}
.dl-row{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center;width:100%;text-align:left}
.dl-row .tx p{max-width:34ch}
.dl-row .tx h3{text-align:left}
.dl-photo{width:100%;height:300px;object-fit:cover;border-radius:22px;margin-bottom:24px;display:block}
@media(max-width:820px){
 .s3,.s4,.s2,.s6{grid-column:span 6}
 .dl-row{grid-template-columns:1fr;text-align:center}
 .dl-row .tx h3{text-align:center}
 .dl-row .tx p{margin:0 auto}
 .dl-tile{padding:28px 20px}
}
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
 .dl-feat:nth-child(even)>div:first-child{order:0}
 .dl-sec{padding:48px 20px}
}
`;

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function StatusBar() {
  return (
    <div className="dl-status" aria-hidden="true">
      <span className="dl-time">9:41</span>
      <svg viewBox="0 0 66 12" className="dl-icons"><g fill="#fff"><rect x="0" y="7.5" width="3" height="4.5" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2.5" width="3" height="9.5" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/><path d="M29.5 2.4c2.4 0 4.6.9 6.2 2.5l-1.2 1.3a7.2 7.2 0 0 0-10 0L23.3 4.9a9 9 0 0 1 6.2-2.5Zm0 3.6c1.4 0 2.6.5 3.6 1.4l-1.3 1.3a3.5 3.5 0 0 0-4.6 0l-1.3-1.3A5.2 5.2 0 0 1 29.5 6Zm0 3.4 1.7 1.8-1.7 1.8-1.7-1.8 1.7-1.8Z" transform="translate(0 -1.3)"/></g><rect x="40.5" y=".5" width="22" height="11" rx="3.4" fill="none" stroke="#fff" strokeOpacity=".4"/><rect x="42" y="2" width="19" height="8" rx="2.2" fill="#fff"/><path d="M63.8 4.2v3.6c.8-.3 1.4-1 1.4-1.8s-.6-1.5-1.4-1.8Z" fill="#fff" fillOpacity=".45"/></svg>
    </div>
  );
}

function Phone({ shot, eager }: { shot: { src: string; alt: string; w: number; h: number; pad: boolean }; eager?: boolean }) {
  return (
    <div className="dl-device"><div className="dl-body">
      <i className="dl-btn-a" /><i className="dl-btn-v1" /><i className="dl-btn-v2" /><i className="dl-btn-p" />
      <div className="dl-screen">
        <img
          src={shot.src} alt={shot.alt} width={shot.w} height={shot.h}
          loading={eager ? "eager" : "lazy"} decoding="async"
          className={shot.pad ? "dl-shot pad" : "dl-shot"}
        />
        <StatusBar />
        <span className="dl-island" aria-hidden="true" />
        <span className="dl-home" aria-hidden="true" />
      </div>
    </div></div>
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
          <Reveal delay={0.1}><Phone shot={SHOTS.auto} eager /></Reveal>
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
          <Reveal>
            <p className="dl-kick">Features</p>
            <h2>Everything you need to post a better dump</h2>
          </Reveal>
          <div className="dl-bento" style={{ marginTop: 28 }}>
            <Reveal className="s3"><div className="dl-tile" style={{ height: "100%" }}>
              <h3>Your photo pool</h3>
              <p>Bring in your camera roll. Near-duplicates are flagged so you keep the best one, and photos you have used are marked.</p>
              <div className="dl-strip">
                <img src="/photos/street.jpg" alt="" loading="lazy" /><img src="/photos/neon.jpg" alt="" loading="lazy" /><img src="/photos/plate.jpg" alt="" loading="lazy" />
              </div>
            </div></Reveal>
            <Reveal delay={0.06} className="s3"><div className="dl-tile" style={{ height: "100%" }}>
              <div className="dl-clip tall"><Phone shot={SHOTS.auto} /></div>
              <h3>Auto-generate</h3>
              <p>One tap and AI builds a dump from your pool, labelling each photo and matching your taste. Not happy? Generate again.</p>
            </div></Reveal>

            <Reveal className="s6"><div className="dl-tile">
              <div className="dl-row">
                <div className="dl-clip top"><Phone shot={SHOTS.valet} /></div>
                <div className="tx">
                  <h3>Valet, your built-in assistant</h3>
                  <p>Ask Valet to reorder photos, swap one out or change the mood. Then generate three caption options in your voice and export the set.</p>
                </div>
              </div>
            </div></Reveal>

            <Reveal className="s4"><div className="dl-tile">
              <div className="dl-row">
                <Phone shot={SHOTS.sequence} />
                <div className="tx">
                  <h3>See the flow before you post</h3>
                  <p>Drag photos into order and see the first and last frame. Each dump shows a peak marker for its strongest photo.</p>
                </div>
              </div>
            </div></Reveal>
            <Reveal delay={0.06} className="s2"><div className="dl-tile" style={{ height: "100%", justifyContent: "flex-end" }}>
              <img className="dl-photo" src="/photos/cars.jpg" alt="" loading="lazy" style={{ flex: 1, minHeight: 240 }} />
              <h3>Labels and scores</h3>
              <p>Every photo gets a label and a score so you can spot what is strong.</p>
            </div></Reveal>

            <Reveal className="s3"><div className="dl-tile">
              <div className="dl-clip tall"><Phone shot={SHOTS.home} /></div>
              <h3>All your dumps at once</h3>
              <p>Run several dumps side by side, each up to 20 photos, and come back to them any time.</p>
            </div></Reveal>
            <Reveal delay={0.06} className="s3"><div className="dl-tile">
              <div className="dl-clip tall"><Phone shot={SHOTS.sequence} /></div>
              <h3>Your style, saved</h3>
              <p>Describe your taste or scan your own Instagram account, and every suggestion fits you.</p>
            </div></Reveal>
          </div>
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
