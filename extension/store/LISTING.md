# Chrome Web Store listing – Trackr

Paste these into the developer console (https://chrome.google.com/webstore/devconsole).

## Store listing tab

**Name** (from the manifest): Trackr – Job application tracker

**Summary** (from the manifest, max 132 characters):
Add the jobs you apply for to your Trackr board in one click: LinkedIn, Indeed, Platsbanken and company career sites.

**Category:** Productivity → Tools (or "Workflow & Planning")

**Language:** English

**Description:**

Stop copying job details into a spreadsheet. Trackr adds the jobs you apply for to your board, the moment you apply.

HOW IT WORKS
• Apply for a job as usual. When the page says your application was sent, a small box asks "Add to Trackr?" with the company, role, place and link already filled in.
• Check the details, click Add, and the job is in the Applied column of your Trackr board.
• Applying by email or reaching out to a recruiter directly? Click the Trackr button in the toolbar and fill in the quick form: company, role, contact person and notes.

WHERE IT WORKS
• LinkedIn (Easy Apply, and "Apply" on the company's site)
• Indeed
• Platsbanken (Arbetsförmedlingen): applying on the employer's site or by email
• Application systems many companies use: Teamtailor, Varbi, ReachMee, Jobylon, Workday, Greenhouse, Lever, SmartRecruiters, Personio, Recruitee and Workable
• Optional: any company website you reach from a job ad

NO DUPLICATES
The extension asks once per job, and a job that's already on your board isn't added twice.

PRIVATE BY DESIGN
• Nothing is sent anywhere until you click Add.
• It doesn't read your email, your passwords or what you type into application forms, and it doesn't keep a history of the sites you visit.
• It only works with your own Trackr account. Disconnect it any time, in the extension or on the Trackr website.

You need a Trackr account (free) to use the extension: https://jobtrackstar.com

**Official URL / Homepage:** https://jobtrackstar.com
**Support URL:** https://jobtrackstar.com (or mailto:support@jobtrackstar.com)

**Images** (in extension/store/):
- Store icon 128×128: icons/128.png (in the zip)
- Screenshots 1280×800: screenshot-1-prompt.png, screenshot-2-board.png, screenshot-3-popup.png, screenshot-4-connect.png
- Small promo tile 440×280: promo-small.png

## Privacy practices tab

**Single purpose:**
Trackr adds the job applications a user sends to their own Trackr board (a job application tracker), from job sites and company application pages.

**Permission justifications:**

- **storage**: Keeps the connection to the user's Trackr account, the board they chose, and for a few hours the job a tab is about, so it can be added when the application is sent.
- **notifications**: When a user closes a company application tab opened from a job ad without the extension seeing a confirmation, one notification asks "Did you apply?" so the job can still be added.
- **activeTab**: When the user clicks the toolbar button, the quick-add form is filled in from the job page in the current tab.
- **scripting**: Used with activeTab to read the job's title, company and place from the current page when the user opens the toolbar form, and to turn on the optional "Detect applications on all company websites" setting.
- **Host permission – jobtrackstar.com**: The extension's own service. Jobs the user adds are sent to their Trackr account, and the account is connected on the Trackr website.
- **Host permission – jobsearch.api.jobtechdev.se**: Arbetsförmedlingen's open job ad service. On Platsbanken, the ad's details (title, employer, place, deadline) are fetched by the ad's number.
- **Content scripts on linkedin.com, indeed.com, arbetsformedlingen.se and application systems (Teamtailor, Varbi, ReachMee, Jobylon, Workday, Greenhouse, Lever, SmartRecruiters, Personio, Recruitee, Workable)**: Reads the job ad the user is looking at (title, company, place, link) and looks for the "application sent" message, to offer adding the job.
- **Optional host permission – https://*/***: Only requested if the user turns on "Detect applications on all company websites". The script does nothing on a site unless the tab was opened from a job ad.

**Remote code:** No, I am not using remote code. (All code is in the package.)

**Data usage – what the extension collects:**
- ☑ **Personally identifiable information**: the email address of the connected Trackr account (shown in the extension), and a contact person's name/email if the user types them into the quick-add form.
- ☑ **Authentication information**: the token that connects the extension to the user's Trackr account.
- ☑ **Website content**: job details read from job ads (title, company, place, deadline, link), sent only when the user clicks Add.
- ☐ Health, Financial and payment, Personal communications, Location, Web history, User activity: not collected.

**Certifications (tick all three):**
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://jobtrackstar.com/privacy
(The page must be live first: fill in the operator details in src/lib/legal.ts and deploy.)

## Distribution tab

- Visibility: Public
- Regions: All regions (or only Sweden/EU to start)
- Pricing: Free
