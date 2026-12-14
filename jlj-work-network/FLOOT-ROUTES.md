# JLJ Floot backend route inventory

These routes belong to the Floot React app. The static GitHub prototype under `jlj-work-network/` is a separate code backup and is not automatically deployed to Floot.

| Route | Method | Purpose |
|---|---|---|
| `/_api/jobs` | GET | Public approved, paid work listings |
| `/_api/jobs` | POST | Create an employer job post; starts unpaid and private |
| `/_api/jobs/mine` | GET | Employer's own job posts |
| `/_api/applications` | POST | Apply to an approved, paid open job |
| `/_api/applications/mine` | GET | Worker's own applications |
| `/_api/employer/applications` | GET | Applicants for the signed-in employer's jobs |
| `/_api/bookings` | GET | Deal IDs for the signed-in booking participant |
| `/_api/bookings` | POST | Accept application, start, finish, confirm, cancel or dispute a booking |
| `/_api/messages` | GET/POST | Text chat restricted to the two booking participants |
| `/_api/support` | GET/POST | Create and list the signed-in user's support tickets |
| `/_api/admin/overview` | GET | Restricted platform overview |
| `/_api/admin/review` | POST | Job moderation; adult eligibility approval is intentionally blocked |

## Workflow rules

- Employer acceptance creates a unique Deal ID and marks the application accepted.
- A worker becomes Busy after a booking is accepted and Available after cancellation or employer-confirmed completion.
- Multiple-worker job posts remain open until the requested number of bookings is reached.
- Worker marks work finished; employer confirms completion. Disputes are recorded for support review.
- Chat is available only to the employer and worker attached to that booking.
- Support tickets are private to their creator in the user-facing endpoint.
- No OTP, masked calling, live GPS, file attachments, push delivery, payment collection, escrow, or worker payout is implemented by these routes yet.
- Booking and chat records do not transfer money. Payment provider integration and legal review remain separate launch gates.

| `/_api/worker-profile` | GET/POST | Read/update skills, preferred area, search radius and availability |
| `/_api/notifications` | GET/POST | List the signed-in user's notifications and mark them read |
| `/_api/push-subscription` | POST | Save/delete the signed-in user's web/native push subscription |
| `/_api/_realtime/token` | POST | Grant only the signed-in user's own channel and their active booking rooms |

## Realtime and push

- Booking chat messages are persisted in Postgres, then published to the booking-specific realtime room. The realtime token grants only rooms belonging to the signed-in user; there is no global room wildcard.
- Notifications are stored per user and delivered to that user's private realtime channel. Optional device alerts use Floot's push service and the subscription is stored server-side as JSON.
- Push is opt-in. Chat push is intentionally withheld until a per-thread last-read suppression check is implemented; in-app chat remains realtime.
- The push service has been provisioned, but actual delivery still requires a verified adult account, browser/device permission and a published HTTPS origin.

| `/_api/reviews` | GET/POST | Submit a review for a completed booking; public view shows moderated reviews only |

The Floot UI also has a separate Wallet page. It shows agreed work values for completed/active Deals, not a bank balance. Actual collection, refunds and worker payouts remain inactive until adult/guardian-led business verification and payment-provider approval.

| `/_api/jobs` | GET/POST | Read approved listings with optional radius filtering and create posts with approximate location pins |
| `/_api/worker-profile` | GET/POST | Store worker's preferred area, skills, radius, availability and rounded approximate coordinates |

Location permissions are requested only after the user presses a location button. Coordinates are rounded to two decimal places before storage; public job pages show only approximate map pins, not a private home address.
