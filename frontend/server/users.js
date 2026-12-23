// @ts-check
import { randomUUID } from "node:crypto";
import { newStamp, normalized, setPassword, temporaryPasswordEnd } from "./auth.js";
import { isDuplicate, query, time } from "./db.js";
import { todayInIndia } from "./enquiries.js";
import { badRequest, invalid, notFound } from "./http.js";
import { hashPassword, passwordProblems } from "./passwords.js";

export async function listUsers() {
  const rows = await query(
    `WITH seen AS (
       SELECT UserId, ViewedOn, COUNT(*) AS Contacts,
         ROW_NUMBER() OVER (PARTITION BY UserId ORDER BY COUNT(*) DESC, ViewedOn DESC) AS Place
       FROM ContactViews GROUP BY UserId, ViewedOn)
     SELECT TOP (200) u.Id AS id, u.Email AS email, u.DisplayName AS displayName, u.CreatedAt AS createdAt, u.DisabledAt AS disabledAt,
       u.TemporaryPasswordUntil AS temporaryPasswordUntil,
       (SELECT STRING_AGG(r.Name, ',') FROM AspNetUserRoles ur JOIN AspNetRoles r ON r.Id = ur.RoleId WHERE ur.UserId = u.Id) AS roles,
       ISNULL(today.Contacts, 0) AS contactsToday, busiest.Contacts AS contactsBusiestDay, busiest.ViewedOn AS busiestDay
     FROM AspNetUsers u
     LEFT JOIN seen today ON today.UserId = u.Id AND today.ViewedOn = CAST(@today AS date)
     LEFT JOIN seen busiest ON busiest.UserId = u.Id AND busiest.Place = 1
     ORDER BY u.Email;`,
    { today: todayInIndia() }
  );
  return rows.map((row) => ({ ...row, roles: row.roles ? row.roles.split(",") : [] }));
}

/**
 * Adds a user, who must replace this password at the first sign-in.
 * @param {{ email: string, displayName: string, role: string, password: string }} user
 */
export async function createUser({ email, displayName, role, password }) {
  const problems = passwordProblems(password, email);
  if (problems.length) throw invalid({ password: problems });
  const user = { id: randomUUID(), email, displayName, roles: [role], createdAt: new Date(), disabledAt: null, temporaryPasswordUntil: temporaryPasswordEnd() };
  try {
    await query(
      `SET XACT_ABORT ON;
       BEGIN TRANSACTION;
       INSERT INTO AspNetRoles (Id, Name, NormalizedName, ConcurrencyStamp)
       SELECT @roleId, @role, UPPER(@role), @concurrency
       WHERE NOT EXISTS (SELECT 1 FROM AspNetRoles WITH (UPDLOCK, HOLDLOCK) WHERE NormalizedName = UPPER(@role));
       INSERT INTO AspNetUsers (Id, UserName, NormalizedUserName, Email, NormalizedEmail, EmailConfirmed, PasswordHash, SecurityStamp,
         ConcurrencyStamp, PhoneNumberConfirmed, TwoFactorEnabled, LockoutEnabled, AccessFailedCount, DisplayName, CreatedAt, TemporaryPasswordUntil)
       VALUES (@id, @email, @normalized, @email, @normalized, 1, @hash, @stamp, @concurrency, 0, 0, 1, 0, @displayName, @createdAt, @until);
       INSERT INTO AspNetUserRoles (UserId, RoleId) SELECT @id, Id FROM AspNetRoles WHERE NormalizedName = UPPER(@role);
       COMMIT TRANSACTION;`,
      {
        id: user.id,
        email,
        normalized: normalized(email),
        hash: await hashPassword(password),
        stamp: newStamp(),
        concurrency: randomUUID(),
        displayName,
        createdAt: user.createdAt,
        until: user.temporaryPasswordUntil,
        role,
        roleId: randomUUID(),
      }
    );
  } catch (error) {
    if (isDuplicate(error)) throw invalid({ email: [`${email} already has an account.`] });
    throw error;
  }
  return user;
}

/** @param {string} id @param {boolean} disabled @param {string} adminId */
export async function setDisabled(id, disabled, adminId) {
  if (id === adminId) throw badRequest("You cannot disable your own account.");
  const [row] = await query(
    "UPDATE AspNetUsers SET DisabledAt = @disabledAt, SecurityStamp = @stamp, ConcurrencyStamp = @concurrency OUTPUT inserted.Id WHERE Id = @id;",
    { id, disabledAt: time(disabled ? new Date() : null), stamp: newStamp(), concurrency: randomUUID() }
  );
  if (!row) throw notFound();
  if (disabled) {
    // A former administrator may know first passwords that nobody has replaced yet, so those stop at once.
    await query(
      `UPDATE AspNetUsers SET TemporaryPasswordUntil = @now
       WHERE TemporaryPasswordUntil > @now AND EXISTS (
         SELECT 1 FROM AspNetUserRoles ur JOIN AspNetRoles r ON r.Id = ur.RoleId WHERE ur.UserId = @id AND r.NormalizedName = N'ADMIN');`,
      { id, now: new Date() }
    );
  }
  console.info(`User ${id} was ${disabled ? "disabled" : "enabled"} by ${adminId}.`);
}

/**
 * Gives a user a password that they must replace at the next sign-in.
 * @param {string} id
 * @param {string} newPassword
 * @param {string} adminId
 */
export async function resetPassword(id, newPassword, adminId) {
  if (id === adminId) throw badRequest("Use Change Password for your own account.");
  const [user] = await query("SELECT Id AS id, Email AS email FROM AspNetUsers WHERE Id = @id;", { id });
  if (!user) throw notFound();
  await setPassword(/** @type {any} */ (user), newPassword, temporaryPasswordEnd());
  console.info(`The password of user ${id} was reset by ${adminId}.`);
}
