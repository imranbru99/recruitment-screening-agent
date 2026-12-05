import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Open roles",
  description: "Roles currently open on the Screenline hiring desk, with team, location, and required skills.",
};

export default async function RolesPage() {
  const roles = await prisma.jobPost.findMany({
    where: { status: "open" },
    orderBy: { title: "asc" },
    include: { skills: { include: { skill: true } }, _count: { select: { applications: true } } },
  });
  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Open roles</p>
      <h1 className="mt-3 font-serif text-5xl">Roles accepting applications.</h1>
      <p className="mt-4 max-w-2xl text-muted">
        Apply with your name, email, and a plain-text list of skills. The hiring team scores required-skill overlap. They do not ask for a photo.
      </p>
      <div className="mt-8 grid gap-4">
        {roles.map((role) => {
          const required = role.skills.filter((row) => row.required).map((row) => row.skill.name);
          return (
            <a key={role.id} href={`/roles/${role.id}`} className="card block p-5 no-underline">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-3xl">{role.title}</h2>
                <p className="text-sm text-muted">{role.location}</p>
              </div>
              <p className="mt-1 text-sm font-semibold">{role.team}</p>
              <p className="mt-3 text-sm">Required: {required.join(", ") || "None listed yet"}</p>
            </a>
          );
        })}
      </div>
      {roles.length === 0 ? <p className="mt-6 text-muted">No roles are open. Closed roles stay off this list.</p> : null}
    </div>
  );
}
