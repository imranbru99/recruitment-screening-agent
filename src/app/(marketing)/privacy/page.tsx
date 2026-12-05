import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Screenline stores, what it refuses to collect, and how the session cookie works.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Privacy</p>
      <h1 className="mt-3 font-serif text-5xl">What this desk keeps.</h1>
      <div className="prose-hire">
        <p>
          Screenline stores data in a SQLite file on the machine where you run it. There is no hosted analytics account and no paid processor in the default install.
        </p>
        <h2>Applications</h2>
        <p>
          An application stores the candidate name, email, skills text, status, overlap score, and the time it was scored. Interviews store the slot, the interviewer name, the status, and a meeting note. Deleting an application deletes its interviews.
        </p>
        <h2>What we do not collect for scoring</h2>
        <p>
          The apply form does not ask for age, gender, race, a photograph, or a date of birth. The overlap function cannot see those attributes because they are not fields. Media on the public site is illustration artwork, not candidate photos.
        </p>
        <h2>Accounts and cookies</h2>
        <p>
          Accounts store a name, email, optional title and phone, timezone, notification preferences, and a bcrypt password hash. The session is an httpOnly JWT cookie named hire_session. It lasts seven days, uses SameSite=Lax, and is marked Secure in production. Signing out deletes the cookie.
        </p>
        <h2>Contact messages</h2>
        <p>
          The contact form stores the name, email, company, plan, and message in the admin inbox. A hidden field is ignored when it is filled, which drops simple automated posts without sending the text anywhere else.
        </p>
        <h2>Email changes</h2>
        <p>
          Applications are matched to a candidate by email. If you change the email on your profile, applications that used the previous email move with it.
        </p>
      </div>
    </article>
  );
}
