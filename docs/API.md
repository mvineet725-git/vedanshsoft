# API Documentation

Base URL (development): `http://localhost:5280`

Interactive Swagger UI is available at `/swagger` when running in the
Development environment.

All request/response bodies are JSON. Enum fields (`productInterestedIn`,
`status`, etc.) are serialized as integers matching the C# enum order — see
[backend/VedanshSoftware.Api/Models/ContactEnquiry.cs](../backend/VedanshSoftware.Api/Models/ContactEnquiry.cs).

## Public Endpoints

### `POST /api/enquiries`

Submit a new inquiry. Rate limited to 5 requests per 10 minutes per IP address.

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
  "utmCampaign": "new-year"
}
```

- `utmSource`, `utmMedium`, `utmCampaign` (optional, up to 100 characters each): the campaign the visitor came from.
- Unknown enum numbers (for example `productInterestedIn: 99`) are rejected with 400.
- The mobile number is stored as `+91XXXXXXXXXX` for Indian numbers (`+<digits>` otherwise), so
  `9876543210`, `+91 9876543210` and `919876543210` count as the same person.
- A repeat of the same mobile and product within 2 minutes returns the first submission's reference
  number with the name from the new request (never the stored name).
- The owner notification and visitor confirmation emails are sent in the background with retries,
  so the response never waits for the mail server.

- `productInterestedIn`: 0 = Society Management, 1 = Education Management, 2 = Custom Development, 3 = Other
- `preferredContactMethod`: 0 = Phone, 1 = Email, 2 = WhatsApp (optional)
- `enquirySource`: 0 = Website, 1 = ContactPage, 2 = SocietyPage, 3 = EducationPage, 4 = HomePage, 5 = Other
- `consentAccepted` must be `true` or the request is rejected.
- `mobileNumber` must be a valid Indian mobile (10 digits, optional +91) or a
  valid international number with a `+` country code.

**Response `200`:**

```json
{
  "enquiryReferenceNumber": "VSS-20261015-AKSP",
  "submittedAt": "2026-10-15T07:13:39.71Z",
  "fullName": "Jane Doe",
  "productInterestedIn": 0
}
```

**Response `400`:** validation errors in the standard ASP.NET Core
`ValidationProblemDetails` shape (`errors: { fieldName: [messages] }`).

**Response `429`:** rate limit exceeded.

Submitting the same mobile number + product within 2 minutes returns the
existing inquiry's confirmation instead of creating a duplicate record.

### `GET /api/enquiries/confirmation/{referenceNumber}`

Look up a public confirmation by reference number. Returns only non-sensitive
summary fields (name, product, submission date) — never mobile/email/message.

## Admin Endpoints (require `Authorization: Bearer <token>`)

### `POST /api/auth/login`

```json
{ "email": "admin@example.com", "password": "..." }
```

Returns `{ token, expiresAt, email, displayName, roles }`. Tokens last 60 minutes
by default (`Jwt:ExpiryMinutes`). Rate limited to
10 attempts per 15 minutes per IP. Account lockout after 5 failed attempts
(15 minutes) is enforced by ASP.NET Identity independent of the rate limiter.

### `GET /api/auth/me`

Returns the current authenticated user's email and roles.

### `POST /api/auth/change-password`

```json
{ "currentPassword": "...", "newPassword": "..." }
```

Changes the signed-in user's password. Returns 204 on success, or 400 with field errors
(`CurrentPassword: ["Incorrect password."]`, or the password rules). Shares the login rate limit.

### `GET /api/enquiries`

Search/paginate inquiries. Query params: `search`, `product`, `status`,
`source`, `city`, `fromDate`, `toDate`, `page` (default 1), `pageSize` (default 20, max 100).

- `status`: 0 = New, 1 = Contacted, 2 = DemoScheduled, 3 = FollowUpRequired,
  4 = Converted, 5 = Closed, 6 = Qualified, 7 = Proposal, 8 = DemoCompleted
- `source`: same values as `enquirySource` above

### `GET /api/enquiries/{id}`

Full inquiry detail including notes, `nextFollowUpDate`, `closedReason`, the `utm*` fields and
`statusHistory` (newest first: `fromStatus`, `toStatus`, `closedReason`, `changedBy`, `changedAt`).

### `PATCH /api/enquiries/{id}/status`

```json
{ "status": 5, "closedReason": 1, "assignedTo": "sales-team@example.com", "nextFollowUpDate": "2026-11-01T00:00:00Z" }
```

- `closedReason` (only with `status` 5 = Closed): 0 = NotInterested, 1 = Price, 2 = Timing,
  3 = ChoseAnotherProduct, 4 = NoResponse, 5 = Other. It is cleared for any other status, so send
  the current value back when only changing the follow-up date.
- Every change of status or closing reason adds a `statusHistory` entry with the admin's email.

`nextFollowUpDate` is only updated when a value is supplied; omitting it
leaves the existing follow-up date unchanged (it cannot currently be cleared
via this endpoint — pick a new date instead).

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
UtmSource, UtmMedium, UtmCampaign`.

## Health Check

`GET /api/health` — unauthenticated, returns `{ status, timestampUtc }`: 200 `healthy` when the
database answers, 503 `unhealthy` when it does not. Use
this for uptime monitoring (see [DEPLOYMENT.md](DEPLOYMENT.md)).
