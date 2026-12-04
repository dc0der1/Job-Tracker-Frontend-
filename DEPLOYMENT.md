# Deploying Trackr

| Part | Where | Notes |
|---|---|---|
| Frontend (this repo) | **Netlify** | Next.js; settings in `netlify.toml` |
| API (`jobTracker` repo) | **Google Cloud Run** | GraalVM native image from its `Dockerfile` |
| Database | **Neon** (PostgreSQL) | Tables are created by Hibernate on first start |
| CVs and personal letters | **Cloudflare R2** | The browser uploads and downloads directly with signed links |

Order: Neon → R2 → Cloud Run → Netlify → Google OAuth redirect URI.

Put the database and Cloud Run in the same region (or close): every page load
makes API calls, and each of those makes database calls.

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

## 2. Cloudflare R2 (files)

1. **R2 → Create bucket**, e.g. `trackr-documents`. Keep public access **off**:
   files are only reachable through signed links the API hands out.
2. **Bucket → Settings → CORS policy**: the browser uploads to the bucket
   directly, so allow your site:

   ```json
   [
     {
       "AllowedOrigins": ["https://YOUR-SITE.netlify.app", "http://localhost:3000"],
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
- Hostnames: `YOUR-SITE.netlify.app` (and your own domain, if any). Add
  `localhost` too if you want to try it locally.
- Widget mode: **Managed**

It shows a **site key** (public: the frontend's `NEXT_PUBLIC_TURNSTILE_SITE_KEY`)
and a **secret key** (the API's `TURNSTILE_SECRET_KEY`). Without them, sign-up
works with no check, which is how local development runs.

### The shared secret between frontend and API

Make one random value for `API_PROXY_SECRET`. Both Netlify and Cloud Run get
the same one:

```bash
openssl rand -base64 32
```

With it set, the API only answers requests from the frontend, which passes on
each visitor's address so the rate limits apply per visitor.

## 3. Google Cloud Run (API)

Needs the `gcloud` CLI and Docker. Building the native image takes several
minutes and ~8 GB of memory, so it's built locally and pushed.

```bash
cd jobTracker
PROJECT=your-gcp-project
REGION=europe-north1   # a "tier 1" region gets the full free allowance
IMAGE=$REGION-docker.pkg.dev/$PROJECT/trackr/api

gcloud config set project $PROJECT
gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
gcloud artifacts repositories create trackr --repository-format=docker --location=$REGION
gcloud auth configure-docker $REGION-docker.pkg.dev

# Secrets. printf (not echo, not pasting + Enter) so no newline ends up in the
# value: a trailing newline would make API_PROXY_SECRET never match.
printf '%s' 'postgresql://...'      | gcloud secrets create trackr-database-url --data-file=-   # Neon, direct (unpooled)
printf '%s' "$(openssl rand -base64 48)" | gcloud secrets create trackr-jwt-key --data-file=-
printf '%s' 'R2 SECRET ACCESS KEY'  | gcloud secrets create trackr-r2-secret --data-file=-
printf '%s' 'SAME AS ON NETLIFY'    | gcloud secrets create trackr-proxy-secret --data-file=-   # API_PROXY_SECRET
printf '%s' 'TURNSTILE SECRET KEY'  | gcloud secrets create trackr-turnstile-secret --data-file=-
PROJECT_NUMBER=$(gcloud projects describe $PROJECT --format='value(projectNumber)')
for s in trackr-database-url trackr-jwt-key trackr-r2-secret trackr-proxy-secret trackr-turnstile-secret; do
  gcloud secrets add-iam-policy-binding $s \
    --member="serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
    --role=roles/secretmanager.secretAccessor
done

docker build -t $IMAGE:v1 .
docker push $IMAGE:v1

gcloud run deploy trackr-api \
  --image=$IMAGE:v1 --region=$REGION \
  --allow-unauthenticated \
  --min-instances=0 --max-instances=2 \
  --cpu=1 --memory=512Mi --concurrency=80 \
  --set-env-vars="GOOGLE_CLIENT_ID=...,R2_ENDPOINT=https://ACCOUNT_ID.r2.cloudflarestorage.com,R2_BUCKET=trackr-documents,R2_ACCESS_KEY_ID=...,CORS_ALLOWED_ORIGINS=https://YOUR-SITE.netlify.app" \
  --set-secrets="DATABASE_URL_UNPOOLED=trackr-database-url:latest,SECRET_KEY=trackr-jwt-key:latest,R2_SECRET_ACCESS_KEY=trackr-r2-secret:latest,API_PROXY_SECRET=trackr-proxy-secret:latest,TURNSTILE_SECRET_KEY=trackr-turnstile-secret:latest"
```

- `--allow-unauthenticated` makes the URL reachable, but with
  `API_PROXY_SECRET` set it refuses (403) anything not sent by the frontend.
- `--max-instances=2` caps what a traffic spike (or abuse) can cost. Also set a
  **budget alert** (Billing → Budgets & alerts, e.g. at 1 USD), since Cloud Run
  requires a billing account.
- Built-in limits against abuse: sign-ups 5 per hour per visitor, logins 20 per
  15 minutes, 600 requests a minute per visitor; per account 50 files, 100 MB
  and 30 folders. The rate limits are counted per instance, so with two
  instances someone can get up to twice as far.
- The service URL it prints (`https://trackr-api-….run.app`) is the frontend's
  `API_URL`.
- To release a new version: build and push with a new tag (`v2`), then run
  `gcloud run deploy trackr-api --image=$IMAGE:v2 --region=$REGION` (the
  environment variables are kept).

Check it: `curl https://trackr-api-….run.app/api/folder` should answer **403**
(the API is up, and refusing callers other than the frontend).

## 4. Netlify (frontend)

1. **Add new site → Import an existing project**, pick this repository.
   Netlify reads the build settings from `netlify.toml`.
2. **Site configuration → Environment variables**:

   | Variable | Value |
   |---|---|
   | `API_URL` | the Cloud Run URL, without a trailing slash |
   | `GOOGLE_CLIENT_ID` | as in `.env.local` |
   | `GOOGLE_CLIENT_SECRET` | as in `.env.local` (mark as secret) |
   | `APP_URL` | `https://YOUR-SITE.netlify.app` (or your own domain) |
   | `API_PROXY_SECRET` | the same value as on Cloud Run (mark as secret) |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | the Turnstile site key |

   `NEXT_PUBLIC_…` values are built into the page, so set it before the first
   deploy (or redeploy after changing it).

3. Deploy. If you change the site's address later, update `APP_URL`,
   `CORS_ALLOWED_ORIGINS` on Cloud Run, the R2 CORS policy and the Google
   redirect URI to match.

## 5. Google sign-in

In Google Cloud Console → **APIs & Services → Credentials → your OAuth client**:

- Authorized JavaScript origins: `https://YOUR-SITE.netlify.app`
- Authorized redirect URIs: `https://YOUR-SITE.netlify.app/auth/google/callback`

Keep the `localhost:3000` entries for development.

---

## After deploying, check

- Sign up (the human check appears under the password), sign in with Google,
  create a board and a job.
- Documents: upload a PDF over 6 MB (it goes straight to R2, so Netlify's
  function size limit doesn't apply), open it, download a DOCX, delete a folder.
- The first request after ~15 idle minutes is slower: Cloud Run starts an
  instance (well under a second for the native image) and Neon wakes up.
