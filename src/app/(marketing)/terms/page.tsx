import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using the Screenline hiring desk, including how overlap scores may be used.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Terms</p>
      <h1 className="mt-3 font-serif text-5xl">Use the score as a reading aid.</h1>
      <div className="prose-hire">
        <p>
          Screenline is a local hiring desk. These terms cover the copy that ships with the app. If you deploy it for a company, replace this page with the terms your counsel approves.
        </p>
        <h2>Accounts</h2>
        <p>
          You are responsible for the password on your account. Candidate registration creates a candidate role. Staff and admin access is granted by someone who already has permission to edit users. Do not share the seeded demo passwords on a public server.
        </p>
        <h2>Scores</h2>
        <p>
          The overlap score is the share of required skills named in the skills text. It is decision support. The product will not mark an application rejected or hired because of a number. A person chooses those statuses. Do not add age, gender, race, or photos to the skills text in an attempt to influence the score. The matcher looks for skill names only, and stuffing other attributes into the text is a misuse of the desk.
        </p>
        <h2>Interviews</h2>
        <p>
          A proposed slot is an offer of time, not a confirmed meeting, until the candidate confirms it. Cancelling a slot should be done in the interview record so the candidate can see the status.
        </p>
        <h2>Acceptable use</h2>
        <p>
          Do not use the desk to store secrets that do not belong in a hiring file, and do not attempt to access another candidate&apos;s applications. The candidate view is limited to the email on the signed-in account. Staff actions are limited by permissions stored in the database.
        </p>
        <h2>No warranty on the demo file</h2>
        <p>
          The SQLite database is a single file. Back it up if you care about the records. The app does not send calendar invites or email by itself.
        </p>
      </div>
    </article>
  );
}
