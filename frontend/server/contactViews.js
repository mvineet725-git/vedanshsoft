// @ts-check
import { isDuplicate, query } from "./db.js";
import { todayInIndia } from "./enquiries.js";

const KEEP_DAYS = 90;

/**
 * Remembers that this user saw the contact details of these inquiries today. An Admin sees the numbers
 * under Users, so copying the whole list does not go unnoticed.
 * @param {import("./auth.js").User} user
 * @param {number[]} enquiryIds
 */
export async function recordContactViews(user, enquiryIds) {
  if (!enquiryIds.length) return;
  // Always in the same order, so two pages opened at the same moment never block each other.
  const ids = JSON.stringify([...enquiryIds].sort((a, b) => a - b));
  const add = () =>
    query(
      `INSERT INTO ContactViews (ViewedOn, UserId, EnquiryId)
       SELECT CAST(@today AS date), @userId, seen.EnquiryId
       FROM OPENJSON(@ids) WITH (EnquiryId int '$') AS seen
       WHERE NOT EXISTS (SELECT 1 FROM ContactViews v
                         WHERE v.ViewedOn = CAST(@today AS date) AND v.UserId = @userId AND v.EnquiryId = seen.EnquiryId);`,
      { today: todayInIndia(), userId: user.id, ids }
    );
  try {
    await add();
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    await add(); // this user opened the same inquiries in two windows at the same moment
  }
}

export async function removeOldContactViews() {
  const oldest = new Date(todayInIndia().getTime() - KEEP_DAYS * 24 * 60 * 60_000);
  await query("DELETE FROM ContactViews WHERE ViewedOn < CAST(@oldest AS date);", { oldest });
}
