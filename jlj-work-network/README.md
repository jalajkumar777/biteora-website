# JLJ Work Network — front-end prototype

This folder is separate from the restaurant website. Development is being kept on the `jlj-marketplace-progress` branch so the existing default branch is not changed.

## Included
- Responsive mobile-first homepage and PWA shell with an offline fallback page and versioned cache cleanup
- Sample local/remote job cards with search and filters
- Job draft form stored in this browser only
- Worker, employer and admin-preview tabs
- Demo interest/apply action and saved-job list (both browser-local only)
- Adult-only intended-use messaging and privacy/safety reminders

## Current state
This is a static prototype, not a live employment marketplace. Demo interests and drafts stay in the current browser only. No employer is notified, no real application is sent, and no job is publicly posted. There is no connected authentication or shared database, cross-device sync, verified admin role, real chat, file upload, live location, payment checkout, payment webhook, refund process, or real support/dispute workflow. The SQL draft now includes a booking/Deal schema and narrowly scoped database functions for employer acceptance, worker start, worker completion notice and employer completion confirmation; these are not active until a reviewed database is connected and tested. No money is charged.

The employer fee model is intentionally not finalized or enabled. Workers must not be charged to browse or apply in the prototype.

The initial SQL deliberately disables profile updates so a user cannot change the `adult_eligible` flag through a normal profile update. A real adult-eligibility process still needs a reviewed, privacy-preserving server-side implementation; this boolean is not proof of age.\n\n## Next engineering stages
1. Test the mobile prototype and validate all user-facing interactions.
2. Choose and connect an eligible hosting provider; do not assume GitHub Pages is suitable for a commercial marketplace.
3. Add a managed backend with server-side authorization, database policies, rate limits and audit logs.
4. Add privacy-by-design account onboarding and adult eligibility safeguards; do not collect Aadhaar/PAN images in the prototype.
5. Add employer verification, job moderation, reporting, messaging and support workflows.
6. Only after adult/guardian and professional compliance review, evaluate payment-provider checkout and applicable legal terms.
7. Run security, accessibility, backup/restore and load tests before any public pilot.

## Safety and launch boundary
This is for planning and testing only. Do not use the admin preview to approve real jobs or collect identity documents. A real public hiring service must be designed for adults aged 18+ and reviewed for applicable employment, privacy, consumer and payment rules. Any payment-provider or legal/business account setup must be handled by an eligible adult/guardian with appropriate professional guidance.
