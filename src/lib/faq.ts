import { PLANS, PREMIUM_PRICES, formatStorageLimit } from "@/lib/plans";

const free = PLANS.FREE.limits;
const premium = PLANS.PREMIUM.limits;

/**
 * The landing page's FAQ. Plain text, because it's also given to search
 * engines as structured data (FAQPage).
 */
export const FAQ: { question: string; answer: string }[] = [
  {
    question: "What is Trackr?",
    answer:
      "Trackr is a job application tracker. Instead of a spreadsheet, every job or internship you apply for is a card on a Kanban board that you move from Applied to Interviewed to Offer. Your CVs and cover letters live next to your applications, so you always know which version you sent where.",
  },
  {
    question: "Is Trackr free?",
    answer: `Yes. The free plan includes ${free.maxBoards} boards, ${free.maxFolders} document folders, ${free.maxFiles} files and ${formatStorageLimit(free.maxStorage)} of storage, with no credit card and no time limit. Premium costs ${PREMIUM_PRICES.MONTH} kr a month or ${PREMIUM_PRICES.YEAR} kr a year and can be cancelled any time.`,
  },
  {
    question: "What do I get with Premium?",
    answer: `Room for a bigger search (${premium.maxBoards} boards, ${premium.maxFiles} files and ${formatStorageLimit(premium.maxStorage)} of storage), email reminders when it's time to follow up or a deadline is close, a monthly application report you can download as PDF or CSV, and Insights that show your reply and interview rates and which job sites lead to interviews.`,
  },
  {
    question: "Can I use Trackr for internships and graduate programs?",
    answer:
      "Yes, that's what it was made for. Make a board for each search, such as summer internships, graduate programs or part-time jobs, and rename or add columns to match each process.",
  },
  {
    question: "Can Trackr help with my Arbetsförmedlingen activity report?",
    answer:
      "Yes. With Premium, the Report page lists the jobs you applied for in a month, with company, role, date and where you found it, ready to copy into your aktivitetsrapport or download as PDF or CSV.",
  },
  {
    question: "Is my data safe?",
    answer:
      "Trackr runs on servers in the EU, all traffic is encrypted, passwords are stored as secure hashes, and your files can only be opened by you. We never sell your data or show ads. You can delete your account and everything in it at any time.",
  },
  {
    question: "Does Trackr work on my phone?",
    answer:
      "Yes. Trackr works in any modern browser on your phone, tablet or computer, and you can sign in with your email or your Google account.",
  },
];
