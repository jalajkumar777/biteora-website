# JLJ Floot source change record — 2026-12-17

This file records changes made directly in the Floot project. It is not a substitute for a full source export.

## Booking arrival OTP
- Database fields added to jlj_bookings: arrival_otp_hash, arrival_otp_expires_at, arrival_otp_attempts, arrival_verified_at.
- Employer-only action issues a random 6-digit code and stores only its SHA-256 hash.
- Worker-only action verifies the code, enforces expiry and a five-attempt limit, then records arrival_verified_at and clears the hash.
- Worker start action requires verified arrival.
- Employer receives a code only when requesting it; worker can submit it from the dashboard.

## Nearby job notifications
- On admin job approval, available adult-eligible worker profiles are matched.
- Remote work alerts all eligible available profiles; local work uses approximate coordinates and the smaller of worker/job radius, with area text fallback.
- Matched workers receive JLJ in-app/realtime notifications and push where they have enabled device alerts.

## PWA metadata
- Floot app renders a manifest link and theme metadata.
- static/manifest.json references the uploaded JLJ 192px icon.
- Custom service-worker files are not allowed in this Floot project; full offline support is therefore not represented as complete.

## Important
- Floot and this GitHub static demo remain separate applications.
- Do not publish this static demo as the production backend.
- Latest code still requires final typecheck, authenticated test of OTP and chat attachments, and production deployment review.
- Payment is intentionally excluded and remains inactive.
