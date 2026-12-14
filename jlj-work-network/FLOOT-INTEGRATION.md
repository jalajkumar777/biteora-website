# JLJ Work Network — Floot integration notes

This folder is the GitHub source/backup for the JLJ Work Network. The live development workspace is the separate Floot project **JLJ Local Work Network** (project ID is intentionally not published here). The two workspaces are not automatically synced; changes must be reviewed and mirrored deliberately.

## Current Floot architecture

- Responsive React 19 app with separate home, login, dashboard and admin routes.
- Floot-managed Postgres database connected through `FLOOT_DATABASE_URL`.
- Floot account/session authentication connected through `JWT_SECRET`.
- Google OAuth connected through `FLOOT_OAUTH`.
- Server endpoints for job discovery, job creation, applications, worker applications, employer applicants and admin overview/review.
- Database tables include users, jobs, applications, worker profiles and payment event records.

## Safety and payment boundaries

- Worker job search and applications must never require a worker fee or deposit.
- Public job listings require both payment-provider confirmation and moderation approval.
- No payment provider is connected yet. Never mark a job paid manually or imply real payments are active.
- Adult eligibility must not be approved by a simple checkbox or the basic admin screen. A documented, privacy-preserving legal review process is required before enabling adult-only hiring features.
- Do not collect Aadhaar/PAN images, bank credentials, passwords or OTPs in the app.
- No real payouts, escrow or holding worker funds are implemented.
- The platform is not production-live until deployment, security review, end-to-end tests, legal review and payment-provider approval are complete.

## Recent Floot changes

- Fixed work-type filtering so database values such as `part_time` and `remote` map to the visible filter labels.
- Removed the basic admin action that could directly set a user's adult eligibility to verified. The endpoint now rejects that action until a proper review workflow exists.
- Admin UI now explains that adult eligibility cannot be activated from the basic screen.
- Floot's existing helper specs passed after these changes (2 passed, 0 failed).

## GitHub branch

Development and backup branch: `jlj-marketplace-progress`.

This document records integration status; it does not mean the GitHub files are automatically deployed to Floot or that the public website is live.
