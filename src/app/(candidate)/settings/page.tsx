import type { Metadata } from "next";
import { updatePreferences } from "@/server/actions/profile";
import { CheckField, Flash, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/guard";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const ctx = await requireUser();
  const query = await searchParams;
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Choose which notes land in your inbox. Screening alerts go to hiring staff. Interview alerts go to anyone who wants slot updates."
      />
      <Flash ok={query.ok} />
      <form action={updatePreferences} className="card grid max-w-xl gap-4 p-5">
        <CheckField
          label="Tell me when an interview is proposed, confirmed, or cancelled"
          name="notifyInterviews"
          value="true"
          defaultChecked={ctx.user.notifyInterviews}
        />
        <CheckField
          label="Tell me when a new application arrives or a score reaches 75"
          name="notifyScreening"
          value="true"
          defaultChecked={ctx.user.notifyScreening}
        />
        <button className="btn btn-primary w-fit" type="submit">Save settings</button>
      </form>
    </div>
  );
}
