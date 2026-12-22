// @ts-check
/**
 * Password hashes in the format of ASP.NET Core Identity (version 3), which the earlier .NET
 * backend used, so accounts made there keep working: PBKDF2, with the settings in the hash itself.
 */
import { pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(pbkdf2);
const ITERATIONS = 210_000;
const DIGESTS = ["sha1", "sha256", "sha512"];
const HEADER_BYTES = 13;

export async function hashPassword(/** @type {string} */ password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, ITERATIONS, 32, "sha512");
  const header = Buffer.alloc(HEADER_BYTES);
  header.writeUInt8(1, 0); // version 3 of the format
  header.writeUInt32BE(DIGESTS.indexOf("sha512"), 1);
  header.writeUInt32BE(ITERATIONS, 5);
  header.writeUInt32BE(salt.length, 9);
  return Buffer.concat([header, salt, key]).toString("base64");
}

/** @param {string} password @param {string | null | undefined} stored */
export async function verifyPassword(password, stored) {
  // Without a stored hash, do the same work anyway: the time taken must not show which accounts exist.
  const hash = Buffer.from(stored || (await unusableHash()), "base64");
  if (hash.length <= HEADER_BYTES || hash.readUInt8(0) !== 1) return false;
  const digest = DIGESTS[hash.readUInt32BE(1)];
  const saltEnd = HEADER_BYTES + hash.readUInt32BE(9);
  const expected = hash.subarray(saltEnd);
  if (!digest || expected.length < 16) return false;
  const actual = await derive(password, hash.subarray(HEADER_BYTES, saltEnd), hash.readUInt32BE(5), expected.length, digest);
  return timingSafeEqual(actual, expected) && Boolean(stored);
}

/** @type {Promise<string> | undefined} */
let unusable;
const unusableHash = () => (unusable ??= hashPassword(randomBytes(32).toString("base64")));

/** What is wrong with a new password; empty when it is good enough. */
export function passwordProblems(/** @type {string} */ password) {
  return [
    password.length < 10 && "Passwords must be at least 10 characters.",
    !/[^a-zA-Z0-9]/.test(password) && "Passwords must have at least one symbol.",
    !/[0-9]/.test(password) && "Passwords must have at least one digit.",
    !/[a-z]/.test(password) && "Passwords must have at least one lower-case letter.",
    !/[A-Z]/.test(password) && "Passwords must have at least one upper-case letter.",
  ].filter((problem) => problem !== false);
}
