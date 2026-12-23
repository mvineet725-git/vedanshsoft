# Production Environment Variables

A reference, not a secrets file: no real values appear here. Everything is set in Vercel (Project >
Settings > Environment Variables, Production only) and takes effect after a **redeploy**. For your own
computer, copy [frontend/.env.example](frontend/.env.example) to `.env.local`, which Git ignores.

## API and database (`frontend/api/backend.js`)

| Variable | Purpose | Mandatory? |
|---|---|---|
| `SQLSERVER_CONNECTION` | Address and login of the database, for example `Server=db.example.com,1433;Database=vsite;User Id=vsite_app;Password=...;Encrypt=true`. In Vercel use the login with only read and write rights; for `npm run db:migrate` on your computer use the owner login. | Yes, to save inquiries. Without it the API answers 503 and the form emails the inquiry instead |
| `JWT_SECRET` | Signs the sessions of the admin area. At least 32 random characters, different from the one on your computer. Changing it signs everybody out. | Yes, with the database |
| `RETENTION_MONTHS` | Removes the personal details of inquiries that have been closed for this many months. | No (default: off) |
| `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` | The first administrator, made by `npm run db:migrate`. **Only on your computer, never in Vercel**, and removed after the first sign-in. | Only once |

The API sends its emails with the Gmail settings further down.

## Frontend

| Variable | Purpose | Mandatory? | Where to configure |
|---|---|---|---|
| `VITE_ENQUIRY_API` | Set to `true` to save inquiries in the database and show a reference number. It also changes the privacy policy text about storage. If the API does not answer, the form uses `/api/inquiry` instead. Baked in at build time. | No — set it only once the database is connected | Vercel project environment variables (Production), or `.env.local` for local work |
| `VITE_ENABLE_ADMIN` | Set to `true` to make the `/admin` inquiry dashboard part of the website. Off by default, so its code is not published and `/admin/*` shows the 404 page while no database is connected. Baked in at build time. | No — set it only once the database is connected | Vercel project environment variables, or `.env.local` for local work |
| `VITE_ENABLE_ANALYTICS` | Set to `true` to turn on Vercel Web Analytics (page views plus the custom events listed in `docs/ANALYTICS.md`). Enable Web Analytics for the Vercel project **first**, otherwise the script request fails. Baked in at build time, so redeploy after changing it. | No — set it once Web Analytics is enabled | Vercel project environment variables (Production) |

## Email (`frontend/api/inquiry.js` and the API)

Server-side only: these are read by the functions at request time and never reach the browser. Redeploy after changing them.

| Variable | Purpose | Mandatory? | Where to configure |
|---|---|---|---|
| `GMAIL_APP_PASSWORD` | A Google **App Password** (16 letters) for the sending Gmail account (needs 2-Step Verification on that account; never the account's login password). Without it the function answers `503 not_configured` and sends nothing, and the inquiry form still opens WhatsApp as before. | Yes, to receive emailed inquiry copies | Vercel project environment variables (Production), marked **Sensitive**. Never commit it, paste it in chat, or share it |
| `GMAIL_USER` | The Gmail account that sends the copies. | No (defaults to `vedanshsoft@gmail.com`) | Vercel project environment variables, if overriding |
| `INQUIRY_NOTIFY_TO` | The inbox that receives the copies. | No (defaults to `GMAIL_USER`) | Vercel project environment variables, if overriding |
| `SMTP_HOST` / `SMTP_PORT` | Mail server override, for testing against another server only. | No (defaults to `smtp.gmail.com` / `465`) | Leave unset in production |

## What must never appear in a committed file

`SQLSERVER_CONNECTION`, `JWT_SECRET`, `ADMIN_SEED_PASSWORD`, `GMAIL_APP_PASSWORD`. They belong only in
Vercel's settings (marked Sensitive) and in `.env.local` on your own computer.
