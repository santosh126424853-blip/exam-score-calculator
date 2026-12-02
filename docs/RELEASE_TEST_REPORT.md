# ExamGati integrated release — validation report

Release preparation date: 1 December 2026

## Checks completed in this workspace

- Inspected the supplied DigiAlm HTML fixture locally; it is not included in the release ZIP.
- Fixture structure: 120 question tables, 120 unique Question IDs, 120 explicit Chosen Option fields, and one green correct option per question.
- The fixture contains complete question text and four option texts for 114/120 records; only complete question rows should be submitted to Question Bank.
- Independent score calculation from the fixture: 59 correct, 19 wrong, 42 skipped, 52.67/120, and 75.64% attempted-answer accuracy using +1 and −1/3.
- D1 migrations 0001, 0002 and 0003 were executed in order against an in-memory SQLite database; the schema completed and `PRAGMA foreign_key_check` returned no violations. Migration 0003 makes `user_id` nullable for guest contributions and adds a hashed-IP rate-limit table.
- The release ZIP intentionally preserves the existing repository's `package.json`, lockfile, TypeScript config and Vite config.

## Checks that must be run in the Codespace

Run after extracting the ZIP into the repository root:

```bash
npx tsc --noEmit
npm run build
```

TypeScript source syntax transpilation, Cloudflare Function/Worker `node --check`, JSON parsing and the SQL migration test passed in this workspace. The isolated overlay workspace does not contain the existing repository's `package.json`, lockfile or `node_modules`, so a full Vite build cannot be truthfully marked as passed here. The Codespace build is the authoritative check. Do not push if TypeScript or Vite build reports an error.

After a successful build, test the actual deployed site:

1. Guest Home and Score Calculator only; no guest Practice/Profile/settings.
2. PDF combined file and PDF plus supplemental missing side.
3. Public DigiAlm URL; test a URL that is accessible without login/CAPTCHA. Confirm that the score still appears if D1/R2 contribution storage is unavailable.
4. Result totals, marking scheme, question-wise collapsed detail and CSV/PDF export.
5. Google OAuth and mobile OTP only after secrets/bindings are configured.
6. Member Profile Language/Theme and My Exam persistence.
7. Login-gated Practice, Tests, Current Affairs, Paper Library and Books.
8. D1/R2 question contribution stays private and pending rights review; candidate PII is not sent.
9. PWA shell after one online visit; cloud features must show unavailable offline.

## External setup still required

- D1 database, all three migrations and `DB` binding.
- Private R2 bucket and `PAPERS` binding.
- Google OAuth Client ID/Secret and callback URI.
- Twilio Verify secrets for Indian mobile OTP; SMS charges may apply.
- Separate scheduled Worker deployment, D1 binding and six-hour Cron trigger.
- Assign trusted admin access manually in D1.

## Known limitations

- The DigiAlm HTML adapter was checked against one supplied template only. Other exam portals/templates need separate fixtures and adapters.
- Direct URL retrieval may be blocked upstream. Login/CAPTCHA is not bypassed. A PDF without machine-readable answer and response data may need a separate official Answer Key PDF; image-only scans may require OCR or a text-based official source.
- Current Affairs is inactive until the Worker and D1 binding are configured.
- Question translations, answer accuracy and publication/commercial rights require manual review.
- Book generation is a personal study PDF compilation, not a commercial store.
- No payment gateway, AdSense, affiliate automation, password recovery, email verification, AI question generation or live Rank Predictor is active.
- Terms and Privacy pages are initial templates requiring review by an India-qualified lawyer before commercial launch.
