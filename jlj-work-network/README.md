# JLJ Work Network — front-end prototype

This folder is separate from the existing restaurant site.

## Included
- Responsive mobile-first homepage
- Sample local/remote job cards and search filters
- Job draft form (browser localStorage only)
- Worker, employer and admin preview tabs
- Adult-only intended use messaging and safety notices
- PWA manifest and service worker

## Important limitations
This is a static prototype, not a production employment marketplace. Drafts stay in the current browser only. There is no real authentication, server database, cross-device sync, verified admin role, messaging, file upload, payment checkout, payment webhook, refund process, or dispute/support workflow. No money is charged and no real job is published. Never treat the admin preview as a secure admin panel.

Before public hiring: implement a trusted backend and server-side authorization; age and employment-law safeguards; employer verification; moderation/reporting; privacy and retention controls; audit logs; secure payment-provider checkout and webhook verification; terms, refund and dispute policies; and end-to-end security tests. A payment provider account and compliance checks must be handled by an eligible adult/guardian.