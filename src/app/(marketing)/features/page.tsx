import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Features",
  description: "Open roles, a persistent apply form, skill-overlap scoring, interview proposals, CSV export, and a job queue for future parsers.",
};

const features = [
  {
    title: "Open roles with required skills",
    body: "Each opening has a title, team, location, status, and description. Skills are a shared catalog. A skill on a role is either required or optional, and only required skills enter the score.",
  },
  {
    title: "Applications that persist",
    body: "Anyone can apply from the public role page. The form stores the candidate name, email, and skills text. The same email cannot apply twice to the same role. Candidates who register can see status later.",
  },
  {
    title: "Transparent overlap",
    body: "The stored score is a whole number from 0 to 100. The desk shows which required skills matched and which did not. Java does not match JavaScript, and a partial phrase does not count as the full skill name.",
  },
  {
    title: "A flag named scoringEnabled",
    body: "Admins can turn scoring off. Queued jobs still finish, and they leave the stored score unchanged. Badges stay hidden until the flag is on again.",
  },
  {
    title: "Interview slots",
    body: "Staff propose a start, an end, an interviewer name, and a note. The candidate confirms a proposed slot. Statuses are proposed, confirmed, done, and cancelled.",
  },
  {
    title: "A queue for later parsers",
    body: "New applications enqueue APPLICATION_SCORE. Run the queue from the admin button or with npm run jobs. RESUME_PARSE is reserved and fails on purpose until a parser exists. The worker does not read resume files today.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Features</p>
      <h1 className="mt-3 max-w-3xl font-serif text-5xl">The whole path from an open role to a confirmed slot.</h1>
      <p className="mt-4 max-w-2xl text-muted">
        Staff work the pipeline, export CSV, and keep an audit trail. Admins also manage users, access roles, the public site, and charts of status and score bands. Candidates confirm interviews and edit their own profile.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {features.map((feature) => (
          <article key={feature.title} className="card p-5">
            <h2 className="font-serif text-2xl">{feature.title}</h2>
            <p className="mt-2 text-muted">{feature.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
