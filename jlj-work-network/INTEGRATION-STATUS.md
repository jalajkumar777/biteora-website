# JLJ integration checkpoint

Updated: 2026-12-17

## Project separation

- Floot project: JLJ Local Work Network, project ID ab047e3b-6b60-4dbf-9aae-a1e2a405b094. This is the React app with backend endpoints, Postgres database, account sessions, bookings, realtime chat, push subscriptions, admin moderation and fee simulation.
- This GitHub branch (jlj-marketplace-progress, folder jlj-work-network/) is a separate static browser demo/PWA. It uses local browser demo records and is NOT automatically synced with the Floot backend.
- This folder is not the production backend. Do not deploy it and describe it as the live JLJ marketplace.

## Latest Floot work recorded

- Booking arrival confirmation: employer can generate a one-time 6-digit code; code is stored as a SHA-256 hash, expires after 24 hours, allows up to five attempts, and only the assigned worker can verify it. Worker cannot start work before arrival verification.
- Approved job alerts: admin approval now sends in-app/realtime and push notifications to adult-eligible workers marked Available, matching remote work or the configured approximate radius/area.
- Push subscriptions are stored server-side; the existing notification helper sends push for non-chat events. Chat push remains intentionally deferred; realtime chat is active while the app is open.
- Booking chat supports participant-only text and private attachments (JPG, PNG, WEBP, GIF, PDF, TXT, DOCX, XLSX; max 10 MB). Private retrieval uses signed URLs.
- Worker profile photo upload, worker availability, job edit/pause/reopen, saved jobs, support tickets, reviews and admin moderation are implemented in the Floot project.
- PWA manifest metadata has been added to the Floot app. The platform does not permit custom service-worker files in this project, so full offline transaction support is not claimed.
- Payment remains separate and inactive. Prototype fee records are not real payments.

## Verification boundary

- The Floot project has not been published; only its preview is available.
- Earlier automated checks passed, but the latest arrival OTP, job-alert and PWA changes still need a final full typecheck and authenticated end-to-end test.
- A complete source export from Floot into this GitHub branch is not yet available. This note is a status record, not a code backup or automatic deployment integration.
- Do not claim this repository is connected to the Floot backend or deployable production source.

## Safety and launch boundary

- JLJ work onboarding is restricted to eligible adults (18+) after a lawful adult eligibility review. Do not onboard minors to work.
- No Aadhaar/PAN images, bank passwords, sign-in OTPs or unnecessary sensitive data should be collected.
- Workers must never pay to browse or apply. No guaranteed jobs or earnings.
- Real public hiring, identity review, payments, support operations and legal terms require an eligible adult/guardian operator and qualified professional review.


## 2026-12-18 continuation
- Fixed arrival-code validation to accept exactly six numeric digits; booking endpoint and related dashboard paths typecheck clean.
- Automated test run: 2 spec files passed, 0 failed. Two hook specs remain excluded by the default runner; no authenticated two-adult-account end-to-end run was possible.
- Browser preview check: manifest returned HTTP 200, icon returned HTTP 200, display mode is standalone. No service-worker registration was active in the test browser at the time checked, so offline caching and install behavior are not certified.
- Chat and private attachment endpoints were reviewed for booking-participant authorization and file ownership checks; real two-account chat/file exchange remains unverified.
- Background push resource is connected. Users must sign in, enable device alerts, and grant browser/OS notification permission. Chat messages currently use realtime while JLJ is open; chat push is deliberately deferred.
- Actual Floot source snapshots committed under `jlj-work-network/floot-backup/2026-12-18/` for booking, job alerts, chat, upload, push, dashboard and PWA files. Floot and GitHub remain separate; this is a manual source backup, not automatic sync.
- App remains unpublished on the Free plan. Do not treat the preview as a public production launch. Full offline support is not implemented.
