# expo2027osaka-booking Worker

## CloudPRNT and exit staff

- Endpoints: `POST`, `GET`, `DELETE /cloudprnt`; `/staff/exit`; `/api/staff/exit/*`.
- Worker secrets: `STAFF_ACCESS_KEY`, `CLOUDPRNT_BASIC_AUTH_PASSWORD`.
- Printer setup: server URL `/cloudprnt`, Basic user `printer`, polling every 5 seconds.

Reservation API for the AI博覧会 Osaka 2027 interview booking page (`/expo2027osaka/book/`).
The page is built only when the flag `expo2027BookingCommittedValue` in `v2/expo2027-booking-flag.mjs` is on (or `EXPO2027_BOOKING_ENABLED=1` is set at build time). The flag is committed as off. Deploy the Worker before turning the flag on, because the page calls this API.

## GitHub repository secrets (names only)

The manual workflow `.github/workflows/expo2027-booking-worker-deploy.yml` (`workflow_dispatch` only) reads these repository secrets by name:

- `CLOUDFLARE_API_TOKEN`: Cloudflare API token that can edit Workers and Durable Objects on the account.
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare account ID.

Create them in the repository settings. Never write their values into a file or a comment.

## Worker secrets (set with `wrangler secret put`)

Set each name below on the deployed Worker. Do not put values in `wrangler.jsonc`.

- `TICKET_SIGNING_KEY`: HMAC key for ticket codes and the company and domain keys.
- `INTERVIEW_HOST_CALENDAR_IDS`: calendar IDs whose busy times are checked (comma separated).
- `INTERVIEW_EVENT_CALENDAR_ID`: calendar that holds the created interview events.
- `INTERVIEW_HOST_EMAILS`: host email addresses invited as guests.
- `HOURLY_METRICS_READ_KEY`: read key for `GET /api/expo-reservations/hourly-metrics`, sent in the `X-Metrics-Key` header. While unset, that route answers `503 {"error":"not-configured"}`.
- `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`: OAuth credentials for the Google Calendar API.
- `EXPO2027_BOOKING_CORS_ALLOWED_ORIGINS`: GitHub Actions repository variable containing a comma-separated list of allowed origins, including `https://uminoseisaku.com` and every other origin that reads the reservation counts.
- `GOOGLE_OAUTH_TOKEN_ENDPOINT` and `GOOGLE_CALENDAR_API_BASE` (optional): override only for tests.

If any of the three `INTERVIEW_*` values is missing, the Worker answers `503 {"error":"not-configured"}` and does not serve bookings.

```sh
cd workers/expo2027osaka-booking
npx wrangler secret put TICKET_SIGNING_KEY
npx wrangler secret put INTERVIEW_HOST_CALENDAR_IDS
npx wrangler secret put INTERVIEW_EVENT_CALENDAR_ID
npx wrangler secret put INTERVIEW_HOST_EMAILS
npx wrangler secret put GOOGLE_OAUTH_CLIENT_ID
npx wrangler secret put GOOGLE_OAUTH_CLIENT_SECRET
npx wrangler secret put GOOGLE_OAUTH_REFRESH_TOKEN
npx wrangler secret list
```

Each `secret put` prompts for the value on standard input. Do not pass the value as a command argument.

## Deploy

Run the workflow manually from the Actions tab (`expo2027-booking-worker-deploy`, Run workflow). Or deploy from a machine that holds the Cloudflare credentials:

The workflow passes `EXPO2027_BOOKING_CORS_ALLOWED_ORIGINS` with `wrangler deploy --var "CORS_ALLOWED_ORIGINS:$CORS_ALLOWED_ORIGINS"` and refuses to deploy when the variable is empty.

```sh
cd workers/expo2027osaka-booking
npx wrangler deploy
```

## Verify

```sh
curl -sS -o /dev/null -w '%{http_code}\n' https://expo2027osaka-booking.web-proxy-script.workers.dev/api/interview-slots
```

Expect `200` once the secrets are set, or `503` if a secret is missing. A `200` response returns JSON with the slot list.

## Roll back

List the deployed versions, then roll back to the previous one:

```sh
cd workers/expo2027osaka-booking
npx wrangler deployments list
npx wrangler rollback <previous-version-id>
```

Secrets are not part of a version rollback. Restore a changed secret with `wrangler secret put` if needed.
