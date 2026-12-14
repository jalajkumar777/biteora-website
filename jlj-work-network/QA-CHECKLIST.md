# JLJ Work Network — release QA checklist

This checklist is for a controlled adult-led test. Do not invite the public or collect identity documents while these checks are incomplete.

## Static prototype checks
- [ ] Open the homepage on Android Chrome and a desktop browser.
- [ ] Confirm navigation links move to Find work, Post work, Dashboard and Safety.
- [ ] Search by title, company, area and skill words.
- [ ] Filter by work type and local/remote mode; combine filters.
- [ ] Save a job, refresh the page, and confirm the saved state remains on that device.
- [ ] Save demo interest; confirm the page clearly says no employer was notified.
- [ ] Submit a job draft with valid fields; confirm it appears in the employer dashboard on that device.
- [ ] Try missing required fields and confirm the browser blocks submission.
- [ ] Confirm all sample listings are clearly labelled as samples.
- [ ] Test the install prompt where the browser supports PWA installation.
- [ ] Load once while online, then test the offline fallback with network disabled.
- [ ] Confirm privacy notice is reachable and does not imply a real backend.

## Required before any public pilot
- [ ] Adult/guardian and qualified legal review of business, employment, privacy and consumer obligations.
- [ ] Real adult eligibility process designed without collecting unnecessary identity data.
- [ ] Production authentication, verified email/phone, account recovery and abuse controls.
- [ ] Server-side authorization and database RLS tests, including cross-user access tests.
- [ ] Job moderation, employer verification, report/block, complaint and appeal workflows.
- [ ] Booking state machine, mutual change approvals, cancellation rules and auditable timestamps.
- [ ] Safe chat/call design, consent-based location sharing and location retention limits.
- [ ] Payment-provider review; no holding or routing worker funds without an approved regulated setup.
- [ ] Support staffing, escalation process, refund/dispute policy and incident response.
- [ ] Backup/restore test, security review, accessibility review and load test.
- [ ] Privacy policy, terms, worker/employer rules and contact/grievance details published.
- [ ] Limited pilot with monitoring before adding more cities.

## Known not implemented
No real login, shared database connection, public job publishing, notifications, maps, booking OTP, messaging, support tickets, verification, payments, withdrawals or production admin console are active in this prototype.
