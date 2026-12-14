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
