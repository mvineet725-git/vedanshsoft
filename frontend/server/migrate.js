// @ts-check
/**
 * Creates the database tables or brings them up to date: npm run db:migrate
 * Back up the database first. The scripts in server/database run in order, and each one can run
 * again without harm. With ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD set, it also makes the first
 * administrator when that account does not exist yet.
 */
import { readFile, readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { normalized } from "./auth.js";
import { closeDatabase, query, runScript } from "./db.js";
import { createUser } from "./users.js";

const FOLDER = new URL("./database/", import.meta.url);

export async function migrate() {
  const files = (await readdir(FOLDER)).filter((name) => /^\d{3}-.+\.sql$/.test(name)).sort();
  for (const file of files) {
    const script = await readFile(new URL(file, FOLDER), "utf8");
    // GO is not SQL: it only marks where one part ends. Parts must run one after the other.
    const parts = script.split(/^\s*GO\s*;?\s*$/im).filter((part) => part.trim());
    // One connection for the whole file keeps its transactions together.
    await runScript(parts);
    console.info(`Done: ${file}`);
  }
}

/** Makes the first administrator from ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD, when both are set. */
export async function seedAdmin() {
  const { ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD } = process.env;
  const email = ADMIN_SEED_EMAIL?.trim();
  if (!email || !ADMIN_SEED_PASSWORD) return;
  const [existing] = await query("SELECT Id FROM AspNetUsers WHERE NormalizedUserName = @email;", { email: normalized(email) });
  if (existing) return console.info(`${email} already has an account; nothing was changed.`);
  await createUser({ email, displayName: "Administrator", role: "Admin", password: ADMIN_SEED_PASSWORD });
  console.info(`Administrator ${email} was created. Sign in within 7 days, choose your own password, and remove both ADMIN_SEED_ settings.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [target] = await query("SELECT CONVERT(nvarchar(200), SERVERPROPERTY('ServerName')) AS server, DB_NAME() AS name;");
    console.info(`Database: ${target.name} on ${target.server}`);
    await migrate();
    await seedAdmin();
  } catch (error) {
    const details = /** @type {{ body?: { errors?: Record<string, string[]> } }} */ (error).body?.errors;
    console.error("Failed:", details ? Object.values(details).flat().join(" ") : error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}
