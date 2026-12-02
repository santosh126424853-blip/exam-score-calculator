# ExamGati product roadmap

## Included in this consolidated source release
- Guest access is limited to the standalone free Score Calculator; member learning modules require login.
- Score Calculator has two primary modes: PDF upload and public Response Sheet URL. A supplemental PDF is shown only when the first PDF does not contain both answer key and candidate response.
- One required calculator checkbox covers score processing, anonymized question extraction for private Question Bank review, and the contributor's rights declaration. Full details live in the footer-linked Terms and Privacy pages.
- The supported DigiAlm HTML parser extracts Question IDs, options, green correct options, candidate chosen options and source marking rules.
- Member account supports Google OAuth and Indian mobile OTP after one-time provider configuration.
- Members can set a main exam once; it personalizes learning modules. The Score Calculator remains separate.
- Member learning includes timed tests, practice sets, Current Affairs, Previous Paper Library, personal paper/book PDF compilation, progress and admin review.
- English is the first-visit language. Members can change Hindi/English and Light/Dim/Dark in Profile.
- A basic PWA shell and offline handling are included; online services remain online-only.
- Cloudflare Pages Functions, D1 migrations, private R2 submission flow and a separately deployed Current Affairs Worker are included as source code.

## External setup still required
1. D1 database, migrations 0001–0003 and Pages binding named `DB`.
2. Private R2 bucket and Pages binding named `PAPERS`.
3. Google OAuth Client ID/Secret and exact callback URI.
4. SMS Verify provider secrets for Indian mobile OTP.
5. Deploy the separate Current Affairs Worker, bind D1 and configure its six-hour Cron.
6. Assign an administrator account in D1 and verify each submission's reuse rights before approval.

## Not production-complete in this release
1. More DigiAlm/provider layouts and image-only/scanned PDF recognition need separate fixtures and tests.
2. Full OCR for scanned documents is not included.
3. Current Affairs stays inactive until the Worker and D1 are configured and verified.
4. Translations, answers, subject/topic tags and explanations need human review before publication.
5. Book output is a personal study PDF compilation, not a commercial book-store, payment or fulfilment platform.
6. Payment gateway, AdSense, affiliate automation, email verification, password recovery, AI question generation and live rank prediction are not active.
7. SEO technical files are present, but useful exam-specific pages and search indexing must be built and verified separately.
8. Terms and Privacy are initial templates and require review by an India-qualified lawyer before commercial launch.

## Product principles
- No guest practice or fake demo metrics. Guests can use only the independent Score Calculator.
- Do not invent question content, answer keys, current-affairs updates, cut-offs or rank estimates.
- Keep Question Bank submissions private until rights review and content verification are complete.
- A submitter's checkbox does not transfer third-party copyright or automatically authorize commercial reuse.
- Keep the free Score Calculator independent of login and My Exam.
