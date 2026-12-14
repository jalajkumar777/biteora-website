# JLJ free-tier deployment notes (not yet deployed)

## Cloudflare Pages
1. An eligible adult/guardian should create or use the Cloudflare account and review the current plan and terms.
2. Create a Pages project and connect this GitHub repository.
3. Select branch: `jlj-marketplace-progress`.
4. Set the project root/build output directory to `jlj-work-network`; this is a static site, so leave the build command empty.
5. Deploy only after checking the preview. Cloudflare account connection, domain selection and deployment approval must be done by the account owner.
6. Do not point a public domain at this prototype until the adult-only service, privacy notice, moderation, backend and support controls are ready.

## Supabase schema (not connected)
- Create a Supabase project only after reviewing its current free-tier limits and inactivity/pause rules.
- Open SQL Editor and review `supabase/schema.sql` before running it.
- The schema enables row-level security and deliberately keeps profiles private. Profile updates are disabled in this initial version to prevent self-editing the adult-eligibility flag.
- The schema is an initial draft; it has no production auth UI, email verification, moderation, chat, storage buckets, or audited application-status workflow.
- Never put the Supabase service-role key in browser code. Only a publishable/anon key may be used client-side, with RLS verified first.
- Do not store Aadhaar/PAN images, bank credentials, OTPs, or precise residential addresses.

## Important
This repository branch is a development preview only. No Cloudflare or Supabase account has been connected by this change, no domain has been deployed, and no public hiring service is live. All provider free limits and terms must be rechecked at setup time.
