// @ts-check
import { createHash, randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { query, time } from "./db.js";
import { HttpError, invalid } from "./http.js";
import { hashPassword, passwordProblems, verifyPassword } from "./passwords.js";
import { countUse, forgetUses, isCounted, keyOf, limitFor } from "./rateLimit.js";

const ISSUER = "VedanshSoftwareServices";
const AUDIENCE = "VedanshSoftwareServicesAdmin";
const SESSION_MINUTES = 60;
const TEMPORARY_PASSWORD_DAYS = 7;

/** @typedef {{ id: string, email: string, displayName: string | null, roles: string[], securityStamp: string | null, disabledAt: Date | null, temporaryPasswordUntil: Date | null, sessionId?: string }} User */

const USER_COLUMNS = `u.Id AS id, u.Email AS email, u.DisplayName AS displayName, u.SecurityStamp AS securityStamp, u.DisabledAt AS disabledAt,
  u.TemporaryPasswordUntil AS temporaryPasswordUntil,
  (SELECT STRING_AGG(r.Name, ',') FROM AspNetUserRoles ur JOIN AspNetRoles r ON r.Id = ur.RoleId WHERE ur.UserId = u.Id) AS roles`;

const toUser = (/** @type {any} */ row) => /** @type {User} */ ({ ...row, roles: row.roles ? row.roles.split(",") : [] });

/** Emails are compared in capitals, the way the user table stores them for searching. */
export const normalized = (/** @type {string} */ email) => email.trim().toUpperCase();
/** A new value ends every session of the user. */
export const newStamp = () => randomUUID().replaceAll("-", "").toUpperCase();
/** Until when a password works that an administrator chose. */
export const temporaryPasswordEnd = () => new Date(Date.now() + TEMPORARY_PASSWORD_DAYS * 24 * 60 * 60_000);
const isOver = (/** @type {Date | null} */ until) => until !== null && until <= new Date();

export function isSignInConfigured() {
  return Buffer.byteLength(process.env.JWT_SECRET ?? "") >= 32;
}

function secret() {
  if (!isSignInConfigured()) throw new Error("JWT_SECRET is not set, or is shorter than 32 characters.");
  return new TextEncoder().encode(process.env.JWT_SECRET);
}

// The token holds a hash of the stamp, never the stamp itself.
const stampHash = (/** @type {User} */ user) => createHash("sha256").update(user.securityStamp ?? "").digest("hex");

async function session(/** @type {User} */ user) {
  const expiresAt = new Date(Date.now() + SESSION_MINUTES * 60_000);
  const token = await new SignJWT({ stamp: stampHash(user) })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(randomUUID())
    .setSubject(user.id)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setExpirationTime(expiresAt)
    .sign(secret());
  return { token, expiresAt, ...publicUser(user) };
}

export const publicUser = (/** @type {User} */ user) => ({
  email: user.email,
  displayName: user.displayName,
  roles: user.roles,
  mustChangePassword: Boolean(user.temporaryPasswordUntil),
});

/**
 * The signed-in user of this request.
 * @param {Request} request
 * @param {string} [role] The role the user must have.
 */
export async function requireUser(request, role) {
  const user = await requireSession(request);
  // An administrator knows this password too, so it only serves to choose another one.
  if (user.temporaryPasswordUntil) throw new HttpError(403, { message: "Choose your own password first." });
  if (role && !user.roles.includes(role)) throw new HttpError(403, { message: "Your account may not do this." });
  return user;
}

/**
 * The same, also for someone who must choose their own password first. Reads the user each time, so a
 * disabled account, a changed password or a removed role takes effect at once.
 */
export async function requireSession(/** @type {Request} */ request) {
  const token = /^Bearer (.+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  const signInAgain = new HttpError(401, { message: "Please sign in again." }, { "WWW-Authenticate": "Bearer" });
  if (!token) throw signInAgain;
  const key = secret();
  let claims;
  try {
    claims = (await jwtVerify(token, key, { issuer: ISSUER, audience: AUDIENCE, algorithms: ["HS256"], requiredClaims: ["jti"] })).payload;
  } catch {
    throw signInAgain;
  }
  // A session that was ended with Log Out stays ended, also for a copy of its token.
  const [row] = await query(
    `SELECT ${USER_COLUMNS} FROM AspNetUsers u
     WHERE u.Id = @id AND NOT EXISTS (SELECT 1 FROM RateLimits WHERE LimitKey = CAST(@session AS char(64)) AND ExpiresAt > @now);`,
    { id: claims.sub ?? "", session: keyOf("endedSession", String(claims.jti)), now: new Date() }
  );
  const user = row && toUser(row);
  if (!user || user.disabledAt || claims.stamp !== stampHash(user) || isOver(user.temporaryPasswordUntil)) throw signInAgain;
  return { ...user, sessionId: claims.jti };
}

/** Ends the session of this request. The user stays signed in on other devices. */
export async function signOut(/** @type {User} */ user) {
  await countUse("endedSession", String(user.sessionId));
}

/**
 * Only the address that keeps guessing has to wait. Guesses from many addresses together have a limit
 * too, except where the account signed in before. Signing in there, or a new password, lifts that limit.
 * @param {{ email: string, password: string }} credentials
 * @param {string} address where the request comes from
 */
export async function signIn({ email, password }, address) {
  // Counted before the password is checked, so guesses sent at the same moment count too.
  const account = normalized(email);
  const here = `${account}|${address}`;
  await limitFor("password", here);
  if (!(await isCounted("knownAddress", here))) await limitFor("passwordElsewhere", account);

  // Compared exactly as well: for SQL Server some different letters are the same, such as a full-width A
  // and A, so other spellings of an email would find the account but have counts of their own.
  const [row] = await query(
    `SELECT ${USER_COLUMNS}, u.PasswordHash AS passwordHash FROM AspNetUsers u
     WHERE u.NormalizedUserName = @account AND u.NormalizedUserName = @account COLLATE Latin1_General_BIN2;`,
    { account }
  );
  const correct = await verifyPassword(password, row?.passwordHash);
  if (!row || !correct || row.disabledAt) {
    if (row) console.warn(`Sign-in refused for user ${row.id}: ${correct ? "disabled" : "wrong password"}.`);
    // One answer after the same work for every failure, so nobody can find out which accounts exist.
    throw new HttpError(401, { message: "Invalid email or password." });
  }
  if (isOver(row.temporaryPasswordUntil)) throw new HttpError(401, { message: "This first password has expired. Ask an administrator for a new one." });
  await forgetUses("password", here);
  await forgetUses("passwordElsewhere", account);
  await countUse("knownAddress", here);
  return session(toUser(row));
}

/**
 * Changes the user's own password. Every session of the user ends, so the answer holds a new one.
 * @param {User} user
 * @param {{ currentPassword: string, newPassword: string }} change
 */
export async function changePassword(user, { currentPassword, newPassword }) {
  const [row] = await query("SELECT PasswordHash AS passwordHash FROM AspNetUsers WHERE Id = @id;", { id: user.id });
  if (!(await verifyPassword(currentPassword, row?.passwordHash))) throw invalid({ currentPassword: ["Incorrect password."] });
  if (newPassword === currentPassword) throw invalid({ newPassword: ["The new password must be different from the current one."] });
  const securityStamp = await setPassword(user, newPassword);
  console.info(`User ${user.id} changed their password.`);
  return session({ ...user, securityStamp, temporaryPasswordUntil: null });
}

/**
 * Saves a new password, unlocks the account and ends every session of the user.
 * @param {{ id: string, email: string }} user
 * @param {string} newPassword
 * @param {Date | null} [until] Only for a password that an administrator chose: how long it works.
 */
export async function setPassword({ id, email }, newPassword, until = null) {
  const problems = passwordProblems(newPassword, email);
  if (problems.length) throw invalid({ newPassword: problems });
  const stamp = newStamp();
  await query(
    `UPDATE AspNetUsers SET PasswordHash = @hash, SecurityStamp = @stamp, ConcurrencyStamp = @concurrency, TemporaryPasswordUntil = @until,
       AccessFailedCount = 0, LockoutEnd = NULL
     WHERE Id = @id;`,
    { id, hash: await hashPassword(newPassword), stamp, concurrency: randomUUID(), until: time(until) }
  );
  await forgetUses("passwordElsewhere", normalized(email));
  return stamp;
}
