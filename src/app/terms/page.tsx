import type { Metadata } from "next";
import { LegalLink, LegalList, LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { notFound } from "next/navigation";
import { LEGAL_PAGES_READY, OPERATOR } from "@/lib/legal";
import { PLANS, PREMIUM_PRICES, SUPPORT_EMAIL, formatStorageLimit } from "@/lib/plans";

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Terms of service",
  description: "The agreement between you and Trackr: your account, Premium, payments, refunds and cancelling.",
};

const mail = <LegalLink href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</LegalLink>;
const free = PLANS.FREE.limits;
const premium = PLANS.PREMIUM.limits;

export default function TermsPage() {
  if (!LEGAL_PAGES_READY) notFound();
  return (
    <LegalPage
      title="Terms of service"
      intro={
        <p>
          These terms are the agreement between you and Trackr when you use the website jobtrackstar.com. By creating an
          account you accept them. We&apos;ve tried to keep them short and in plain language.
        </p>
      }
    >
      <LegalSection id="who" title="1. Who we are">
        <p>
          Trackr is run by {OPERATOR.name}, {OPERATOR.location}. You can reach us at {mail}, or with the contact form at
          the bottom of the home page.
        </p>
      </LegalSection>

      <LegalSection id="account" title="2. Your account">
        <LegalList>
          <li>You need to be at least 16 years old to use Trackr.</li>
          <li>
            Give a real email address that you can read, and keep your password to yourself. You&apos;re responsible
            for what happens in your account.
          </li>
          <li>One account is for one person.</li>
          <li>
            You can delete your account at any time from your Plan page. That removes your boards, jobs and files for
            good.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="content" title="3. Your content">
        <p>
          What you add to Trackr (jobs, notes, CVs, letters and other files) stays yours. You only give us the right to
          store it and show it to you, so Trackr can work. You&apos;re responsible for having the right to upload it,
          and for only adding other people&apos;s details (like a recruiter&apos;s name) in a way that respects their
          privacy.
        </p>
        <p>Don&apos;t use Trackr to:</p>
        <LegalList>
          <li>upload anything illegal, harmful, or that infringes someone else&apos;s rights;</li>
          <li>upload malware, or try to break, overload or get around Trackr&apos;s security or limits;</li>
          <li>use Trackr in a way that harms other users or Trackr.</li>
        </LegalList>
        <p>
          If an account breaks these rules, we may suspend or close it. Unless the case is serious, we&apos;ll contact
          you first.
        </p>
        <p>
          Please keep your own copies of important files. We take good care of your data, but Trackr isn&apos;t a
          backup service.
        </p>
      </LegalSection>

      <LegalSection id="plans" title="4. Free and Premium">
        <p>
          <strong>Free</strong> includes {free.maxBoards} boards, {free.maxFolders} folders, {free.maxFiles} files and{" "}
          {formatStorageLimit(free.maxStorage)} of storage. <strong>Premium</strong> includes {premium.maxBoards}{" "}
          boards, {premium.maxFolders} folders, {premium.maxFiles} files, {formatStorageLimit(premium.maxStorage)} of
          storage, follow-up and deadline reminder emails, the monthly application report (PDF and CSV), and Insights.
        </p>
        <p>
          Premium costs {PREMIUM_PRICES.MONTH} kr a month or {PREMIUM_PRICES.YEAR} kr a year. Prices include VAT. We may
          change what the plans include or cost; a price change applies from your next billing period, and we tell you
          by email at least 30 days before.
        </p>
      </LegalSection>

      <LegalSection id="payments" title="5. Payments and renewal">
        <LegalList>
          <li>Payments are handled by Stripe. You pay at the start of each month or year.</li>
          <li>
            Premium renews automatically until you cancel. You can cancel any time with &ldquo;Manage
            subscription&rdquo; on your Plan page; you keep Premium until the end of the period you&apos;ve paid for,
            and aren&apos;t charged again.
          </li>
          <li>
            If a payment fails, Stripe tries again for a while. If it can&apos;t be paid, Premium ends.
          </li>
          <li>
            When Premium ends, nothing is deleted. Anything beyond the free plan&apos;s limits is locked until you
            choose what to keep, or get Premium again.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="refunds" title="6. Right of withdrawal and refunds">
        <p>
          You have a 14-day right of withdrawal (ångerrätt) under Swedish consumer law. If you change your mind within
          14 days of buying Premium for the first time, email {mail} and we refund the full amount, no questions asked.
          Premium then ends.
        </p>
        <p>
          After those 14 days, and for renewals, payments aren&apos;t refunded: cancel any time and you keep Premium
          until the end of the period you&apos;ve paid for. If something went wrong, for example you were charged twice
          or Trackr didn&apos;t work for a long time, write to us and we&apos;ll put it right.
        </p>
        <p>
          If you delete your account while you have Premium, the subscription is cancelled right away. Unless
          you&apos;re within the 14 days above, the rest of the period isn&apos;t refunded.
        </p>
      </LegalSection>

      <LegalSection id="service" title="7. The service">
        <p>
          We work to keep Trackr running and your data safe, but we can&apos;t promise it will always be available or
          free of errors. We may change, add or remove features. If we ever shut Trackr down, we&apos;ll tell you at
          least 30 days before, so you can download your data, and refund any Premium time you&apos;ve paid for but
          can&apos;t use.
        </p>
      </LegalSection>

      <LegalSection id="liability" title="8. Liability">
        <p>
          Trackr is a tool to organise your job search; it doesn&apos;t guarantee you a job, and you decide what to do
          with reminders and deadlines. As far as the law allows, we aren&apos;t liable for indirect losses, such as a
          missed application or lost income, and our total liability is limited to what you&apos;ve paid for Trackr in
          the last 12 months. Nothing in these terms limits your rights as a consumer under Swedish law.
        </p>
      </LegalSection>

      <LegalSection id="privacy" title="9. Privacy">
        <p>
          How we handle your personal data is described in the <LegalLink href="/privacy">Privacy policy</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="10. Changes to these terms">
        <p>
          If we change these terms, we update the date at the top. For important changes we email you at least 30 days
          before they apply. If you don&apos;t agree, you can cancel Premium or delete your account before then.
        </p>
      </LegalSection>

      <LegalSection id="law" title="11. Law and disputes">
        <p>
          Swedish law applies to these terms. If we disagree about something, please write to us first and we&apos;ll
          try to sort it out. As a consumer you can also turn to the National Board for Consumer Disputes (
          <LegalLink href="https://www.arn.se">Allmänna reklamationsnämnden, ARN</LegalLink>), whose recommendations we
          follow, or to a Swedish court.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
