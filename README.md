# ExamGati — Integrated Release

**Brand:** ExamGati  
**Tagline:** Prepare • Practice • Perform • Succeed  
**Hindi:** तैयारी • अभ्यास • बेहतर प्रदर्शन • सफलता  
**Stack:** React + TypeScript + Vite, Cloudflare Pages Functions, D1, R2, and a separately deployed scheduled Worker.

This is the complete application-source overlay for the existing ExamGati Vite repository. It replaces the app source, Cloudflare Functions, migrations, public assets, and Worker. It intentionally does not replace the repository's existing `package.json`, `package-lock.json`, `tsconfig*.json`, `vite.config.ts`, or `.gitignore`, because the user's existing repository already has the Vite/PDF.js dependency configuration and ignore rules. Keep those root build files.

## Product structure

### Guest access
- Guest navigation is intentionally minimal: Home, Score Calculator, Login.
- The standalone Score Calculator is free and does not require an account.
- Guests do not get Profile settings, My Exam, Online Tests, Practice Sets, Current Affairs, Paper Library, Books, or Progress. There is no guest practice preview.
- Guest calculator form state is React session state only; it is not written to personal attempt history. It clears on refresh/session reset.
- The first-visit language is English and theme is Light. Signed-in members can change Language and Appearance in Profile.

### Score Calculator
- Exactly two input modes: **PDF Upload** and **Response Sheet URL**. There is no manual-answer stage and no separate HTML-upload option.
- PDF mode first accepts one combined/primary PDF. If the parser finds only one side (answer key or candidate responses), it reveals one additional PDF field for the missing side.
- URL mode accepts a public HTTPS DigiAlm `cdn.digialm.com` response-sheet URL through a restricted same-origin Pages Function. Other public URLs are attempted directly by the browser and may be blocked by CORS.
- One required checkbox authorizes score processing, anonymized question extraction for Question Bank review, and records the submitter's rights declaration. Full Terms and Privacy details are in the footer-linked pages, not displayed as a long paragraph beside the calculator.
- The score calculation does not require login. Intermediate parse/answer matching details are not displayed as a second stage. The result appears first; question-wise detail is collapsed by default.
- If Question Bank storage is not configured or submission fails, the score remains available and a separate non-blocking message explains that contribution was not saved.
- Marking defaults to +1 / −1/3. Supported DigiAlm HTML pages can declare a marking scheme; users must verify the official exam scheme if source data does not provide it.
- The calculator never guesses when answer mapping is ambiguous. Both sides must match by Question ID where possible, otherwise by question number, and the engine checks for mismatches/duplicates.

### My Exam and member learning
- Members choose a main exam once in Profile. It is used to filter learning modules such as Practice Sets, Question Bank, Previous Paper Library and the dashboard.
- Score Calculator is independent of My Exam and can be used for a different exam.
- Full Mock Tests, full Practice Sets, Current Affairs, Paper Library, Books and My Progress require login.
- Language (English/Hindi) and Appearance (Light/Dim/Dark) are in Profile, not the main header. Preferences are remembered in the browser.
- Bilingual questions are only served when Hindi and English question text/options have been manually reviewed and marked verified.

### Login
- UI offers Google sign-in and Indian mobile number OTP. ExamGati does not ask for a user's Gmail password.
- Google OAuth and SMS OTP require one-time Google Cloud / SMS provider configuration in Cloudflare.
- D1 is required for account creation, sessions, Progress, admin, Question Bank and Paper Library.

### Question Bank — two controlled uses
1. **Practice Set Generator:** approved questions can be filtered by exam, subject, topic and difficulty and assembled into Practice Sets/Mock Tests.
2. **Previous Paper Library / book compilation:** approved papers are preserved by exam/year/shift and can be previewed or compiled into a personal PDF study copy.

The calculator submits only extracted question text, four options, available correct answer and required exam metadata. It does not submit candidate name, roll number, photograph or candidate-selected responses. Submissions stay private and pending review. A checkbox does not transfer third-party copyright. Admin must independently verify licence/permission and suitability before publishing or using content commercially. Do not sell or publicly reproduce third-party material without explicit rights.

### Current Affairs
- The separate Worker reads selected official RSS feeds, applies relevance/duplicate filters and stores source metadata in D1.
- It does not copy full articles or auto-invent MCQs. New feed content is available only after the Worker and D1 binding are configured and the feed has run.

### Offline / PWA
- The app can be installed as a PWA and caches the app shell/static assets after an online visit.
- Offline use is limited to the cached shell and already downloaded/locally available materials supported by the local parser. Login, cloud sync, current feed updates, URL fetches, submissions, admin and library sync require an internet connection.
- A web page cannot adjust the device's physical screen brightness; Light/Dim/Dark only changes the app's interface appearance.

## Features not yet active / limitations
- The DigiAlm HTML adapter was checked against one supplied 120-question Train Manager template. Other DigiAlm layouts and other exam providers need their own fixture and parser tests.
- A direct DigiAlm URL may return 403, require a session, or be blocked upstream. The app does not bypass login/CAPTCHA. Use a downloaded PDF when direct public retrieval fails; some image-only or color-coded PDFs may require a separate official Answer Key PDF because text extraction cannot safely infer color-coded answers.
- PDF text extraction cannot guarantee OCR of scanned/image-only pages. Such files need a text-based PDF or an official answer key/response source in a supported format.
- Current Affairs is not active until D1 and the scheduled Worker are configured.
- Phone OTP is not active until the SMS Verify provider credentials are configured; SMS can incur charges.
- Google sign-in is not active until Google OAuth credentials and redirect URI are configured.
- Paper Question Bank submission requires D1 and a private R2 bucket. Admin rights verification and bilingual review are required before content appears in the Practice Bank or Library.
- The book builder creates a personal study PDF from approved paper records. It is not a commercial publishing/checkout system.
- No payment gateway, AdSense, affiliate automation, email verification/password recovery, AI question generation, or live Rank Predictor is active in this release.
- SEO includes technical basics (canonical URL, `robots.txt`, sitemap, manifest). Ranking requires original, useful, exam-specific content and Google indexing; it is not guaranteed by code alone.
- Terms and Privacy are initial product templates and should be reviewed by an India-qualified lawyer before commercial launch.

## Install in the existing Codespace

1. Keep the old `src_backup_*` folders and the previous working ZIP/commit until the new release passes testing.
2. Upload `ExamGati_Complete_Integrated_Release_2026-12-01.zip` to the repository root (the folder containing `package.json`).
3. Extract:

```bash
unzip -o ExamGati_Complete_Integrated_Release_2026-12-01.zip -d .
```

4. Run the checks:

```bash
npx tsc --noEmit
npm run build
```

5. After extraction, remove the uploaded ZIP from the repository root so it is not committed: `rm -f ExamGati_Complete_Integrated_Release_2026-12-01.zip`. Keep all old backup folders until the new release passes live tests.
6. If either build command fails, do not push. Share the complete error output for a single integrated fix.
7. If both pass:

```bash
git status --short
git add .
git commit -m "Release ExamGati consolidated integrated version"
git push origin main
```

Cloudflare Pages deploys the new `main` commit automatically. Verify the commit hash and `Success` status under Workers & Pages → `examgati` → Deployments.

## Cloudflare build settings

- Framework: Vite (or None if Vite is not offered)
- Production branch: `main`
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `/`

The repository-root `functions/` folder is deployed as Cloudflare Pages Functions.

## One-time setup

See `docs/ONE_TIME_CLOUDFLARE_SETUP.md`. The code package cannot create dashboard resources, bind D1/R2, supply OAuth/SMS secrets, or deploy the separate scheduled Worker by itself.

## DigiAlm fixture used for development

The supplied private `ResponseSheet.html` was used locally only and is not included in this archive or repository. It contained 120 question tables and 120 unique Question IDs, each with one green correct option and a Candidate Chosen Option field. The source stated +1 for correct and 1/3 negative for incorrect. Independent parsing produced 59 correct, 19 wrong, 42 skipped, 52.67/120 and 75.64% attempted-answer accuracy. This validates that one sample template only; it does not guarantee compatibility with all exam portals or PDF variants.
