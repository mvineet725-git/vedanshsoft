// @ts-check
/**
 * Mail server access shared by the functions in api/. Settings: see api/inquiry.js.
 */
import { createTransport } from "nodemailer";

const RETRY_DELAY_MS = 1_000;

/**
 * The mail settings, or null while GMAIL_APP_PASSWORD holds no app password: 16 letters that Google
 * makes. Gmail refuses the password of the account itself, so a sign-in with that is not even tried.
 */
export function mailSettings() {
  const password = (process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s+/g, "");
  if (process.env.SMTP_HOST ? !password : !/^[a-z0-9]{16}$/i.test(password)) return null;
  const user = process.env.GMAIL_USER || "vedanshsoft@gmail.com";
  return { user, password, notifyTo: process.env.INQUIRY_NOTIFY_TO || user };
}

/** @param {{ user: string, password: string }} settings */
export function createMailer({ user, password }) {
  const port = Number(process.env.SMTP_PORT || 465);
  return createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user, pass: password },
    connectionTimeout: 5_000,
    greetingTimeout: 5_000,
    socketTimeout: 8_000,
  });
}

/** Trying again cannot help: the login is wrong, or the mail server refused for good (5xx). */
function isPermanent(/** @type {unknown} */ error) {
  const { code, responseCode } = /** @type {{ code?: string, responseCode?: number }} */ (error ?? {});
  return code === "EAUTH" || (responseCode !== undefined && responseCode >= 500);
}

/** This recipient was refused for good. After an answer below 500 a later try may work. */
export function isRefusedAddress(/** @type {unknown} */ error) {
  const { code, command = "", responseCode = 500 } = /** @type {{ code?: string, command?: string, responseCode?: number }} */ (error ?? {});
  return code === "EENVELOPE" && ["RCPT TO", "API"].includes(command) && responseCode >= 500; // API: nodemailer itself refused it
}

/**
 * Sends the message, trying once more after a short wait when the failure may be temporary
 * (a dropped connection, a timeout, a busy server). Throws when it could not be sent.
 * @param {ReturnType<typeof createMailer>} mailer
 * @param {import("nodemailer").SendMailOptions} message
 */
export async function sendWithRetry(mailer, message) {
  try {
    await mailer.sendMail(message);
  } catch (error) {
    if (isPermanent(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    await mailer.sendMail(message);
  }
}
