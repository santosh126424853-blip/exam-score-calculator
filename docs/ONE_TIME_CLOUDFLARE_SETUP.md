# ExamGati — one-time Cloudflare setup

Complete only the sections for services you intend to activate. A code deployment by itself does not create a D1 database, R2 bucket, OAuth client, SMS service or scheduled Worker.

## A. Deploy the Pages code

Cloudflare Dashboard → Workers & Pages → `examgati` → Settings → Builds & deployments:

- Framework: Vite (or None if Vite is not offered)
- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`

The `functions/` folder must be at the repository root. After every change, push to the GitHub `main` branch and verify the deployment's commit hash.

## B. Create and migrate the D1 database

1. Dashboard → Storage & databases → D1 SQL database → Create database.
2. Name it `examgati-db`.
3. Open its Console.
4. Run the complete contents of `migrations/0001_init.sql` first.
5. Then run the complete contents of `migrations/0002_progress_papers_auth.sql`.
6. Then run `migrations/0003_guest_question_submissions.sql` once. This permits guest Score Calculator contributions with a hashed-IP rate limit; no account is needed to submit anonymized questions.
7. Do not run a migration twice; D1 does not make duplicate column additions safe by default. Keep a backup before applying migrations to a database containing live records.

## C. Bind D1 to Pages

1. Workers & Pages → `examgati` → Settings → Functions → D1 database bindings.
2. Add a binding with variable name exactly `DB`.
3. Select `examgati-db` and Save.
4. Trigger a new Pages deployment after saving.
5. Open `https://examgati.pages.dev/api/auth/me`. When configured it should return JSON with `configured: true` and `user: null` while signed out.

## D. Create R2 storage for private paper submissions

1. Dashboard → R2 Object Storage → Create bucket.
2. Bucket name: `examgati-paper-submissions`.
3. Open Workers & Pages → `examgati` → Settings → Functions → R2 bucket bindings.
4. Add binding variable name exactly `PAPERS` and select the bucket.
5. Save and trigger another Pages deployment.

The required Score Calculator checkbox records processing permission and the submitter’s rights declaration. The upload endpoint stores only extracted question content and necessary exam metadata in a private pending object. It does not store the full response sheet, candidate name, roll number, photograph or candidate-selected responses. Keep R2 objects private; do not enable public bucket access.

## E. Configure Google sign-in (optional)

1. In Google Cloud Console, create an OAuth Client ID of type Web application.
2. Add this Authorized redirect URI exactly:
   `https://examgati.pages.dev/api/auth/google/callback`
3. In Cloudflare Pages → Settings → Variables and Secrets → Production, set:
   - `GOOGLE_CLIENT_ID` — non-secret client ID
   - `GOOGLE_CLIENT_SECRET` — store as a secret
   - `GOOGLE_REDIRECT_URI` — `https://examgati.pages.dev/api/auth/google/callback`
4. Redeploy Pages.

Google login uses Google's OAuth page. ExamGati never asks for the user's Gmail password. Google sign-in can be linked to the currently signed-in account; if the Google identity is already linked to another account, linking is refused.

## F. Configure Indian mobile OTP (optional; SMS may cost money)

1. Create a Twilio Verify Service and configure its SMS channel.
2. In Cloudflare Pages → Settings → Variables and Secrets → Production, add these as secrets:
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_VERIFY_SERVICE_SID`
3. Redeploy Pages.

Only Indian mobile numbers in the +91 6–9xxxxxxxxx format are accepted in the current UI. Twilio Verify may charge for SMS/verification; check Twilio pricing before enabling it. When an already signed-in user verifies a number, the endpoint links it to that account if the number is not already linked elsewhere.

## G. Create an administrator account

1. Sign in using Google or verified mobile OTP. The current public UI does not expose email/password registration.
2. In Cloudflare → D1 → `examgati-db` → Console, run this after replacing the email with the exact verified account email:

```sql
UPDATE users SET is_admin = 1 WHERE email = 'your-email@example.com';
-- For a verified phone-only account instead:
-- UPDATE users SET is_admin = 1 WHERE phone = '+91XXXXXXXXXX';
```

3. Sign out and sign back in. The Admin route will be available to that account.

Do not grant admin access to unknown accounts. An admin must separately verify evidence of rights/licence before approving a paper submission. After approval, every Practice Set question must still be manually reviewed and entered in Hindi and English, including all four options, subject, topic, difficulty and explanation. Only a fully verified bilingual question is served by `/api/question-bank`.

## H. Deploy the Current Affairs scheduled Worker (optional)

1. Dashboard → Workers & Pages → Create application → Worker.
2. Create a Worker named `examgati-current-affairs-scheduler`.
3. Open Edit code/Quick edit and replace its code with the complete contents of `workers/current-affairs-scheduler.js`.
4. Deploy it.
5. Settings → Bindings → Add D1 database binding, variable name exactly `DB`, selecting the same `examgati-db`.
6. Settings → Triggers → Cron Triggers → add `0 */6 * * *` (every six hours).
7. Save. You can check the Worker URL `/health` to verify the D1 binding is visible.

The Worker reads PIB English/Hindi RSS and RBI press-release RSS. It applies relevance filters and duplicate suppression, and it skips low-value items rather than filling a daily quota. It stores only the headline, short feed summary, source, date, category and original link. It does not copy full articles or auto-generate MCQs.

## I. Verify services

- Website: `https://examgati.pages.dev/`
- Account configuration: `/api/auth/me`
- Current Affairs API: `/api/current-affairs`
- DigiAlm: try a public `cdn.digialm.com` HTML URL; if upstream blocks retrieval, use PDF Upload with a text-based combined PDF or the separate official Answer Key and Response Sheet PDFs.
- SEO files: `/robots.txt`, `/sitemap.xml`
- PWA: open site once online, then test offline shell after the first page load.

## Security, privacy and readiness notes

- `DB` is required for phone/Google login, cloud Progress, feedback moderation, paper submissions, Paper Library, Question Bank and the Current Affairs feed.
- `PAPERS` is required for paper submission and paper retrieval.
- Google OAuth and Twilio secrets are optional and must be configured independently.
- No email verification or password-reset workflow is included; add it before wide commercial launch.
- No payment gateway, AdSense, affiliate tracking, complete Book Store, AI question generation or rank prediction is live.
- The Terms and Privacy pages are product templates and should be reviewed by an India-qualified lawyer before commercial use.
