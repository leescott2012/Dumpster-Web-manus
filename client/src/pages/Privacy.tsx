/**
 * Privacy Policy.
 *
 * Written to match what the app actually does. Don't make this generic —
 * Google OAuth verification reviewers will compare the language to the data
 * flows in the OAuth scopes and Stripe integration. Misalignment = rejection.
 *
 * Source of truth for data flows:
 *   - Photos: device-local (browser localStorage, never uploaded). See Home.tsx.
 *   - Account / AI memory: Supabase (Postgres + RLS). See aiProfileSync.ts.
 *   - AI calls: Anthropic Claude (image bytes + text). See server/aiSuggest.ts.
 *   - Payments: Stripe Checkout (we never touch card numbers). See stripe-checkout.ts.
 *   - Errors: Sentry (no PII; sendDefaultPii: false). See instrument.ts.
 *   - Rate limits: Upstash Redis (IP + user_id, transient). See rateLimit.ts.
 */
import LegalLayout, { H2, P, Strong, UL, LI, A } from "@/components/LegalLayout";

export default function Privacy() {
  return (
    <LegalLayout title="Privacy Policy" lastUpdated="December 1, 2026">
      <P>
        Dumpstr is a tool for sequencing Instagram photo carousels. We want it
        to be useful without becoming another data-vacuum. This page describes
        exactly what we collect, why, where it lives, and how to delete it.
      </P>
      <P>
        Dumpstr is operated by <Strong>Chamillion Collective</Strong> ("Dumpstr,"
        "we," "us").
      </P>

      <H2>The TL;DR</H2>
      <UL>
        <LI><Strong>Signed in, your photos back up to the cloud.</Strong> So your pool and
          dumps follow you across devices, signed-in accounts store photos (and their
          details, including the location they were taken if the photo has it) in our
          cloud storage. Videos never leave your device.</LI>
        <LI><Strong>Your AI preferences sync to your account.</Strong> Taste profile, rules,
          and saved captions are stored in our database (Supabase) so they survive
          across devices.</LI>
        <LI><Strong>AI features send photos to an AI provider.</Strong> When you use Auto Gen,
          AI Caption, auto-labeling, or Valet (AI Chat), the relevant images and text go to
          Anthropic's Claude API, or a backup such as Google Gemini, OpenAI or OpenRouter, or the
          provider whose key you add yourself. We ask your permission before photos are first sent.</LI>
        <LI><Strong>Payments go to Apple or Stripe.</Strong> We never see your card number.</LI>
        <LI><Strong>You can delete everything.</Strong> Tap <em>Delete account</em> in the menu
          (or in Settings in the iPhone app) and your account and data are erased right away.</LI>
      </UL>

      <H2>What we collect</H2>

      <H2>1. Account information</H2>
      <P>
        You can sign in with Google, Apple, or an emailed or texted one-time code. We
        receive your <Strong>email address</Strong> (or the private relay address Apple
        gives us) and, from Google, your <Strong>display name</Strong>. We use this to
        identify your account and to contact you about service issues. We do not receive
        your Google or Apple password, contacts, drive files, or any other data from them.
      </P>
      <P>
        To keep accounts secure, you can also add a
        <Strong> mobile phone number</Strong> (optional). We text a one-time code to that
        number, and the verified number is stored with your account. We use it
        only for sign-in, account security, and account recovery. We do not sell
        it or use it for marketing. Message and data rates may apply.
      </P>

      <H2>2. AI personalization</H2>
      <P>
        To make AI features useful, we store:
      </P>
      <UL>
        <LI>Your written <Strong>taste profile</Strong> (the aesthetic description you provide)</LI>
        <LI>Your <Strong>AI rules</Strong> (constraints you want the AI to follow)</LI>
        <LI>Your <Strong>caption library</Strong> with favorited and banned flags</LI>
      </UL>
      <P>
        This data is stored in our Supabase Postgres database with row-level
        security — only you (authenticated as your account) can read or write
        your row. It is sent with every AI request so Claude can match your
        voice. Total size for a typical user: under 50 KB.
      </P>

      <H2>3. Photos and videos</H2>
      <P>
        Photos you add are stored on your device. If you are <Strong>signed in</Strong>,
        your photos and dumps are also backed up to our cloud storage (Supabase) so
        they sync across your devices, together with photo details such as the time
        taken, camera and lens settings, and the <Strong>GPS location</Strong> if the
        photo contains one. Each cloud photo is stored at a long, random, unlisted web
        address; it is not listed or searchable, but anyone who has that exact address
        can open the image. Photos are removed from the cloud when you delete them or
        delete your account. <Strong>Videos are never uploaded</Strong>.
      </P>
      <P>
        When you use an AI feature, the photos for that one request are sent to
        Anthropic Claude (or a backup provider such as Google Gemini, OpenAI or
        OpenRouter, or the provider whose key you add) for analysis. Under their API
        terms these providers do not use this data to train their models.
      </P>
      <P>
        If you use the Instagram aesthetic scan, the public Instagram profile you
        enter is fetched through <A href="https://apify.com/privacy-policy">Apify</A> and
        its images are analyzed by Claude to build your taste profile.
      </P>
      <P>
        If you use the "Save to Photos" feature on iOS, the file goes from your
        browser to your camera roll via the system share sheet. We never see it.
      </P>

      <H2>4. Payment information</H2>
      <P>
        Purchases made in the iPhone app are processed by Apple. Purchases on the website are
        processed by <A href="https://stripe.com/privacy">Stripe</A>. We receive only a customer
        or purchase ID and the high-level status of your purchase. Apple and Stripe hold your
        payment details.
      </P>

      <H2>5. Usage and rate limiting</H2>
      <P>
        We log the count of AI requests per user per time window in
        <A href="https://upstash.com/trust/privacy"> Upstash Redis </A>
        to enforce per-user rate limits and a global daily spending cap. These
        records contain your user ID and IP address; they auto-expire after the
        rate-limit window passes (typically 10 minutes to 36 hours).
      </P>
      <P>
        To make suggestions and captions fit you better, we also record simple
        signals about how you use the app (for example, how many photos are in the
        dumps you keep, which photo categories you swap out, and whether the
        captions you copy are short or use emojis) and keep them for 90 days.
        These contain categories and counts only, never your caption text or
        photos, and are used only to tune your own suggestions.
      </P>

      <H2>6. Error tracking</H2>
      <P>
        We use <A href="https://sentry.io/privacy">Sentry</A> to capture
        application errors so we can fix them. PII reporting is disabled
        (<code style={{ background: "#1a1a1a", padding: "1px 6px", borderRadius: 3, fontSize: 13 }}>sendDefaultPii: false</code>).
        Sentry receives stack traces, browser version, and the URL where the
        error happened. When an error happens, Sentry may also record a short replay of
        that screen with text and images hidden, so it should not contain your photos,
        captions or phone number.
      </P>
      <P>
        When you send us a bug report, we store what you write, any screenshot you attach,
        and basic details such as your account ID. Screenshots are kept in cloud storage
        and a bug report can include the phone number you were using when it happened.
      </P>

      <H2>How we use this information</H2>
      <UL>
        <LI>To provide the AI features (sending your photos and prefs to Claude
          on each request)</LI>
        <LI>To process payments and manage your subscription</LI>
        <LI>To prevent abuse via rate limiting and budget caps</LI>
        <LI>To diagnose bugs via error tracking</LI>
        <LI>To send you essential service emails (password resets, payment
          receipts, security notices) — we do not send marketing emails</LI>
      </UL>

      <H2>Third-party processors</H2>
      <P>The services we send data to, and what they get:</P>
      <UL>
        <LI><Strong>Anthropic</Strong> — photos and taste profile per AI request. Governed
          by the <A href="https://www.anthropic.com/legal/commercial-terms">Anthropic Commercial Terms</A>. Per those terms, Anthropic does not use API
          inputs/outputs to train their models.</LI>
        <LI><Strong>Twilio</Strong> — delivers the verification text and sees your phone number to do so.
          <A href="https://www.twilio.com/legal/privacy"> Twilio Privacy Policy</A>.</LI>
        <LI><Strong>OpenAI and OpenRouter</Strong> — backup or optional AI providers; receive the same
          photos and text as Anthropic when used or when you add your own key for them.</LI>
        <LI><Strong>Resend</Strong> — delivers sign-in code emails and sees your email address to do so.</LI>
        <LI><Strong>Apple</Strong> — Sign in with Apple and in-app purchases in the iPhone app.</LI>
        <LI><Strong>Google (Gemini)</Strong> — backup AI provider; receives the same photos and text as Anthropic
          only when Claude is unavailable. <A href="https://policies.google.com/privacy">Google Privacy Policy</A>.</LI>
        <LI><Strong>Apify</Strong> — fetches the public Instagram profile you ask us to scan.
          <A href="https://apify.com/privacy-policy"> Apify Privacy Policy</A>.</LI>
        <LI><Strong>Supabase</Strong> — account email, phone number, AI memory, subscription status, and
          (when signed in) your synced photos, photo details and dumps.
          <A href="https://supabase.com/privacy"> Supabase Privacy Policy</A>.</LI>
        <LI><Strong>Stripe</Strong> — payment details. <A href="https://stripe.com/privacy">Stripe Privacy Policy</A>.</LI>
        <LI><Strong>Vercel</Strong> — hosts the application; sees request metadata in
          server logs. <A href="https://vercel.com/legal/privacy-policy">Vercel Privacy Policy</A>.</LI>
        <LI><Strong>Upstash</Strong> — rate-limit counters tied to your user ID and IP.
          <A href="https://upstash.com/trust/privacy"> Upstash Privacy Policy</A>.</LI>
        <LI><Strong>Sentry</Strong> — error reports (text and images hidden). <A href="https://sentry.io/privacy">Sentry Privacy Policy</A>.</LI>
        <LI><Strong>Google</Strong> — OAuth sign-in. <A href="https://policies.google.com/privacy">Google Privacy Policy</A>.</LI>
      </UL>

      <H2>Data retention</H2>
      <UL>
        <LI>Account email and AI memory: kept until you delete your account.</LI>
        <LI>Photos: on your device until you remove them; cloud copies (signed-in
          accounts) until you delete the photo or your account.</LI>
        <LI>Rate-limit counters: 10 minutes to 36 hours, then auto-deleted.</LI>
        <LI>Payment records: kept as long as required by tax and accounting law
          (Stripe handles this directly).</LI>
        <LI>Error reports: 90 days, then auto-purged by Sentry.</LI>
      </UL>

      <H2>Your rights</H2>
      <P>
        You can:
      </P>
      <UL>
        <LI><Strong>Access</Strong> the data we have on you (email us and we'll export your row).</LI>
        <LI><Strong>Correct</Strong> your taste profile, rules, and captions inside the app at
          any time.</LI>
        <LI><Strong>Delete</Strong> your entire account, cloud photos and AI memory yourself
          with <em>Delete account</em> in the app menu (web) or Settings (iPhone). It takes
          effect immediately.</LI>
        <LI><Strong>Cancel</Strong> your subscription at any time from the Credits menu inside
          the app.</LI>
      </UL>
      <P>
        If you're in the EU, UK, or California, the regional privacy laws
        (GDPR, UK GDPR, CCPA) give you additional rights to portability and
        objection. To exercise any of these, email
        <A href="mailto:support@chamillioncollective.com"> support@chamillioncollective.com</A>.
      </P>

      <H2>Children</H2>
      <P>
        Dumpstr is not directed at children under 13. We do not knowingly
        collect data from anyone under 13. If you believe a child has signed
        up, email us and we will delete the account.
      </P>

      <H2>Changes</H2>
      <P>
        If we make a material change to this policy, we'll update the "last
        updated" date above and, if you have an account, send a one-time
        notice to your account email.
      </P>

      <H2>Contact</H2>
      <P>
        Questions, deletion requests, or anything else:
        <A href="mailto:support@chamillioncollective.com"> support@chamillioncollective.com</A>.
      </P>
    </LegalLayout>
  );
}
