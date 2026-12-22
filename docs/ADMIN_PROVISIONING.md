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

1. Sign in at `/admin/login` and change the password under **Change Password**.
2. Remove both `ADMIN_SEED_` lines from `.env.local`.

An account that already exists is never changed, so running it again is safe.

## Password rules

At least 10 characters with a capital letter, a small letter, a digit and a symbol. After five wrong
passwords that place must wait 15 minutes; the account still works from anywhere else.

## Adding and removing people

An Admin does this under **Users** in the dashboard:

- **Add a user** with a first password and a role. `Staff` can view and update inquiries; `Admin` can
  also export, remove personal details and manage users. Ask them to change the password.
- **Reset password** for someone who forgot it.
- **Disable** someone who leaves. They are signed out at once.

**Contacts seen** shows how many different contacts each person has opened today, and on their busiest day of
the last 90 days. A number far above their normal work can mean that someone is copying the list. Tell your
staff that this is recorded.

If the only Admin cannot sign in any more, run `npm run db:migrate` with a **new** `ADMIN_SEED_EMAIL` and an
`ADMIN_SEED_PASSWORD`, sign in, reset the old account, then remove both lines.
