# API Documentation

The API runs in the same Vercel project as the website, so its addresses start with
`https://www.vedanshsoft.com`. On your computer, `npm run dev:api` starts it on `http://localhost:5280`
and `npm run dev` passes `/api` on to it. All addresses are in
[frontend/server/router.js](../frontend/server/router.js).

Bodies are JSON and need `Content-Type: application/json`. Choices such as `status` are numbers: the
position in the lists of [frontend/server/enums.js](../frontend/server/enums.js). Errors have a `message`,
or `errors` with a list of messages for each field. While no database is connected, every address answers 503.

## Public Endpoints

### `POST /api/enquiries`

Submit a new inquiry. Rate limited to 5 requests per 10 minutes and 20 per day per IP address.

**Body:**

```json
{
  "fullName": "Jane Doe",
  "mobileNumber": "9876543210",
  "email": "jane@example.com",
  "organizationName": "Sunshine Society",
  "organizationType": "Cooperative Housing Society",
  "city": "Pune",
  "productInterestedIn": 0,
  "preferredContactMethod": 0,
  "message": "Interested in a demo",
  "consentAccepted": true,
  "enquirySource": 1,
  "utmSource": "google",
  "utmMedium": "cpc",
  "utmCampaign": "new-year",
  "privacyPolicyVersion": "2026-12-18",
  "submissionKey": "3f0f6f9e-6d1c-4c54-9a43-0d7f4d8b8b11"
}
```

- `submissionKey` (optional GUID, one per filled-in form): the same key is saved only once, also when
  requests arrive at the same moment; repeats get the first reference number.
- `privacyPolicyVersion` (optional, up to 20 characters): the policy the visitor agreed to.
- `utmSource`, `utmMedium`, `utmCampaign` (optional, up to 100 characters each): the campaign the visitor came from.
- Unknown enum numbers (for example `productInterestedIn: 99`) are rejected with 400.
- The mobile number is stored as `+91XXXXXXXXXX` for Indian numbers (`+<digits>` otherwise), so
  `9876543210`, `+91 9876543210` and `919876543210` count as the same person.
- A repeat of the same mobile and product within 2 minutes returns the first submission's reference
  number with the name from the new request (never the stored name).
- The owner notification and visitor confirmation emails are sent in the background with retries,
  so the response never waits for the mail server.
- The confirmation repeats nothing from the form, and one mailbox gets at most one a day, also when the
  address is written differently (`name+shop@`, or dots in a Gmail address). An address that the mail
  server refuses for good is not tried again.
- After 150 inquiries in a day, emails about new ones wait until the next day, and one email tells the
  owner. The inquiries are saved.

- `productInterestedIn`: 0 = Society Management, 1 = Education Management, 2 = Custom Development, 3 = Other
- `preferredContactMethod`: 0 = Phone, 1 = Email, 2 = WhatsApp (optional)
- `enquirySource`: 0 = Website, 1 = ContactPage, 2 = SocietyPage, 3 = EducationPage, 4 = HomePage, 5 = Other
- `consentAccepted` must be `true` or the request is rejected.
- `mobileNumber` must be a valid Indian mobile (10 digits, optional +91) or a
  valid international number with a `+` country code.

**Response `200`:**

```json
{
  "enquiryReferenceNumber": "VSS-20261015-AKSPQRTUV",
  "submittedAt": "2026-10-15T07:13:39.71Z",
  "fullName": "Jane Doe",
  "productInterestedIn": 0
}
```

**Response `400`:** validation errors, `{ title, errors: { fieldName: [messages] } }`.

**Response `429`:** rate limit exceeded; the `Retry-After` header says how many seconds to wait.

Submitting the same mobile number + product within 2 minutes returns the
existing inquiry's confirmation instead of creating a duplicate record.

### `GET /api/enquiries/confirmation/{referenceNumber}`

Look up a public confirmation by reference number. Returns only the product and
submission date, never the name, mobile, email or message.

## Admin Endpoints (require `Authorization: Bearer <token>`)

### `POST /api/auth/login`

```json
{ "email": "admin@example.com", "password": "..." }
```

Returns `{ token, expiresAt, email, displayName, roles, mustChangePassword }`. Tokens last 60 minutes.
Rate limited to 10 attempts per 15 minutes per IP. Two more limits protect each account, and both answer
`429`:

- After 5 wrong passwords, that IP address waits 15 minutes for this account. Other addresses are not
  affected.
- After 100 attempts in a day from addresses where the account has not signed in during the last 90 days,
  only the addresses where it has can still sign in. A sign-in from one of them, or a password reset by
  another administrator, lifts this for all addresses.

`mustChangePassword` is `true` while the user still has the password that an administrator chose. Until
they replace it, only `me`, `logout` and `change-password` work; every other address answers 403. Such a
password expires after 7 days (401 with a `message`).

### `GET /api/auth/me`

Returns `{ email, displayName, roles, mustChangePassword }` of the signed-in user.

### `POST /api/auth/logout`

Ends this session at once, also for someone who has a copy of its token. The user stays signed in on
other devices. Returns 204. Without a logout a session ends after 60 minutes.

### `POST /api/auth/change-password`

```json
{ "currentPassword": "...", "newPassword": "..." }
```

Changes the signed-in user's password. Returns 200 with a new token in the same shape as login;
every older session of this user ends at once. Returns 400 with field errors
(`currentPassword: ["Incorrect password."]`, or under `newPassword` the password rules or that it is the
same password again). Shares the login rate limit.

### `GET /api/enquiries`

Search/paginate inquiries. Query params: `search`, `product`, `status`,
`source`, `city`, `fromDate`, `toDate`, `page` (default 1), `pageSize` (default 20, max 100).
A `page` after the last one gives the last one.

- `status`: 0 = New, 1 = Contacted, 2 = DemoScheduled, 3 = FollowUpRequired,
  4 = Converted, 5 = Closed, 6 = Qualified, 7 = Proposal, 8 = DemoCompleted
- `source`: same values as `enquirySource` above

### `GET /api/enquiries/{id}`

Full inquiry detail including notes, `version`, `anonymisedAt`, `nextFollowUpDate`, `closedReason`, the `utm*` fields and
`statusHistory` (newest first: `fromStatus`, `toStatus`, `closedReason`, `changedBy`, `changedAt`).

### `PATCH /api/enquiries/{id}/status`

```json
{ "status": 5, "closedReason": 1, "version": 3 }
```

- `closedReason` (only with `status` 5 = Closed): 0 = NotInterested, 1 = Price, 2 = Timing,
  3 = ChoseAnotherProduct, 4 = NoResponse, 5 = Other. It is cleared for any other status.
- `version` (optional): the `version` you loaded. If someone else changed the inquiry since, the answer
  is 409 with a `message` and nothing is saved.
- Every change of status or closing reason adds a `statusHistory` entry with the admin's email.

### `PUT /api/enquiries/{id}/follow-up`

```json
{ "nextFollowUpDate": "2026-11-01", "version": 3 }
```

Sets the follow-up date (a calendar date in India). `null` clears it. `version` works as above.

### `POST /api/enquiries/{id}/anonymise`

Requires the `Admin` role. Permanently removes the personal details and notes and returns the
inquiry. See [DATABASE.md](DATABASE.md#data-retention).

### `POST /api/enquiries/{id}/notes`

```json
{ "note": "Called customer, scheduling demo for Friday." }
```

### `GET /api/admin/dashboard-summary`

Returns total/new counts, follow-up counts (`followUpsDueToday`,
`overdueFollowUps`), breakdowns by product/status/source, and the 10 most
recent inquiries.

### `GET /api/admin/enquiries/export`

CSV export of all inquiries. Requires the `Admin` role specifically (not `Staff`). Columns:
`Reference, FullName, Mobile, Email, Organization, City, Product, Status, CreatedAt, ClosedReason,
UtmSource, UtmMedium, UtmCampaign`. A text that a spreadsheet could run as a formula gets an apostrophe in
front; mobile numbers start with a tab, which nobody sees, so the `+` stays.

### `/api/admin/users`

Requires the `Admin` role. Admins cannot disable or reset their own account here.

| Request | Body | Effect |
|---|---|---|
| `GET /api/admin/users` | | `id`, `email`, `displayName`, `roles`, `createdAt`, `disabledAt` and `temporaryPasswordUntil` (while they have not replaced a password from an administrator) of every user, and how many different contacts they have seen: `contactsToday`, `contactsBusiestDay` and `busiestDay` (last 90 days) |
| `POST /api/admin/users` | `email`, `displayName`, `role` (`Admin` or `Staff`), `password` | Adds a user, who must choose their own password at the first sign-in |
| `POST /api/admin/users/{id}/disable` | | The user is signed out at once and cannot sign in. After an `Admin`, first passwords that nobody has replaced yet stop working too |
| `POST /api/admin/users/{id}/enable` | | The user can sign in again |
| `POST /api/admin/users/{id}/reset-password` | `newPassword` | Sets a password that the user must replace at the next sign-in, and ends their sessions |

## Work that is due

`GET /api/jobs` sends emails that failed earlier and removes old personal details, then returns
`{ ok: true }`. Called by the Uptime workflow and once a day by Vercel. Limited to 20 calls per 10 minutes
per IP address.

## Health Check

`GET /api/health` — unauthenticated, returns `{ status, timestampUtc }`: 200 `healthy` when the
database answers, 503 `unhealthy` when it does not. Use
this for uptime monitoring (see [DEPLOYMENT.md](DEPLOYMENT.md)).
