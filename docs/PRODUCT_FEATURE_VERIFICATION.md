# Product Feature Verification (roadmap R-09)

The owner checked every feature claimed on the website against the real SocietySphere and
EducationSphere software on **18 Dec 2026**. Website copy must stay within this list: before
adding a new claim, confirm it here first (and record the date and the answer).

**Used on the website (18 Dec 2026):** the product feature sections, benefits and requirements checklist
now describe these confirmed details (for example online payments, QR visitor passes, SLA, budgets,
installments, concessions, timetable clash detection, 19 reports), and add three confirmed features:
SocietySphere **Resident Login** (S14) and **Polls and Resolutions** (S10, S11), and EducationSphere
**Parent Portal** (E11). Email notifications to parents are not mentioned, because they need email setup.

Legend: **Yes** = available · **Partly** = available with limits (the website wording was narrowed) ·
**Pending** = waiting for the owner's details.

## SocietySphere

| # | Feature claimed on the website | Answer | What the software has (owner's notes) |
|---|---|---|---|
| S1 | Society and flat records | Yes | Buildings, floors, flats and flat types; flat search, filters by building, floor or occupancy |
| S2 | Residents and owners | Yes | Resident directory; residents update their own details; tenure history per flat |
| S3 | Maintenance billing | Yes | Bill runs, payments, receipts, online payment, defaulters report |
| S4 | Income and expenses | Yes | Income and expense entries, expense approval, budgets, Income & Expenditure report |
| S5 | Complaints | Yes | Logged, assigned, resolved or closed; SLA settings |
| S6 | Notices | Yes | Notices to everyone, notice history, push notifications |
| S7 | Visitor management | Yes | Gate entry and exit, pre-approval, QR passes, blocked visitors; facility (e.g. clubhouse) bookings |
| S8 | Staff and committee | Yes | Committee members with terms; staff (security, housekeeping) with attendance |
| S9 | Reports and dashboard | Yes | Dashboard; Income & Expenditure, Receipts & Payments and defaulters reports with export; audit log; AGM minutes and attendance. No one-click "AGM pack" PDF |
| S10 | Committee terms and elections | **Partly** | Committee terms (start, end, reason) are recorded; polls and resolution voting exist (the secretary records votes). No election process (nomination, ballot, result). Website now says "Committee Terms and Resolutions" |
| S11 | Member vs tenant | Yes | Owner, co-owner and tenant are separate; tenants cannot see ownership records or vote on resolutions (one vote per flat, by the owner) |
| S12 | Financial reporting to members | **Partly** | Society financial reports are visible to committee and office roles only; a member sees their own bills, payments and receipts. Reports can be exported and shared or shown at the AGM. Website now says "Clear Financial Reports for the Committee" |
| S13 | Roles | Yes | Society Admin, President, Secretary, Treasurer, Committee Member, Manager, Resident, Tenant, Guard, Staff; permissions configurable per society |
| S14 | Resident login | Yes | Residents see and pay dues online, see notices, raise and track complaints; visitors, bookings and polls |

## EducationSphere

| # | Feature claimed on the website | Answer | What the software has (owner's notes) |
|---|---|---|---|
| E1 | Student management | Yes | Student profiles, search, state/city/school filters |
| E2 | Admissions | Yes | Inquiry → follow-up → admission, full funnel |
| E3 | Fees | Yes | Fee structures, installments, collection, dues, concessions, refunds |
| E4 | Attendance | Yes | Per batch, by class session |
| E5 | Classes and batches | Yes | Courses and batches; each batch belongs to a course |
| E6 | Teachers and staff | Yes | Staff directory (HR) with roles |
| E7 | Timetable | Yes | Timetables with clash detection for teacher, room and batch |
| E8 | Exams and results | Yes | Exams, subject-wise marks, results, absences recorded separately |
| E9 | Reports and dashboard | Yes | 19 reports; dashboards per role |
| E10 | School structure | Yes | For schools a course is a "Class" and a batch a "Section" (Class 5, Section A) |
| E11 | Parent communication | Yes | Parent login, announcements, messages, notifications (email needs email setup) |
| E12 | Academic calendar | Yes | Academic years, terms/semesters; exams tied to the academic year |
| E13 | Coaching specifics (concurrent batches, rolling enrollment, attendance tied to exam-prep timelines, fees per batch or course) | **Partly** (checked in the code, 18 Dec 2026) | (a) Concurrent batches: yes, many batches per course, each with its own dates, capacity, teachers and timetable. (b) Rolling enrollment: yes, a student can join a Planned or Active batch any time; each enrollment keeps its own date and fee. (c) Attendance tied to exam-prep timelines: **no such link** - attendance is per class session of a batch, and Mock/Practice exams are scheduled per batch, but the two are not connected; the student progress report shows attendance and results side by side. (d) Fees per batch or course: yes, batch-wise fee structures override the course price, with installments. Website point (c) rewritten to "Batch-wise Attendance and Mock Tests". |
| E14 | Roles | Yes | Admin, Teacher, Student, Parent, plus 7 more such as Principal, Accountant, Branch Admin |
| E15 | Institution types | Yes | Coaching, Tuition Centre, School, College, Training Institute, Home Tutor (a demo customer exists for each) |

## Common claims

Checked on 18 Dec 2026 against each product's own code and docs: SocietySphere from the SocietyOS
README (`d:\Vineet Kumar\AI Project\README.md`, last full verification run 17 Sep 2026),
EducationSphere from its code (`d:\Vineet Kumar\AI Project\DBMigration-htms`).

| # | Claim on the website | SocietySphere | EducationSphere |
|---|---|---|---|
| C1 | Works on phone, tablet and desktop in the browser (no mobile app promised) | **Yes, in the browser.** The web app (React) is checked by a script that renders every page at laptop (1280px) and phone (400px) width and fails on sideways scrolling; 77 checks pass. The Android app is planned (Phase 6) but not built, so the website correctly promises no app. | **Yes, in the browser.** Responsive web app; every data table switches to cards on a phone. Its own limitations doc says there is no app-store application, so none is promised. |
| C2 | Role-based access | Confirmed through S13 | Confirmed through E14 |
| C3 | Data migration from Excel or registers | **Yes, as a service** (owner confirmed 18 Dec 2026: our team enters each customer's existing data by hand). There is no import feature in the code (CSV export only), so the website must keep describing migration as help from the team, not as a self-service import. | **Yes, as a service, plus an import tool.** Same owner confirmation; in addition the code has an Import Center that turns an Excel (.xlsx) or CSV file into student and teacher records (template, validate, preview, confirm). The EducationSphere FAQ now mentions it. |
| C4 | Data security: secure storage, restricted admin access | **Yes.** One society can never see another's data (four independent layers, tested); access is by permission, not role name; passwords are hashed; sign-in uses JWT; secrets are never committed; there is an audit trail; financial records cannot be deleted through the API. Backups are described in the product's DATABASE.md, which is not on this machine, so the website does not claim backups. | **Yes.** Data is scoped per organization (tenant isolation audited); Argon2id password hashing with lockout after 5 failed attempts; JWT with rotating refresh tokens; optional two-step sign-in (MFA secrets encrypted); role and permission checks; audit columns and request audit; rate limits. Encrypted backups exist on the development machine only, so the website does not claim backups. |

The general security FAQ now states only what both products share: data kept separate per customer, one-way password hashes, role and permission based access, and an audit log.
