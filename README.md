# Screenline

Recruitment Screening & Interview Scheduling Agent. Hiring teams post roles, collect applications, score required-skill overlap, and book interview slots. Scores use skill names and the skills text only. Age, gender, race, and photos are not collected and are not inputs.

The app is a Next.js 15 desk with SQLite, database permissions, an httpOnly JWT cookie, and a `Job` queue. There are no paid API calls.

Website: https://imrandev.bd

## Features

- **Open roles with required skills.** Each opening has a title, team, location, status, and description. Skills are a shared catalog. A skill on a role is either required or optional, and only required skills enter the score.
- **Applications that persist.** Anyone can apply from the public role page. The form stores the candidate name, email, and skills text. The same email cannot apply twice to the same role. Candidates who register can see status later.
- **Transparent overlap.** The stored score is a whole number from 0 to 100. The desk shows which required skills matched and which did not. Java does not match JavaScript, and a partial phrase does not count as the full skill name.
- **A flag named scoringEnabled.** Admins can turn scoring off. Queued jobs still finish, and they leave the stored score unchanged. Badges stay hidden until the flag is on again.
- **Interview slots.** Staff propose a start, an end, an interviewer name, and a note. The candidate confirms a proposed slot. Statuses are proposed, confirmed, done, and cancelled.
- **A queue for later parsers.** New applications enqueue APPLICATION_SCORE. Run the queue from the admin button or with npm run jobs. RESUME_PARSE is reserved and fails on purpose until a parser exists. The worker does not read resume files today.

## Setup

```bash
npm install
npm run db:setup
npm run dev
```

`db:setup` pushes the Prisma schema and seeds the SQLite file at `prisma/dev.db`.

Copy `.env.example` to `.env` if you are starting from the example. `AUTH_SECRET` must be at least 32 characters. The checked-in `.env` is a local development secret.

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@hiringagent.test | Admin12345! |
| Staff | staff@hiringagent.test | Staff12345! |
| Candidate | user@hiringagent.test | User12345! |

Registration always creates a candidate. An admin assigns staff and admin access.

## Scoring

Required skills named in `skillsText` / required skill count × 100, rounded to the nearest whole number.

Optional skills are shown on the role and left out of the formula. A role with no required skills scores 0. `Java` does not match `JavaScript`. A partial phrase does not match the full skill name.

`npm run check:score` runs those assertions.

New applications enqueue `APPLICATION_SCORE`. The worker writes the score only when the `scoringEnabled` setting is true, then moves a `new` application to `screened`. It never sets `rejected` or `hired`.

```bash
npm run jobs
```

The same action is the **Run pending jobs** button on `/admin/jobs`. `RESUME_PARSE` is reserved for a future parser. The worker fails that type and does not read resume files.

## Permissions

Permissions are rows in the database, checked on every server action. The seeded staff role has the desk, and it does not have `roles.write` or `users.delete`. Staff also lack `analytics.read` (the admin charts) and `interviews.confirm` (the candidate confirm button). Admins have every permission. Candidates can read their own applications and confirm a proposed interview on an application that uses their email.

## Routes

Public: `/`, `/about`, `/features`, `/pricing`, `/roles`, `/roles/[id]`, `/blog`, `/blog/[slug]`, `/contact`, `/login`, `/register`, `/privacy`, `/terms`.

Candidate: `/applications`, `/applications/[id]`, `/profile`, `/settings`, `/notifications`.

Hiring desk: `/admin`, `/admin/pipeline`, `/admin/openings`, `/admin/skills`, `/admin/applications`, `/admin/interviews`, `/admin/users`, `/admin/roles`, `/admin/jobs`, `/admin/audit`, `/admin/settings`, `/admin/blog`, `/admin/media`, `/admin/notifications`, `/admin/testimonials`, `/admin/pricing`, `/admin/messages`.

CSV: `/api/export/applications` (requires `export.applications`).

## Scripts

- `npm run dev` — local server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run jobs` — process pending queue jobs
- `npm run check:score` — overlap assertions
- `npm run db:setup` — push schema and seed

## Honest gaps

- No outbound email and no calendar invite. Notifications stay in the app. Meeting places belong in the interview note.
- No resume upload and no parser. The queue type `RESUME_PARSE` fails on purpose until one is added.
- No payment collection. Pricing plans are content records.
- No password-reset email. A signed-in person can change their password from the profile page. An admin can set a new password on the user record.
- Interview times are the datetime values entered on the server. There is no timezone conversion beyond the account timezone stored on the profile.
- Skill match is phrase overlap, not an assessment of depth. A named skill counts once, whether the sentence is strong or thin.
- Login responses are the same for an unknown email and a wrong password. The check is slightly faster when the email is missing.
- Public forms use a hidden field to drop obvious bots. There is no CAPTCHA.
- SQLite is a single file. It is the right store for this desk, and it is not a multi-server database.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
