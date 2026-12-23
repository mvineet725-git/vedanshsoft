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
  const iterations = hash.readUInt32BE(5);
  const actual = await derive(password, hash.subarray(HEADER_BYTES, saltEnd), iterations, expected.length, digest);
  // A hash from the .NET backend needs less work. Do the rest too, or a quicker answer shows that the account exists.
  if (iterations < ITERATIONS) await derive(password, hash, ITERATIONS - iterations, 32, "sha512");
  return timingSafeEqual(actual, expected) && Boolean(stored);
}

/** @type {Promise<string> | undefined} */
let unusable;
const unusableHash = () => (unusable ??= hashPassword(randomBytes(32).toString("base64")));

/** What someone who wants to get in tries first. */
const EASY = ["password", "passw0rd", "p@ssw0rd", "welcome", "qwerty", "12345", "vedansh", "societysphere", "educationsphere"];

/**
 * What is wrong with a new password; empty when it is good enough.
 * @param {string} password
 * @param {string} email of the account
 */
export function passwordProblems(password, email) {
  const [name] = email.toLowerCase().split("@");
  const easy = name.length > 3 ? [...EASY, name] : EASY;
  return [
    easy.some((word) => password.toLowerCase().includes(word)) &&
      'Passwords must not contain what others try first, such as "password", "12345", our company name or the name in the email address.',
    password.length < 10 && "Passwords must be at least 10 characters.",
    !/[^a-zA-Z0-9]/.test(password) && "Passwords must have at least one symbol.",
    !/[0-9]/.test(password) && "Passwords must have at least one digit.",
    !/[a-z]/.test(password) && "Passwords must have at least one lower-case letter.",
    !/[A-Z]/.test(password) && "Passwords must have at least one upper-case letter.",
  ].filter((problem) => problem !== false);
}
