import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { PERMISSIONS, STAFF_EXCLUDED, USER_PERMISSIONS } from "../src/lib/constants";
import { skillOverlapScore } from "../src/lib/scoring";

const prisma = new PrismaClient();

function atHour(dayOffset: number, hour: number, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date;
}

const postScore = `## What the number is

Screenline stores one score on an application. It is the count of required skills named in the skills text, divided by the number of required skills, times 100, rounded to the nearest whole number.

If a role requires TypeScript, React, PostgreSQL, and Node.js, and the text names the first, second, and fourth, the score is 75. PostgreSQL is listed as missing. A person can still interview that candidate.

## What stays out

Optional skills are printed on the role so a candidate knows they matter to the team. They are not in the denominator. A role with no required skills scores 0, because there is nothing to divide by.

The function receives skill names and the skills text. It does not receive age, gender, race, a school, or a photo. Those fields are not on the application. Putting them in the skills text does not create a score for them. The matcher looks for the skill phrase only.

## How a phrase matches

The skill must appear as its own token. Java does not match JavaScript. Boolean search does not match the single word boolean. Node.js does not match nodejs. Case does not matter, and a comma or period after the name still counts.

## What the job does

A new application enqueues APPLICATION_SCORE. The worker writes the score only when the scoringEnabled setting is true. A finished score moves a new application to screened. It never sets rejected or hired. Those statuses are a human decision, written from the application record.

Turn the flag off when you want the queue to keep running without changing stored scores. The badges hide until you turn it on again.`;

const postSlots = `## Propose

From an application, a recruiter enters a start, an end, an interviewer name, and an optional note. The slot is stored as proposed. If the application was new or screened, its status becomes interview. The candidate gets a notification when their account email matches the application and they have interview alerts on.

The times are the values you type into the desk. This build does not send a calendar file or a video link. Put the meeting place in the note if the team uses one.

## Confirm

The candidate opens the application and confirms a proposed slot. The status becomes confirmed, and hiring staff who want interview alerts get a note. A slot that is already confirmed, done, or cancelled cannot be confirmed again.

## After the conversation

Staff can mark the slot done and keep a meeting note, or cancel it. Cancelling notifies the candidate. Deleting an application deletes its interviews. Deleting a single interview leaves the application status where a person last set it.

## What the score is not allowed to do

A high overlap can notify the desk. It does not book the slot, and it does not reject the application. The pipeline is there so a person moves the card.`;

async function main() {
  await prisma.job.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.interview.deleteMany();
  await prisma.application.deleteMany();
  await prisma.jobSkill.deleteMany();
  await prisma.jobPost.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  const permissions = await Promise.all(PERMISSIONS.map((permission) => prisma.permission.create({ data: permission })));
  const byKey = new Map(permissions.map((permission) => [permission.key, permission.id]));

  const [adminRole, staffRole, userRole] = await Promise.all([
    prisma.role.create({
      data: { name: "ADMIN", description: "Full control of users, roles, flags, charts, and the public site." },
    }),
    prisma.role.create({
      data: { name: "STAFF", description: "Runs the pipeline, scores applications, and books interviews. Cannot edit roles or delete users." },
    }),
    prisma.role.create({
      data: { name: "USER", description: "Sees their own applications and confirms proposed interviews." },
    }),
  ]);

  await prisma.rolePermission.createMany({
    data: [
      ...permissions.map((permission) => ({ roleId: adminRole.id, permissionId: permission.id })),
      ...permissions
        .filter((permission) => !STAFF_EXCLUDED.has(permission.key))
        .map((permission) => ({ roleId: staffRole.id, permissionId: permission.id })),
      ...USER_PERMISSIONS.map((key) => ({ roleId: userRole.id, permissionId: byKey.get(key)! })),
    ],
  });

  const [adminHash, staffHash, userHash] = await Promise.all([
    hash("Admin12345!", 10),
    hash("Staff12345!", 10),
    hash("User12345!", 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      name: "Avery Shah",
      email: "admin@hiringagent.test",
      passwordHash: adminHash,
      roleId: adminRole.id,
      title: "People Systems Lead",
      phone: "+1 212 555 0148",
      timezone: "America/New_York",
    },
  });
  const staff = await prisma.user.create({
    data: {
      name: "Jordan Hale",
      email: "staff@hiringagent.test",
      passwordHash: staffHash,
      roleId: staffRole.id,
      title: "Recruiting Partner",
      phone: "+1 512 555 0176",
      timezone: "America/Chicago",
    },
  });
  const candidate = await prisma.user.create({
    data: {
      name: "Amina Rahman",
      email: "user@hiringagent.test",
      passwordHash: userHash,
      roleId: userRole.id,
      title: "Product engineer",
      phone: "+1 415 555 0194",
      timezone: "America/Los_Angeles",
      notifyScreening: false,
    },
  });

  const skillNames = [
    "TypeScript",
    "React",
    "PostgreSQL",
    "Node.js",
    "GraphQL",
    "Boolean search",
    "Stakeholder management",
    "Greenhouse",
    "SQL",
    "Python",
    "dbt",
    "Looker",
  ];
  const skills = new Map<string, string>();
  for (const name of skillNames) {
    const skill = await prisma.skill.create({ data: { name } });
    skills.set(name, skill.id);
  }

  const engineer = await prisma.jobPost.create({
    data: {
      title: "Senior Product Engineer",
      team: "Platform",
      location: "Remote, United States",
      status: "open",
      description: `The Platform team keeps the hiring desk and the internal tools that sit beside it. This role builds the product surfaces recruiters use every day: role pages, the application record, and the interview calendar.

## The work

You will ship TypeScript services and a React UI against PostgreSQL. Node.js is the runtime. GraphQL is useful and not required. You will pair with recruiting operations when a workflow is clumsy, and you will write the note that explains a change.

## How we read applications

We compare the skills you name with the required list. We do not ask for a photo, and we do not score age, gender, or race. A missing skill is a missing skill. It is not a rejection by itself.`,
    },
  });
  const recruiter = await prisma.jobPost.create({
    data: {
      title: "Recruiter Operations Lead",
      team: "People",
      location: "Austin, Texas",
      status: "open",
      description: `People Operations wants one person to keep the pipeline honest. You will publish roles, read the overlap breakdown with hiring managers, and propose interview slots that candidates can confirm.

## The work

You already run Boolean search and a Greenhouse desk, and you can hold a stakeholder conversation when a manager wants a proxy for skill. The score on this product is skill overlap only. Your job is to keep the team on that rule.

## The week

Mornings are new applications. Afternoons are proposed slots and the notes from conversations that already happened. You will export CSV when finance asks for a snapshot.`,
    },
  });
  const analyst = await prisma.jobPost.create({
    data: {
      title: "Data Analyst",
      team: "Insights",
      location: "London, United Kingdom",
      status: "open",
      description: `Insights reports how roles move from new to screened to interview. This role writes the SQL, the Python checks, and the dbt models behind those counts.

## The work

You will publish a weekly note on score bands and status counts. Looker is optional. The models should make it obvious when a role has no required skills, because that score is defined as zero.

## The boundary

Do not add demographic cuts to the hiring report. The source tables do not contain age, gender, race, or photos, and the report should not invent them.`,
    },
  });

  async function attach(jobId: string, required: string[], optional: string[]) {
    await prisma.jobSkill.createMany({
      data: [
        ...required.map((name) => ({ jobId, skillId: skills.get(name)!, required: true })),
        ...optional.map((name) => ({ jobId, skillId: skills.get(name)!, required: false })),
      ],
    });
  }

  await attach(engineer.id, ["TypeScript", "React", "PostgreSQL", "Node.js"], ["GraphQL"]);
  await attach(recruiter.id, ["Boolean search", "Stakeholder management", "Greenhouse"], []);
  await attach(analyst.id, ["SQL", "Python", "dbt"], ["Looker"]);

  const rows: {
    jobId: string;
    candidateName: string;
    email: string;
    skillsText: string;
    status: string;
    required: string[];
    scoreNow: boolean;
  }[] = [
    {
      jobId: engineer.id,
      candidateName: "Amina Rahman",
      email: "user@hiringagent.test",
      skillsText: "TypeScript, React, PostgreSQL, Node.js, and GraphQL for product work.",
      status: "interview",
      required: ["TypeScript", "React", "PostgreSQL", "Node.js"],
      scoreNow: true,
    },
    {
      jobId: analyst.id,
      candidateName: "Amina Rahman",
      email: "user@hiringagent.test",
      skillsText: "SQL and Python for reporting. I have not used the warehouse tool yet.",
      status: "screened",
      required: ["SQL", "Python", "dbt"],
      scoreNow: true,
    },
    {
      jobId: engineer.id,
      candidateName: "Leo Martins",
      email: "leo.martins@example.com",
      skillsText: "TypeScript and React, plus design systems.",
      status: "screened",
      required: ["TypeScript", "React", "PostgreSQL", "Node.js"],
      scoreNow: true,
    },
    {
      jobId: engineer.id,
      candidateName: "Priya Nair",
      email: "priya.nair@example.com",
      skillsText: "Python, SQL, and dbt for analytics pipelines.",
      status: "rejected",
      required: ["TypeScript", "React", "PostgreSQL", "Node.js"],
      scoreNow: true,
    },
    {
      jobId: engineer.id,
      candidateName: "Sam Okonkwo",
      email: "sam.okonkwo@example.com",
      skillsText: "TypeScript, React, and Node.js services.",
      status: "screened",
      required: ["TypeScript", "React", "PostgreSQL", "Node.js"],
      scoreNow: true,
    },
    {
      jobId: recruiter.id,
      candidateName: "Elena Voss",
      email: "elena.voss@example.com",
      skillsText: "Boolean search, Greenhouse, and stakeholder management for a three-person recruiting pod.",
      status: "interview",
      required: ["Boolean search", "Stakeholder management", "Greenhouse"],
      scoreNow: true,
    },
    {
      jobId: recruiter.id,
      candidateName: "Chris Adeyemi",
      email: "chris.adeyemi@example.com",
      skillsText: "Boolean search in LinkedIn Recruiter.",
      status: "new",
      required: ["Boolean search", "Stakeholder management", "Greenhouse"],
      scoreNow: false,
    },
    {
      jobId: analyst.id,
      candidateName: "Noah Berg",
      email: "noah.berg@example.com",
      skillsText: "SQL, Python, dbt, and Looker dashboards.",
      status: "hired",
      required: ["SQL", "Python", "dbt"],
      scoreNow: true,
    },
  ];

  const applications = new Map<string, { id: string; candidateName: string; email: string }>();
  for (const row of rows) {
    const overlap = skillOverlapScore(row.required, row.skillsText);
    const application = await prisma.application.create({
      data: {
        jobId: row.jobId,
        candidateName: row.candidateName,
        email: row.email,
        skillsText: row.skillsText,
        status: row.scoreNow ? row.status : "new",
        score: row.scoreNow ? overlap.score : 0,
        scoredAt: row.scoreNow ? atHour(-2, 9) : null,
        createdAt: atHour(-6, 11),
      },
    });
    applications.set(row.email + row.jobId, application);
    if (row.scoreNow) {
      await prisma.job.create({
        data: {
          type: "APPLICATION_SCORE",
          payload: JSON.stringify({ applicationId: application.id }),
          status: "completed",
          attempts: 1,
          startedAt: atHour(-2, 9),
          finishedAt: atHour(-2, 9, 1),
          createdById: staff.id,
        },
      });
    } else {
      await prisma.job.create({
        data: {
          type: "APPLICATION_SCORE",
          payload: JSON.stringify({ applicationId: application.id }),
          status: "pending",
          createdById: staff.id,
        },
      });
    }
  }

  const aminaEngineer = applications.get("user@hiringagent.test" + engineer.id)!;
  const elena = applications.get("elena.voss@example.com" + recruiter.id)!;
  const noah = applications.get("noah.berg@example.com" + analyst.id)!;

  await prisma.interview.create({
    data: {
      applicationId: aminaEngineer.id,
      start: atHour(1, 10),
      end: atHour(1, 10, 45),
      interviewerName: "Jordan Hale",
      status: "proposed",
      meetingNote: "Walk through a role page and the overlap breakdown. No exercise file.",
    },
  });
  await prisma.interview.create({
    data: {
      applicationId: elena.id,
      start: atHour(2, 14),
      end: atHour(2, 14, 45),
      interviewerName: "Avery Shah",
      status: "confirmed",
      meetingNote: "Elena confirmed. Review how she would explain a 50 score to a hiring manager.",
    },
  });
  await prisma.interview.create({
    data: {
      applicationId: noah.id,
      start: atHour(-3, 15),
      end: atHour(-3, 16),
      interviewerName: "Jordan Hale",
      status: "done",
      meetingNote: "Noah walked through a status-count model. The team hired him for the London analyst seat. The score was not the decision.",
    },
  });

  await prisma.job.create({
    data: {
      type: "RESUME_PARSE",
      payload: JSON.stringify({ note: "Reserved until a parser is installed." }),
      status: "failed",
      attempts: 1,
      lastError: "RESUME_PARSE is reserved for a future resume parser. This worker does not read resume files.",
      startedAt: atHour(-1, 8),
      finishedAt: atHour(-1, 8, 1),
      createdById: admin.id,
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: candidate.id,
        title: "Interview proposed: Senior Product Engineer",
        body: "Jordan Hale proposed a slot for Senior Product Engineer. Confirm it from your applications when the time works.",
      },
      {
        userId: admin.id,
        title: "High overlap: Noah Berg for Data Analyst",
        body: "Noah Berg scored 100 on required skills for Data Analyst. Review the matched skills before you decide on an interview.",
        read: true,
      },
      {
        userId: staff.id,
        title: "New application: Chris Adeyemi",
        body: "Chris Adeyemi applied for Recruiter Operations Lead. An APPLICATION_SCORE job is waiting in the queue.",
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: admin.id, action: "settings.update", entity: "Setting", meta: JSON.stringify({ scoringEnabled: true }) },
      { userId: staff.id, action: "application.create", entity: "Application", entityId: aminaEngineer.id, meta: JSON.stringify({ source: "seed" }) },
      { userId: staff.id, action: "interview.propose", entity: "Interview", entityId: aminaEngineer.id },
    ],
  });

  await prisma.blogPost.create({
    data: {
      slug: "score-the-skills-you-asked-for",
      title: "Score the skills you asked for, and nothing else",
      excerpt: "Overlap is required skills named in the application, divided by the required count, times 100. The worker never rejects anyone.",
      content: postScore,
      published: true,
      authorId: admin.id,
      publishedAt: atHour(-12, 9),
    },
  });
  await prisma.blogPost.create({
    data: {
      slug: "from-proposed-slot-to-confirmed",
      title: "How a proposed interview becomes a confirmed slot",
      excerpt: "Staff propose a time. The candidate confirms it. A score can notify the desk, and it cannot book or reject on its own.",
      content: postSlots,
      published: true,
      authorId: staff.id,
      publishedAt: atHour(-4, 9),
    },
  });

  const overlapFile = readFileSync("public/media/overlap-mark.svg");
  const deskFile = readFileSync("public/media/interview-desk.svg");
  await prisma.mediaAsset.createMany({
    data: [
      {
        filename: "overlap-mark.svg",
        mimeType: "image/svg+xml",
        sizeBytes: overlapFile.length,
        alt: "Two rounded bars crossing, a mark for required skills that overlap",
        url: "/media/overlap-mark.svg",
      },
      {
        filename: "interview-desk.svg",
        mimeType: "image/svg+xml",
        sizeBytes: deskFile.length,
        alt: "A calendar card beside a panel that reads proposed, then confirmed",
        url: "/media/interview-desk.svg",
      },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      {
        quote: "We stopped arguing about a mystery number. The card says which required skills were named, and the hiring manager can see the miss.",
        author: "Lina Ortega",
        title: "Head of Recruiting",
        company: "Northline Clinics",
      },
      {
        quote: "Candidates confirm the slot themselves. I no longer keep a side spreadsheet of who said yes.",
        author: "Marcus Adeyemi",
        title: "Recruiting Operations",
        company: "Fieldnote Hardware",
      },
      {
        quote: "The analyst seat was hired after the conversation, not because the score was 100. The score just told us the required tools were all named.",
        author: "Helen Cho",
        title: "Insights Manager",
        company: "Harbor Lane",
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Bench",
        priceMonthly: 0,
        description: "One hiring team on a SQLite file you run yourself.",
        features: JSON.stringify([
          "Open roles and a public apply form",
          "Overlap scoring on required skills",
          "Interview propose and confirm",
          "CSV export",
        ]),
        sortOrder: 0,
      },
      {
        name: "Studio",
        priceMonthly: 49,
        description: "The same local desk, with the admin charts and the audit log in daily use.",
        features: JSON.stringify([
          "Everything in Bench",
          "Status and score-band charts",
          "Role and permission editor",
          "Job queue monitor",
        ]),
        highlighted: true,
        sortOrder: 1,
      },
      {
        name: "Floor",
        priceMonthly: 149,
        description: "For a people team that wants extra access roles and a named support contact.",
        features: JSON.stringify([
          "Everything in Studio",
          "Custom access roles",
          "Saved contact inbox",
          "A support address on the settings page",
        ]),
        sortOrder: 2,
      },
    ],
  });

  await prisma.setting.createMany({
    data: [
      { key: "scoringEnabled", value: "true" },
      { key: "supportEmail", value: "hello@hiringagent.test" },
      { key: "workspaceName", value: "Screenline" },
    ],
  });

  await prisma.contactMessage.create({
    data: {
      name: "Ruth Keller",
      email: "ruth.keller@northline.example",
      company: "Northline Clinics",
      plan: "Studio",
      message: "We want the overlap breakdown on every application before a manager opens the resume. Can Studio keep the audit log when two recruiters share a desk?",
    },
  });

  console.log("Seeded Screenline.");
  console.log("admin@hiringagent.test / Admin12345!");
  console.log("staff@hiringagent.test / Staff12345!");
  console.log("user@hiringagent.test / User12345!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
