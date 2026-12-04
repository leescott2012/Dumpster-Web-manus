/**
 * Marketing page at "/". Layout follows the West download page: floating nav pill, big
 * headline beside a phone, a puzzle grid of tiles, FAQ, footer. The screens are real
 * captures from the iPhone app (face-free photos), so each tile's picture shows what its
 * words say. The web app lives at /app, linked as "Sign in".
 * Set VITE_APP_STORE_URL once the App Store listing exists; until then the button points
 * at the public TestFlight beta and says so. No fake ratings or reviews.
 */
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "wouter";

const TESTFLIGHT_URL = "https://testflight.apple.com/join/eEXYR4xH";
const STORE_URL = import.meta.env.VITE_APP_STORE_URL as string | undefined;
const DOWNLOAD_URL = STORE_URL || TESTFLIGHT_URL;
const DOWNLOAD_LABEL = STORE_URL ? "Download free" : "Get early access";
const GOLD = "#c9a96a";

type Shot = { src: string; alt: string };
const SHOTS: Record<string, Shot> = {
  dump: { src: "/shots/screen-dump.jpg", alt: "A dump of six photos laid out in order, with a Lifestyle label" },
  pool: { src: "/shots/screen-pool.jpg", alt: "The photo pool: a grid of imported photos" },
  select: { src: "/shots/screen-select.jpg", alt: "Six photos selected in order, numbered 1 to 6, with an Add to dump button" },
  menu: { src: "/shots/screen-menu.jpg", alt: "Dump menu: Valet, Generate Captions, Send to Instagram, Export, Preview in 3D" },
  threeD: { src: "/shots/screen-3d.jpg", alt: "A 3D carousel preview of the dump with the line drag to spin" },
  auto: { src: "/shots/screen-auto.jpg", alt: "The AI Dump Builder with a photo count and an Auto-generate button" },
};

const STEPS = [
  ["1", "Drop them in", "Bring in the photos you love."],
  ["2", "Tap your favorites", "Tap in the order you want."],
  ["3", "Make it flow", "Reorder, caption, preview in 3D."],
  ["4", "Post it", "Looks planned. Because it was."],
];

const FAQ = [
  ["What is a dump?", "A photo dump is an Instagram carousel: a set of up to 20 photos posted together. Dumpstr helps you choose and order them."],
  ["Is Dumpstr free?", "Yes, the beta is free to join. AI actions use credits, and you can buy more inside the app."],
  ["Does it post to Instagram for me?", "No. Tap Send to Instagram and you finish the post yourself, so nothing goes out without you."],
  ["Does AI see my photos?", "Only when you use an AI feature, and the app asks your permission first. Videos are never uploaded."],
  ["Can I scan other people's Instagram accounts?", "No. The Instagram scan is for your own account only."],
  ["Which devices work?", "iPhone with iOS 17 or later. Android is not available."],
];

const CSS = `
.dl{background:#0a0a0a;color:#f2f2f2;min-height:100dvh;overflow-x:hidden;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.dl a{color:inherit}
.dl-nav{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:20;width:min(1080px,calc(100% - 24px));display:flex;align-items:center;justify-content:space-between;padding:10px 12px 10px 16px;border-radius:24px;background:rgba(24,24,24,.78);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.06)}
.dl-brand{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.22em;font-size:15px;text-decoration:none}
.dl-brand img{width:32px;height:32px;border-radius:9px}
.dl-links{display:flex;gap:28px;font-size:14px;font-weight:600}
.dl-links a{text-decoration:none;color:#d6d6d6}
.dl-btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 26px;border-radius:999px;background:#f4f4f4;color:#0a0a0a!important;font-weight:700;font-size:15px;text-decoration:none}
.dl-btn.gold{background:${GOLD};box-shadow:0 8px 32px rgba(201,169,106,.25)}
.dl-hero{max-width:1080px;margin:0 auto;padding:120px 24px 40px;display:grid;grid-template-columns:1.05fr .95fr;gap:40px;align-items:center;min-height:100dvh}
.dl-hero h1{font-size:clamp(56px,8.5vw,100px);line-height:.95;margin:0 0 20px;font-weight:900;letter-spacing:-.035em}
.dl-hero h1 span{color:${GOLD}}
.dl-lead{font-size:clamp(19px,2.3vw,25px);line-height:1.35;color:#c4c4c4;margin:0 0 30px;max-width:26ch}
.dl-note{font-size:13px;color:#8a8a8a;margin:14px 0 0}
.dl-sec{max-width:1080px;margin:0 auto;padding:64px 24px;scroll-margin-top:90px}
.dl-sec h2{font-size:clamp(30px,4.4vw,48px);line-height:1.05;margin:0 0 14px;font-weight:800;letter-spacing:-.025em}
.dl-kick{color:${GOLD};font-weight:700;letter-spacing:.2em;font-size:12px;text-transform:uppercase;margin:0 0 12px}
.dl-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:0;border:1px solid #1e1e1e;border-radius:28px;overflow:hidden;background:#111}
.dl-step{padding:26px 24px;border-right:1px solid #1e1e1e}
.dl-step:last-child{border-right:0}
.dl-step b{display:block;color:${GOLD};font-size:13px;letter-spacing:.2em;margin-bottom:10px}
.dl-step h3{margin:0 0 6px;font-size:22px;font-weight:800}
.dl-step p{margin:0;color:#a8a8a8;font-size:15px;line-height:1.45}

/* real iPhone: screen captures already include the island and status bar */
.dl-device{container-type:inline-size;width:min(100%,300px);margin:0 auto}
.dl-body{position:relative;width:100%;aspect-ratio:424/896;border-radius:15.4cqw;padding:2.6cqw;box-sizing:border-box;background:linear-gradient(145deg,#4a4a4d 0%,#1c1c1e 35%,#2a2a2d 70%,#505053 100%);box-shadow:0 0 0 .3cqw #0b0b0c,inset 0 0 0 .35cqw rgba(255,255,255,.18),0 40px 90px rgba(0,0,0,.65),0 0 90px rgba(201,169,106,.08)}
.dl-screen{position:relative;width:100%;height:100%;border-radius:12.9cqw;overflow:hidden;background:#0a0a0a;box-shadow:0 0 0 .6cqw #000}
.dl-shot{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.dl-screen::after{content:"";position:absolute;left:0;right:0;bottom:0;height:16%;background:linear-gradient(transparent,#0a0a0a 60%);pointer-events:none}
.dl-home{z-index:2;position:absolute;bottom:1.9cqw;left:50%;transform:translateX(-50%);width:32.8cqw;height:1.3cqw;border-radius:99px;background:rgba(255,255,255,.9)}
.dl-body i{position:absolute;background:linear-gradient(90deg,#2a2a2d,#4b4b4f);border-radius:.6cqw}
.dl-btn-a{left:-.55cqw;top:17.5%;width:.9cqw;height:3.6%}
.dl-btn-v1{left:-.55cqw;top:24%;width:.9cqw;height:6.4%}
.dl-btn-v2{left:-.55cqw;top:32%;width:.9cqw;height:6.4%}
.dl-btn-p{right:-.55cqw;top:27%;width:.9cqw;height:10%}

/* puzzle grid */
.dl-bento{display:grid;grid-template-columns:repeat(6,1fr);gap:20px}
.dl-bento>div>.dl-tile{height:100%;box-sizing:border-box}
.s3{grid-column:span 3}.s6{grid-column:span 6}.s4{grid-column:span 4}.s2{grid-column:span 2}
.dl-tile{position:relative;overflow:hidden;border-radius:34px;background:linear-gradient(180deg,#1d1d1f,#171718);border:1px solid #262628;padding:38px 32px;text-align:center;display:flex;flex-direction:column;align-items:center}
.dl-tile h3{line-height:1.12;margin:0 0 10px;font-size:clamp(24px,2.8vw,32px);font-weight:800;letter-spacing:-.02em}
.dl-tile p{margin:0;color:#b8b8b8;font-size:17px;line-height:1.45;max-width:36ch}
.dl-clip{position:relative;width:100%;overflow:hidden;display:flex;justify-content:center}
.dl-clip.up{height:370px;margin-bottom:28px}
.dl-clip.up .dl-device{position:absolute;bottom:-6px;width:min(80%,300px)}
.dl-row{display:grid;grid-template-columns:1fr 1fr;gap:44px;align-items:center;width:100%;text-align:left}
.dl-row .tx p{max-width:34ch}
.dl-row .tx h3{text-align:left}
.dl-row.flip .dl-device{order:2}
.dl-row .dl-device{width:min(100%,280px)}
.dl-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.dl-chips span{border:1px solid #2c2c2e;background:#222224;border-radius:999px;padding:7px 14px;font-size:13.5px;color:#dcdcdc;font-weight:600}
.dl-faq details{border-bottom:1px solid #1e1e1e;padding:18px 0}
.dl-faq summary{cursor:pointer;font-weight:700;font-size:18px;list-style:none}
.dl-faq summary::-webkit-details-marker{display:none}
.dl-faq summary::after{content:"+";float:right;color:${GOLD}}
.dl-faq details[open] summary::after{content:"–"}
.dl-faq p{color:#a8a8a8;line-height:1.55;margin:10px 0 0;max-width:62ch}
.dl-cta{text-align:center;padding:80px 24px}
.dl-foot{text-align:center;color:#8a8a8a;font-size:13px;padding:28px 24px max(env(safe-area-inset-bottom),32px);border-top:1px solid #1e1e1e}
.dl-foot nav{display:flex;gap:22px;justify-content:center;flex-wrap:wrap}
.dl-foot a{color:#a8a8a8}
@media(max-width:820px){
 .dl-links{display:none}
 .dl-word{display:none}
 .dl-nav .dl-btn{white-space:nowrap;padding:0 18px}
 .dl-hero{grid-template-columns:1fr;text-align:center;padding-top:110px;min-height:0}
 .dl-lead{margin-left:auto;margin-right:auto}
 .dl-steps{grid-template-columns:1fr 1fr}
 .dl-step:nth-child(2){border-right:0}.dl-step:nth-child(-n+2){border-bottom:1px solid #1e1e1e}
 .s3,.s4,.s2,.s6{grid-column:span 6}
 .dl-row{grid-template-columns:1fr;text-align:center;gap:28px}
 .dl-row .tx h3{text-align:center}.dl-row .tx p{margin:0 auto}
 .dl-row.flip .dl-device{order:0}
 .dl-chips{justify-content:center}
 .dl-tile{padding:30px 20px}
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

function Phone({ shot, eager, video }: { shot: Shot; eager?: boolean; video?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="dl-device">
      <div className="dl-body">
        <i className="dl-btn-a" /><i className="dl-btn-v1" /><i className="dl-btn-v2" /><i className="dl-btn-p" />
        <div className="dl-screen">
          {video && !reduce ? (
            <video className="dl-shot" src={video} poster={shot.src} autoPlay muted loop playsInline preload="auto" aria-label={shot.alt} />
          ) : (
            <img className="dl-shot" src={shot.src} alt={shot.alt} width={804} height={1748} loading={eager ? "eager" : "lazy"} decoding="async" />
          )}
          <span className="dl-home" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default function Download() {
  return (
    <div className="dl">
      <style>{CSS}</style>

      <header className="dl-nav">
        <a href="#top" className="dl-brand" aria-label="Dumpstr"><img src="/icon-192.png" alt="" /><span className="dl-word">DUMPSTR</span></a>
        <nav className="dl-links" aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
          <a href="mailto:support@chamillioncollective.com">Contact</a>
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Link href="/app" style={{ fontSize: 14, fontWeight: 600, textDecoration: "none", whiteSpace: "nowrap", padding: "12px 0" }}>Sign in</Link>
          <a className="dl-btn" href={DOWNLOAD_URL} rel="noopener">{DOWNLOAD_LABEL}</a>
        </div>
      </header>

      <main id="top">
        <section className="dl-hero">
          <Reveal>
            <h1>DUMP<span>STR</span></h1>
            <p className="dl-lead">Stop overthinking your photo dump. Pick your best shots, find the perfect order, post with confidence.</p>
            <a className="dl-btn gold" href={DOWNLOAD_URL} rel="noopener">{DOWNLOAD_LABEL}</a>
            <p className="dl-note">{STORE_URL ? "Free for iPhone." : "Free on iPhone. Takes about 30 seconds to join."}</p>
          </Reveal>
          <Reveal delay={0.1}><Phone shot={{ src: "/shots/demo-poster.jpg", alt: "Short video of the Dumpstr app: scrolling the dump and pool, then opening the dump menu" }} video="/shots/demo.mp4" eager /></Reveal>
        </section>

        <section className="dl-sec" id="how" style={{ paddingTop: 24 }}>
          <Reveal>
            <p className="dl-kick">How it works</p>
            <h2>From camera roll to carousel, in minutes</h2>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="dl-steps" style={{ marginTop: 24 }}>
              {STEPS.map(([n, t, d]) => (
                <div className="dl-step" key={n}><b>{n}</b><h3>{t}</h3><p>{d}</p></div>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="dl-sec" id="features" style={{ paddingTop: 24 }}>
          <div className="dl-bento">
            <Reveal className="s3"><div className="dl-tile">
              <div className="dl-clip up"><Phone shot={SHOTS.pool} /></div>
              <h3>Every photo, one place</h3>
              <p>Your whole camera roll, sorted. Star your favorites and we flag the near-duplicates so you pick the best one.</p>
            </div></Reveal>
            <Reveal className="s3" delay={0.06}><div className="dl-tile">
              <div className="dl-clip up"><Phone shot={SHOTS.select} /></div>
              <h3>Tap. Tap. Done.</h3>
              <p>Tap photos and they number themselves 1, 2, 3. That is the exact order your followers will see.</p>
            </div></Reveal>

            <Reveal className="s6"><div className="dl-tile">
              <div className="dl-row">
                <Phone shot={SHOTS.dump} />
                <div className="tx">
                  <h3>See it the way they will</h3>
                  <p>Swipe through up to 20 photos before you post. Build several dumps at once and come back to any of them.</p>
                </div>
              </div>
            </div></Reveal>

            <Reveal className="s4"><div className="dl-tile">
              <div className="dl-row flip">
                <Phone shot={SHOTS.menu} />
                <div className="tx">
                  <h3>Your assistant for the finishing touches</h3>
                  <p>Ask Valet to reorder, swap a photo or change the mood. Get caption ideas in your voice, then send it to Instagram.</p>
                  <div className="dl-chips"><span>Valet</span><span>Captions</span><span>Send to Instagram</span><span>Export</span></div>
                </div>
              </div>
            </div></Reveal>
            <Reveal className="s2" delay={0.06}><div className="dl-tile">
              <div className="dl-clip up"><Phone shot={SHOTS.threeD} /></div>
              <h3>Spin it before you post</h3>
              <p>See your whole dump in 3D first.</p>
            </div></Reveal>

            <Reveal className="s3"><div className="dl-tile">
              <div className="dl-clip up"><Phone shot={SHOTS.auto} /></div>
              <h3>Too many photos? Let AI start.</h3>
              <p>Pick a number, tap Auto-generate, and AI builds a dump from your pool. You stay in control and can change anything.</p>
            </div></Reveal>
            <Reveal className="s3" delay={0.06}><div className="dl-tile" style={{ justifyContent: "center", minHeight: 460 }}>
              <h3 style={{ fontSize: "clamp(34px,4.4vw,54px)", color: GOLD }}>Yours. Only yours.</h3>
              <p style={{ marginTop: 6 }}>Your videos never leave your phone. AI only looks at a photo when you ask, and the app always checks with you first.</p>
              <div className="dl-chips" style={{ justifyContent: "center" }}><span>Videos stay local</span><span>Ask before AI</span><span>Delete anytime</span></div>
            </div></Reveal>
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
            <h2 style={{ fontSize: "clamp(30px,5vw,52px)", margin: "0 0 22px", fontWeight: 800, letterSpacing: "-.02em" }}>Your next dump deserves a plan.</h2>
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
