import type { Metadata } from "next";
import Link from "next/link";
import { LegalLink, LegalList, LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { notFound } from "next/navigation";
import { LEGAL_PAGES_READY, OPERATOR } from "@/lib/legal";
import { SUPPORT_EMAIL } from "@/lib/plans";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy policy",
  description: "What Trackr stores about you, why, who helps us run it, and your rights.",
};

const mail = <LegalLink href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</LegalLink>;

export default function PrivacyPage() {
  if (!LEGAL_PAGES_READY) notFound();
  return (
    <LegalPage
      title="Privacy policy"
      intro={
        <p>
          Trackr helps you keep track of your job applications. To do that it stores what you put into it. This page
          explains what that is, why we keep it, who helps us run Trackr, and what you can do about your data. The short
          version: we only collect what Trackr needs to work, we never sell your data, and there are no ads or tracking.
        </p>
      }
    >
      <LegalSection id="who" title="1. Who is responsible">
        <p>
          Trackr is run by {OPERATOR.name}, {OPERATOR.location}, who is the data controller for the personal data
          described here. For anything about your data, write to {mail}.
        </p>
      </LegalSection>

      <LegalSection id="what" title="2. What we store">
        <LegalList>
          <li>
            <strong>Your account:</strong> your name, your email address and your password. The password is stored only
            as a secure hash, so nobody (us included) can read it. If you sign in with Google, we store your Google
            account&apos;s ID and email instead of a password.
          </li>
          <li>
            <strong>What you add to Trackr:</strong> your boards, columns and jobs (company, role, dates, location,
            notes, where you found the job), and any contact person you add to a job (name and role).
          </li>
          <li>
            <strong>Your files:</strong> the CVs, personal letters and other documents you upload, with their names and
            sizes.
          </li>
          <li>
            <strong>Your plan and payments:</strong> whether you have Premium, until when, and a reference to your
            customer and subscription at Stripe. Your card details go straight to Stripe; Trackr never sees or stores
            them.
          </li>
          <li>
            <strong>Settings:</strong> whether you want reminder emails, and whether you&apos;ve confirmed your email.
          </li>
          <li>
            <strong>Messages to us:</strong> when you use the contact form or email us, we receive your email address
            and what you wrote.
          </li>
          <li>
            <strong>Technical data:</strong> your IP address is used briefly to stop abuse (for example, too many login
            attempts) and to check you&apos;re human on the sign-up and contact forms. Our servers also keep short-lived
            logs of requests, which can include IP addresses.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="why" title="3. Why we use it">
        <LegalList>
          <li>
            <strong>To provide Trackr</strong> to you (the legal basis is our agreement with you, see the{" "}
            <LegalLink href="/terms">Terms</LegalLink>): your account, boards, files, reports and insights.
          </li>
          <li>
            <strong>To send emails you need:</strong> confirming your email, resetting your password, receipts and, if
            you have them on, follow-up and deadline reminders. You can turn reminders off on your Plan page or with the
            link in every reminder.
          </li>
          <li>
            <strong>To take payments</strong> for Premium, and to keep the payment records that Swedish bookkeeping law
            requires (legal obligation).
          </li>
          <li>
            <strong>To keep Trackr safe:</strong> stopping spam, abuse and attacks (our legitimate interest in a secure
            service).
          </li>
          <li>
            <strong>To answer you</strong> when you contact us.
          </li>
        </LegalList>
        <p>
          We don&apos;t sell your data, show ads, or use your data to train AI. We don&apos;t use analytics or tracking
          tools.
        </p>
      </LegalSection>

      <LegalSection id="processors" title="4. Who helps us run Trackr">
        <p>
          These companies process data for us, only to provide their service to Trackr and under data processing
          agreements:
        </p>
        <LegalList>
          <li>
            <strong>Google Cloud</strong> hosts the Trackr website and server (in Finland, EU). If you choose
            &ldquo;Continue with Google&rdquo;, Google also handles that sign-in.
          </li>
          <li>
            <strong>Neon</strong> hosts the database (in Frankfurt, Germany, EU).
          </li>
          <li>
            <strong>Cloudflare</strong> stores your uploaded files, runs the &ldquo;are you human&rdquo; check
            (Turnstile), and handles our domain and incoming email.
          </li>
          <li>
            <strong>Resend</strong> sends Trackr&apos;s emails.
          </li>
          <li>
            <strong>Stripe</strong> handles payments for Premium.
          </li>
          <li>
            <strong>Google (Gmail)</strong> hosts the inbox where support messages arrive.
          </li>
        </LegalList>
        <p>
          Some of these companies are based in the United States or may process data there. Such transfers are covered
          by the EU&ndash;US Data Privacy Framework or the EU&apos;s standard contractual clauses.
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="5. Cookies">
        <p>Trackr only uses what it needs to work, so there&apos;s no cookie banner:</p>
        <LegalList>
          <li>A login cookie that keeps you signed in. It&apos;s removed when you log out.</li>
          <li>A short-lived cookie during &ldquo;Continue with Google&rdquo;, removed once you&apos;re signed in.</li>
          <li>Your choice of light or dark mode, saved in your browser (not sent to us).</li>
          <li>
            Cloudflare Turnstile, on the sign-up and contact forms, may set its own cookie to tell people and bots
            apart.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="extension" title="6. The browser extension">
        <p>
          The Trackr extension for Chrome, Edge and Brave is optional. When you use it:
        </p>
        <LegalList>
          <li>
            It reads the job page you&apos;re on (on LinkedIn, Indeed, Platsbanken and job application systems such as
            Teamtailor or Workday) to fill in the company, role, place, deadline and link, and it looks for the
            &ldquo;application sent&rdquo; message on those pages. If you turn on &ldquo;Detect applications on all
            company websites&rdquo;, it can do the same on a company&apos;s own site, but only in a tab you opened from
            a job ad.
          </li>
          <li>
            Nothing is sent to us until you click <em>Add</em>. Then the job&apos;s details go to your Trackr account,
            like a job you add on the website. For Platsbanken ads, the extension fetches the ad&apos;s details from
            Arbetsf&ouml;rmedlingen&apos;s open JobSearch service, using only the ad&apos;s number.
          </li>
          <li>
            It doesn&apos;t read your email, your passwords or what you type into application forms, and it
            doesn&apos;t keep a history of the sites you visit. The job a tab is about is remembered in your browser for
            a few hours, so it can be added when you finish applying.
          </li>
          <li>
            Connecting the extension stores a key in your browser that lets it add jobs to your account (and nothing
            else). You can disconnect it in the extension, or in every browser at once on the Extension page in
            Trackr. Changing your password or deleting your account disconnects it too.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="how-long" title="7. How long we keep it">
        <LegalList>
          <li>
            <strong>Your account and everything in it:</strong> until you delete your account. Deleting it removes your
            boards, jobs, files and account right away; database backups roll over within 7 days.
          </li>
          <li>
            <strong>Payment records:</strong> 7 years at Stripe, as Swedish bookkeeping law requires, even after you
            delete your account.
          </li>
          <li>
            <strong>Server logs:</strong> about 30 days.
          </li>
          <li>
            <strong>Messages to support:</strong> as long as needed to help you, and at most 2 years.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="rights" title="8. Your rights">
        <p>Under the GDPR you can:</p>
        <LegalList>
          <li>
            <strong>See and take your data:</strong> everything you added is in Trackr, and the Report page lets you
            download your applications as a CSV or PDF. For a copy of everything we hold about you, email {mail}.
          </li>
          <li>
            <strong>Correct it:</strong> edit your boards, jobs and files any time, or ask us to fix anything else.
          </li>
          <li>
            <strong>Delete it:</strong> delete your account yourself under &ldquo;Delete account&rdquo; on your{" "}
            <Link href="/dashboard/plan" className="font-medium text-accent underline-offset-2 hover:underline">
              Plan page
            </Link>
            , or ask us to.
          </li>
          <li>
            <strong>Object to or limit</strong> how we use your data, where the law allows it.
          </li>
        </LegalList>
        <p>
          We answer requests within a month. If you think we handle your data wrongly, please tell us first at {mail}.
          You can also complain to the Swedish Authority for Privacy Protection (
          <LegalLink href="https://www.imy.se">Integritetsskyddsmyndigheten, IMY</LegalLink>).
        </p>
      </LegalSection>

      <LegalSection id="security" title="9. Security">
        <p>
          All traffic to Trackr is encrypted (HTTPS). Passwords are hashed, links in emails work only once (password reset links also expire after 30 minutes),
          your files can only be opened by you through short-lived links, and changing your password logs you out on
          your other devices.
        </p>
      </LegalSection>

      <LegalSection id="children" title="10. Children">
        <p>Trackr is meant for people aged 16 and over, and isn&apos;t aimed at children.</p>
      </LegalSection>

      <LegalSection id="changes" title="11. Changes">
        <p>
          If we change this policy, we update the date at the top. If a change matters for how your data is used, we
          email you before it takes effect.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
