import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "Screenline is a hiring desk that scores required-skill overlap and leaves rejection and hiring decisions to people.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">About</p>
      <h1 className="mt-3 font-serif text-5xl">A score you can read back to the candidate.</h1>
      <div className="prose-hire">
        <p>
          Screenline started as a desk for small hiring teams who were tired of a number they could not explain. The product posts a role, collects a plain-text skills note, and compares that note with the skills the team marked as required.
        </p>
        <h2>What the score is</h2>
        <p>
          Overlap is required skills mentioned in the skills text, divided by the required count, times 100, rounded to a whole number. Optional skills are listed on the role so candidates know they exist, and they stay out of the denominator. If a role has no required skills, the score is 0.
        </p>
        <h2>What we refuse to score</h2>
        <p>
          The application record stores a name, an email, the skills text, a status, and a score. It does not store age, gender, race, a photo, or a school. The scoring function accepts only the required skill names and the skills text. A future resume parser can enqueue a job on the same queue, and it still must not feed those attributes into the score.
        </p>
        <h2>People decide</h2>
        <p>
          A completed score moves a new application to screened. It never sets rejected or hired. Interview slots start as proposed and become confirmed only when the candidate accepts. Staff can cancel, mark a conversation done, or leave a meeting note.
        </p>
        <p>
          The desk runs on SQLite in the folder where you installed it. There is no paid API and no model call in the scoring path.
        </p>
      </div>
    </article>
  );
}
