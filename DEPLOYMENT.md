# Deploying Trackr

| Part | Where | Notes |
|---|---|---|
| Frontend (this repo) | **Google Cloud Run**, service `trackr-web` | Next.js `output: "standalone"`, built from this repo's `Dockerfile` |
| API (`jobTracker` repo) | **Google Cloud Run**, service `trackr-api` | GraalVM native image from its `Dockerfile` |
| Database | **Neon** (PostgreSQL) | Tables and new columns are created by Hibernate on start |
| CVs and personal letters | **Cloudflare R2** | The browser uploads and downloads directly with signed links |
| Reminder emails | **Resend**, sending from your own domain | Sent by the API once a day, started by **Cloud Scheduler** |

Order: Neon → R2 and Turnstile → API → frontend → Google OAuth → Resend →
Cloud Scheduler.

Put the database and both Cloud Run services in the same region (or close):
every page load makes API calls, and each of those makes database calls.

> The site used to run on Netlify. Netlify's free plan charges deploys in
> credits, which ran out after a handful of deploys a day, so the frontend moved
> to Cloud Run. `netlify.toml` is left over from that and is not used.

---

## 1. Neon (database)

1. This repo is linked to the Neon project (`.neon`, `neon.ts`); `neon deploy`
   pulls the branch's variables into `.env.local`.
2. The API needs only **`DATABASE_URL_UNPOOLED`** (the direct connection string,
   exactly as Neon gives it: `postgresql://…?sslmode=require&channel_binding=require`).
   The API turns it into its JDBC settings itself. Use the direct one, not the
   pooled `DATABASE_URL`: Hibernate updates the schema at startup, which needs a
   direct connection, and the API keeps its own small pool.
   (`DB_URL` / `DB_USER` / `DB_PASSWORD` in JDBC form still work and take precedence.)

Neon's free plan scales to zero after a few minutes idle; the first query after
that waits briefly while it wakes up.

## 2. Cloudflare R2 (files) and Turnstile

### R2

1. **R2 → Create bucket**, e.g. `trackr-documents`. Keep public access **off**:
   files are only reachable through signed links the API hands out.
2. **Bucket → Settings → CORS policy**: the browser uploads to the bucket
   directly, so allow your site:

   ```json
   [
     {
       "AllowedOrigins": ["https://YOUR-SITE", "http://localhost:3000"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

3. **Bucket → Settings → Object lifecycle rules → Add rule**: prefix `pending/`,
   delete objects **1 day** after upload. Uploads land in `pending/` until the
   API has checked them; this clears out ones that were abandoned half-way.
4. **R2 → Manage API tokens → Create API token**: permission *Object Read &
   Write*, applied to this bucket only. Note:
   - `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (shown once)
   - `R2_ENDPOINT` = `https://ACCOUNT_ID.r2.cloudflarestorage.com`
   - `R2_BUCKET` = the bucket name

For local development, make a second bucket (e.g. `trackr-documents-dev`) with
its own token, and put those values in the API's local environment.

### Turnstile (the "are you human" check on sign-up)

In the Cloudflare dashboard → **Turnstile → Add widget**:

- Widget name: `Trackr sign-up`
- Hostnames: your site's host (e.g. `trackr-web-….run.app`, and your own
  domain if any). Add `localhost` too if you want to try it locally.
- Widget mode: **Managed**

It shows a **site key** (public: the frontend's `NEXT_PUBLIC_TURNSTILE_SITE_KEY`,
passed when building the image) and a **secret key** (the API's
`TURNSTILE_SECRET_KEY`). Without them, sign-up works with no check, which is how
local development runs.

### The shared secret between frontend and API

Make one random value for `API_PROXY_SECRET`. Both Cloud Run services read it
from the same secret:

```bash
openssl rand -base64 32
```

With it set, the API only answers requests from the frontend, which passes on
each visitor's address so the rate limits apply per visitor.

## 3. Google Cloud setup (once)

Needs the `gcloud` CLI and Docker. On Windows, `gcloud` is
`%LOCALAPPDATA%\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd`; run it from
PowerShell.

```bash
PROJECT=your-gcp-project
REGION=europe-north1   # a "tier 1" region gets the full free allowance
REPO=$REGION-docker.pkg.dev/$PROJECT/trackr

gcloud config set project $PROJECT
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com cloudscheduler.googleapis.com
gcloud artifacts repositories create trackr --repository-format=docker --location=$REGION
gcloud auth configure-docker $REGION-docker.pkg.dev
```

### Secrets

Create them in **Secret Manager** (console: **Security → Secret Manager →
Create secret**, paste the value, keep the defaults) or from the command line.
On the command line use `printf`, not `echo`, so no newline ends up in the value:
a trailing newline would make `API_PROXY_SECRET` never match.

| Secret | Value | Used by |
|---|---|---|
| `trackr-database-url` | Neon's direct (unpooled) connection string | API |
| `trackr-jwt-key` | `openssl rand -base64 48` | API |
| `trackr-r2-secret` | R2 secret access key | API |
| `trackr-proxy-secret` | the shared `API_PROXY_SECRET` | API and frontend |
| `trackr-turnstile-secret` | Turnstile secret key | API |
| `trackr-resend-api-key` | Resend API key (step 7) | API |
| `trackr-cron-secret` | `openssl rand -hex 32` (step 8) | API and Cloud Scheduler |
| `trackr-google-client-secret` | Google OAuth client secret | frontend |
| `trackr-stripe-secret-key` | Stripe secret key (step 9) | API |
| `trackr-stripe-webhook-secret` | Stripe webhook signing secret (step 9) | API |

```bash
printf '%s' 'VALUE' | gcloud secrets create trackr-database-url --data-file=-
# …and so on for each secret.

PROJECT_NUMBER=$(gcloud projects describe $PROJECT --format='value(projectNumber)')
for s in trackr-database-url trackr-jwt-key trackr-r2-secret trackr-proxy-secret \
         trackr-turnstile-secret trackr-resend-api-key trackr-cron-secret trackr-google-client-secret; do
  gcloud secrets add-iam-policy-binding $s \
    --member="serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
    --role=roles/secretmanager.secretAccessor
done
```

Also set a **budget alert** (Billing → Budgets & alerts, e.g. at 1 USD), since
Cloud Run requires a billing account.

## 4. API on Cloud Run

Building the native image takes several minutes and ~8 GB of memory, so it's
built locally and pushed.

```bash
cd jobTracker
docker build -t $REPO/api:v1 .
docker push $REPO/api:v1

gcloud run deploy trackr-api \
  --image=$REPO/api:v1 --region=$REGION \
  --allow-unauthenticated \
  --min-instances=0 --max-instances=2 \
  --cpu=1 --memory=512Mi --concurrency=80 \
  --set-env-vars="GOOGLE_CLIENT_ID=...,R2_ENDPOINT=https://ACCOUNT_ID.r2.cloudflarestorage.com,R2_BUCKET=trackr-documents,R2_ACCESS_KEY_ID=...,APP_URL=https://YOUR-SITE,EMAIL_FROM=Trackr <reminders@YOUR-DOMAIN>" \
  --set-secrets="DATABASE_URL_UNPOOLED=trackr-database-url:latest,SECRET_KEY=trackr-jwt-key:latest,R2_SECRET_ACCESS_KEY=trackr-r2-secret:latest,API_PROXY_SECRET=trackr-proxy-secret:latest,TURNSTILE_SECRET_KEY=trackr-turnstile-secret:latest,RESEND_API_KEY=trackr-resend-api-key:latest,REMINDERS_CRON_SECRET=trackr-cron-secret:latest"
```

- `APP_URL` is the frontend's address. Links and logos in reminder emails point
  there.
- `--allow-unauthenticated` makes the URL reachable, but with
  `API_PROXY_SECRET` set it refuses (403) anything not sent by the frontend.
  The one exception is the daily reminder run, which checks
  `REMINDERS_CRON_SECRET` instead.
- `--max-instances=2` caps what a traffic spike (or abuse) can cost.
- Built-in limits against abuse: sign-ups 5 per hour per visitor, logins 20 per
  15 minutes, 600 requests a minute per visitor; per account 50 files, 100 MB
  and 30 folders. The rate limits are counted per instance, so with two
  instances someone can get up to twice as far.
- The service URL it prints (`https://trackr-api-….run.app`) is the frontend's
  `API_URL`.

Check it: `curl https://trackr-api-….run.app/api/folder` should answer **403**
(the API is up, and refusing callers other than the frontend).

## 5. Frontend on Cloud Run

`NEXT_PUBLIC_…` values are built into the page, so the Turnstile site key is
passed when building the image. `.dockerignore` keeps `.env.local` out of the
image.

```bash
docker build --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=YOUR_SITE_KEY -t $REPO/web:v1 .
docker push $REPO/web:v1

gcloud run deploy trackr-web \
  --image=$REPO/web:v1 --region=$REGION \
  --allow-unauthenticated --port=8080 --memory=512Mi --max-instances=3 \
  --set-env-vars="API_URL=https://trackr-api-….run.app,GOOGLE_CLIENT_ID=...,APP_URL=https://YOUR-SITE" \
  --set-secrets="API_PROXY_SECRET=trackr-proxy-secret:latest,GOOGLE_CLIENT_SECRET=trackr-google-client-secret:latest"
```

- `API_URL` has no trailing slash.
- `APP_URL` is the frontend's own address (its `….run.app` URL, or your own
  domain). It's not known before the first deploy: deploy once, then run
  `gcloud run services update trackr-web --region=$REGION --update-env-vars=APP_URL=https://…`
  and set the same value on the API.
- The frontend serves the logos used in reminder emails (`public/email/`) and
  the fonts for the report PDF (`public/fonts/`), so both must be in the image.

If you change the site's address later, update `APP_URL` on both services, the
Turnstile hostnames, the R2 CORS policy and the Google OAuth settings to match.

## 6. Google sign-in

In Google Cloud Console → **APIs & Services → Credentials → your OAuth client**:

- Authorized JavaScript origins: `https://YOUR-SITE`
- Authorized redirect URIs: `https://YOUR-SITE/auth/google/callback`

Keep the `localhost:3000` entries for development.

## 7. Resend (reminder emails)

Premium accounts get an email when a job's follow-up date or deadline comes up.
Resend only sends from a domain you own (it refuses `run.app` and other shared
domains).

1. **Resend → Domains → Add domain**, enter your domain, and add the DNS records
   it shows at your domain registrar. Wait until it says **Verified**.
2. **Resend → API Keys → Create API key**: permission *Sending access*, limited
   to that domain. Store it as the secret `trackr-resend-api-key`.
3. Set the API's `EMAIL_FROM` to an address on exactly that domain, e.g.
   `Trackr <reminders@YOUR-DOMAIN>`. A subdomain such as `mail.YOUR-DOMAIN` is
   refused when the key is limited to the bare domain.

Replies to these emails go to `SUPPORT_EMAIL` (default
`support@jobtrackstar.com`), which the footer also shows. The domain's DNS is on
Cloudflare, so **Email → Email Routing** forwards that address to a real inbox:
verify the inbox under *Destination addresses* first, then add the custom
address `support` with the action *Send to an email*. Without a routing rule,
mail to the address bounces with "address not found".

Without `RESEND_API_KEY`, the API writes emails to its log instead of sending
them, which is how local development runs.

## 8. Cloud Scheduler (daily reminder run)

Once a day, Cloud Scheduler calls the API, which emails everyone with a
follow-up due (today, or up to 3 days ago and not yet emailed) or a deadline in
the next 2 days. Each date is emailed once.

**Cloud Scheduler → Create job** (or the command below):

- Region: any Cloud Scheduler region, e.g. `europe-west1`
- Frequency: `0 8 * * *`, time zone `Europe/Stockholm` (08:00 every day)
- Target: **HTTP**, method **POST**,
  URL `https://trackr-api-….run.app/api/internal/reminders/run`
- Header: `X-Cron-Secret` = the value of `trackr-cron-secret`

```bash
gcloud scheduler jobs create http trackr-reminders \
  --location=europe-west1 \
  --schedule="0 8 * * *" --time-zone="Europe/Stockholm" \
  --http-method=POST \
  --uri="https://trackr-api-….run.app/api/internal/reminders/run" \
  --headers="X-Cron-Secret=THE CRON SECRET"
```

The API answers `{"sent": n, "failed": n}`. A failed email is tried again on
the next run. To send the reminders right now (for a test):

```bash
gcloud scheduler jobs run trackr-reminders --location=europe-west1
```

## 9. Stripe (Premium payments)

Premium costs 49 kr a month or 490 kr a year, 25% VAT included. Payment, the
card form, receipts and cancelling all happen on Stripe's own pages; the API
only stores the customer and subscription ids. Until the five Stripe settings
below are set, the plan page shows "Coming soon" instead of the price buttons.

Do everything in **test mode** first (the toggle in the Stripe dashboard), then
repeat it in live mode: test and live have separate keys, prices, tax rates
and webhooks.

1. **Product catalogue → Add product**: name `Trackr Premium`. Add two
   recurring prices in **SEK**, both with tax behaviour **Inclusive**:
   49.00 monthly and 490.00 yearly. Copy each price id (`price_…`).
2. **Settings → Tax → Tax rates → New** (or **Product catalogue → Tax rates**):
   `Moms`, 25%, **Inclusive**, country Sweden. Copy its id (`txr_…`).
3. **Settings → Billing → Customer portal**: turn on *cancel subscriptions*
   (at the end of the billing period), *switch plans* (add both prices of
   Trackr Premium), *update payment methods* and *invoice history*. Save.
4. **Developers → Webhooks → Add endpoint**:
   URL `https://trackr-api-….run.app/api/billing/webhook`, events
   `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated` and `customer.subscription.deleted`.
   Reveal its signing secret (`whsec_…`).
5. Store the secrets and point the API at them:

```bash
printf '%s' 'sk_test_…'  | gcloud secrets create trackr-stripe-secret-key --data-file=-
printf '%s' 'whsec_…'    | gcloud secrets create trackr-stripe-webhook-secret --data-file=-
gcloud run services update trackr-api --region=$REGION \
  --update-secrets="STRIPE_SECRET_KEY=trackr-stripe-secret-key:latest,STRIPE_WEBHOOK_SECRET=trackr-stripe-webhook-secret:latest" \
  --update-env-vars="STRIPE_PRICE_MONTHLY=price_…,STRIPE_PRICE_YEARLY=price_…,STRIPE_TAX_RATE=txr_…"
```

Grant the API's service account access to the two new secrets with the same
`add-iam-policy-binding` loop as in section 3.
Use a **restricted key** if you like, with write access to Customers, Checkout
Sessions and Customer portal, and read access to Subscriptions.

How it fits together:

- Checkout sends the user back to `/dashboard/plan/return`, which confirms the
  payment with the API before opening the plan page, so Premium shows at once.
- The webhook keeps the account in step afterwards: renewals extend Premium
  (to the end of the paid period plus one day of grace), a failed payment
  keeps it while Stripe retries, and a cancelled subscription ends it at the
  end of the period.
- `APP_URL` must be the frontend's real address: Stripe returns users there.

To test, pay with the card `4242 4242 4242 4242` (any future date, any CVC),
then cancel from **Manage subscription**. Moving to live mode means repeating
steps 1–5 with live values and updating the two secrets with
`gcloud secrets versions add`.

## 10. Your own domain

The site runs at `https://jobtrackstar.com` through a Cloud Run **domain
mapping** (free, with a Google-managed certificate). The `run.app` address
still works, but the frontend redirects it (308) to `APP_URL`.

1. Verify the domain in **Google Search Console** (Domain property, TXT
   record in Cloudflare) with the same Google account that owns the project.
2. Create the mapping. `gcloud run domain-mappings` doesn't accept a region,
   so use the API:

   ```bash
   curl -X POST -H "Authorization: Bearer $(gcloud auth print-access-token)" \
     -H "Content-Type: application/json" \
     "https://$REGION-run.googleapis.com/apis/domains.cloudrun.com/v1/namespaces/$PROJECT/domainmappings" \
     -d '{"apiVersion":"domains.cloudrun.com/v1","kind":"DomainMapping",
          "metadata":{"name":"YOUR-DOMAIN","namespace":"'$PROJECT'"},
          "spec":{"routeName":"trackr-web","certificateMode":"AUTOMATIC"}}'
   ```

   A GET on the same URL plus `/YOUR-DOMAIN` lists the DNS records it needs.
3. In Cloudflare DNS, add those 4 A and 4 AAAA records for `@` as **DNS only**
   (grey cloud): with the proxy on, Google can't issue the certificate. It took
   about 25 minutes, plus a few more before HTTPS answered everywhere.
4. `www`: a **proxied** placeholder record (`A www 192.0.2.1`) and the Redirect
   Rule template *Redirect from WWW to root*, with *Preserve query string*.
5. Allow the domain in Google sign-in (origin and redirect URI), Turnstile
   (hostname) and the R2 CORS policy, then set `APP_URL` on both services.

---

## Releasing a new version

Build and push with the next tag, then point the service at it. Environment
variables and secrets are kept.

```bash
# API (from jobTracker/)
docker build -t $REPO/api:vN . && docker push $REPO/api:vN
gcloud run deploy trackr-api --image=$REPO/api:vN --region=$REGION --quiet

# Frontend (from this repo)
docker build --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=YOUR_SITE_KEY -t $REPO/web:vN .
docker push $REPO/web:vN
gcloud run deploy trackr-web --image=$REPO/web:vN --region=$REGION --quiet
```

Deploy the API first when the frontend relies on something new in it. To add
or change a setting, use `gcloud run services update SERVICE --region=$REGION`
with `--update-env-vars` or `--update-secrets` (these keep the others).

## After deploying, check

- Sign up (the human check appears under the password), sign in with Google,
  create a board and a job.
- Documents: upload a large PDF (it goes straight to R2), open it, download a
  DOCX, delete a folder.
- Report: download the month's PDF (light and dark) and CSV.
- Reminders: give a job on a Premium account a follow-up date of today, run
  the scheduler job, and check the email arrives.
- Payments: buy Premium with a test card, open **Manage subscription**, and
  check the webhook's deliveries in Stripe all answered 200.
- The first request after ~15 idle minutes is slower: Cloud Run starts an
  instance (well under a second for the native image) and Neon wakes up.

### Reading the logs on Windows

`gcloud logging read` breaks on filters containing spaces when run from
PowerShell. Read the logs in the console (**Cloud Run → service → Logs**), or
call the Logging API's `entries:list` with a token from
`gcloud auth print-access-token`.
