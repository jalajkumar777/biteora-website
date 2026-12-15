# JLJ integration checkpoint

Updated: 2026-12-15

## Two project parts — do not confuse them

- Floot project: `JLJ Local Work Network` (project ID `ab047e3b-6b60-4dbf-9aae-a1e2a405b094`). This is the React app with server endpoints, database schema, account sessions, bookings, realtime chat, saved jobs, support, admin moderation and fee-test records.
- This GitHub branch (`jlj-marketplace-progress`, folder `jlj-work-network/`) is a separate static PWA/demo. It uses browser-local demo records only. It is not automatically synced with Floot and must not be described as the production backend.

## Current Floot feature map

- Home / discovery: Find Work, Post Work, job search, work type filters, approximate location and 2/5/10/20/50 km radius.
- Accounts: sign-in/session, worker profile, availability, applications and employer candidate list.
- Bookings: application acceptance creates Deal ID; worker start/finish; employer completion confirmation; cancellation; dispute status.
- Chat: booking-participant-only realtime text messages and private photo/document upload endpoint (10 MB allowlist). Private attachment retrieval is implemented; live device testing is still required.
- Alerts: in-app notifications, realtime notifications and optional push subscription. Browser ringtone/voice calling are not implemented.
- Saved jobs: server-side saved list and dashboard display.
- Job controls: owner-only edit (currently title/area/pay fields), pause and reopen.
- Reviews/support: completed-job ratings, moderation queue, complaint/appeal/callback ticket categories and admin ticket status controls.
- Admin: overview, pending jobs, account eligibility queue, support, review moderation and fee simulation ledger.
- Wallet: deal-value records and fee invoice history. All fee records are explicitly simulation-only.

## Important unfinished work

1. Add end-to-end tests for account flows, job posting, application acceptance, worker Busy/Available transitions, saved jobs, private attachments, dispute tickets, admin moderation and notifications.
2. Expand job editing to every editable field and improve the dashboard/mobile navigation.
3. Add profile image upload with safe file validation and privacy controls.
4. Implement notification preferences, optional ringtone and quiet hours; do not autoplay sound without user opt-in.
5. Add real language dictionaries and translate all screens, validation messages, emails and notifications (language selector alone is not full translation).
6. Implement real support calling only through a consent-based provider after adult/operator review. A callback ticket is not a phone call.
7. Review database migrations, indexes, row ownership, rate limits, logs, backups, retention and security.
8. Payment gateway/UPI/QR, signed webhooks, reconciliation, refunds and real receipts are not connected. Keep payment test mode isolated; never treat simulated success as payment.

## Launch boundary

- This is not published or a live hiring service yet.
- The service must be restricted to eligible adults (18+) after lawful review; do not onboard minors to work.
- Any real business, payment provider, identity review or public hiring launch requires an eligible adult/guardian operator and qualified professional review.
- Do not collect Aadhaar/PAN images, bank passwords, OTPs or unnecessary sensitive data.
- Never promise jobs or earnings. Never charge workers to browse or apply.
- Do not use the static PWA's local demo data as real applications or employer notifications.
