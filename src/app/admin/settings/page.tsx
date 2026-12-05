import type { Metadata } from "next";
import { saveWorkspaceSettings } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { CheckField, Field, Flash, PageHeader } from "@/components/ui";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";

export const metadata: Metadata = { title: "Workspace settings" };

export default async function SettingsAdminPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("settings.write");
  const query = await searchParams;
  const flags = await getFlags();
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Flags"
        title="Workspace settings"
        description="scoringEnabled controls whether APPLICATION_SCORE jobs write a stored score. Turning it off hides score badges and leaves existing numbers in the database."
      />
      <Flash ok={query.ok} />
      <section className="card max-w-xl p-5">
        <ActionForm action={saveWorkspaceSettings} submitLabel="Save settings">
          <Field label="Workspace name" name="workspaceName" defaultValue={flags.workspaceName} required />
          <Field label="Support email" name="supportEmail" type="email" defaultValue={flags.supportEmail} required />
          <CheckField label="Enable overlap scoring (scoringEnabled)" name="scoringEnabled" value="true" defaultChecked={flags.scoringEnabled} />
        </ActionForm>
      </section>
    </div>
  );
}
