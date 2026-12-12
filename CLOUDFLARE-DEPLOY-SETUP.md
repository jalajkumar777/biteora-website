# Deploy JLJ preview to Cloudflare Pages

This repository is plain static HTML/CSS/JS. It has no build step.

## Connect the repository
1. A parent/guardian should sign in to the Cloudflare account they manage.
2. Open https://dash.cloudflare.com/ and go to Workers & Pages.
3. Choose Create application, then continue to Pages and select Import an existing Git repository.
4. Connect GitHub and choose `jalajkumar777/biteora-website`.
5. Select `jlj-cloudflare-migration` as the production branch for this first preview deployment.

## Build settings
- Framework preset: None
- Build command: leave blank
- Build output directory: `.`
- Root directory: repository root

Then choose Save and Deploy. Cloudflare will provide a `*.pages.dev` preview URL and automatically deploy future commits to the selected branch.

## Current functionality / limits
- Static public pages: Home, Menu concept, Franchise information, JLJ Connect preview, Account preview and Premium Restaurant Guidance curriculum.
- Premium curriculum progress is stored only in the learner's current browser/device. It is not a real account or cloud-synced progress.
- The ₹19 price is proposed only. No checkout, payment gateway, wallet, contributor earnings, withdrawals or payouts are active.
- JLJ Connect does not deliver messages. No private chat, voice/video calling, real sign-in or file upload is active.
- Franchise applications are not open. Do not collect Aadhaar, PAN or identity documents.
- The course is educational content, not professional legal, financial, food-safety certification or a guarantee of business success.
- Review all pages, links, mobile layout, privacy notice, image rights and accessibility before public promotion.

Do not put Cloudflare API tokens, passwords, OTPs or account recovery codes in chat or in this repository.
