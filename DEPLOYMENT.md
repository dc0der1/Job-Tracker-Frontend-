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

1. Create a project, choosing a region (e.g. AWS Europe Central 1, Frankfurt).
2. From **Connect**, take the **direct** connection string (host *without*
   `-pooler`), and turn it into the API's variables:
   - `DB_URL` = `jdbc:postgresql://HOST/DBNAME?sslmode=require`
   - `DB_USER`, `DB_PASSWORD`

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

# Secrets (paste each value, then Ctrl+D)
gcloud secrets create trackr-db-password --data-file=-
gcloud secrets create trackr-jwt-key --data-file=-      # openssl rand -base64 48
gcloud secrets create trackr-r2-secret --data-file=-
PROJECT_NUMBER=$(gcloud projects describe $PROJECT --format='value(projectNumber)')
for s in trackr-db-password trackr-jwt-key trackr-r2-secret; do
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
  --set-env-vars="DB_URL=jdbc:postgresql://HOST/DBNAME?sslmode=require,DB_USER=...,GOOGLE_CLIENT_ID=...,R2_ENDPOINT=https://ACCOUNT_ID.r2.cloudflarestorage.com,R2_BUCKET=trackr-documents,R2_ACCESS_KEY_ID=...,CORS_ALLOWED_ORIGINS=https://YOUR-SITE.netlify.app" \
  --set-secrets="DB_PASSWORD=trackr-db-password:latest,SECRET_KEY=trackr-jwt-key:latest,R2_SECRET_ACCESS_KEY=trackr-r2-secret:latest"
```

- `--allow-unauthenticated` makes the URL public. Every endpoint except
  register, login and Google sign-in still requires a login token.
- `--max-instances=2` caps what a traffic spike (or abuse) can cost. Also set a
  **budget alert** in Billing, since Cloud Run requires a billing account.
- The service URL it prints (`https://trackr-api-….run.app`) is the frontend's
  `API_URL`.
- To release a new version: build and push with a new tag (`v2`), then run
  `gcloud run deploy trackr-api --image=$IMAGE:v2 --region=$REGION` (the
  environment variables are kept).

Check it: `curl https://trackr-api-….run.app/api/folder` should answer **403**
(the API is up and asking for a login).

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

- Sign up, sign in with Google, create a board and a job.
- Documents: upload a PDF over 6 MB (it goes straight to R2, so Netlify's
  function size limit doesn't apply), open it, download a DOCX, delete a folder.
- The first request after ~15 idle minutes is slower: Cloud Run starts an
  instance (well under a second for the native image) and Neon wakes up.
