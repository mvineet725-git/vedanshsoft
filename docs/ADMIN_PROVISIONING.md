# Admin Account Provisioning

> The website hides the `/admin` pages unless it is built with `VITE_ENABLE_ADMIN=true`. Set that in
> Vercel once the database is connected, then redeploy.

There is no public registration page and no default password.

## The first administrator

`npm run db:migrate` makes it on your own computer, after the tables. In `frontend/.env.local` set
`SQLSERVER_CONNECTION`, `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD`, then:

```bash
cd frontend
npm run db:migrate
```

1. Sign in at `/admin/login` within 7 days. You are asked to choose your own password first.
2. Remove both `ADMIN_SEED_` lines from `.env.local`.

An account that already exists is never changed, so running it again is safe.

## Password rules

At least 10 characters with a capital letter, a small letter, a digit and a symbol, and without what others
try first: "password", "12345", the company or product name, or the name in the email address.

After five wrong passwords that place must wait 15 minutes. If many places together guess more than 100
times in a day, only places where the account signed in before still work. Sign in at one of them, or ask
another Admin to reset the password, and it works everywhere again.

## Adding and removing people

An Admin does this under **Users** in the dashboard:

- **Add a user** with a first password and a role. `Staff` can view and update inquiries; `Admin` can
  also export, remove personal details and manage users. The first password works for 7 days, and they
  must choose their own when they sign in, so nobody else knows it.
- **Reset password** for someone who forgot it. The new one is a first password again.
- **Disable** someone who leaves. They are signed out at once. If it was an Admin, first passwords that
  nobody has replaced yet stop working too, because that Admin may know them: reset those once more.

**Contacts seen** shows how many different contacts each person has opened today, and on their busiest day of
the last 90 days. A number far above their normal work can mean that someone is copying the list. Tell your
staff that this is recorded.

If the only Admin cannot sign in any more, run `npm run db:migrate` with a **new** `ADMIN_SEED_EMAIL` and an
`ADMIN_SEED_PASSWORD`, sign in, reset the old account, then remove both lines.
