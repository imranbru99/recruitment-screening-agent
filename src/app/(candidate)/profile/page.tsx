import type { Metadata } from "next";
import { changePassword, updateProfile } from "@/server/actions/profile";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, PageHeader, SelectField } from "@/components/ui";
import { TIMEZONES } from "@/lib/constants";
import { requireUser } from "@/lib/guard";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const ctx = await requireUser();
  const query = await searchParams;
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Applications are matched to this email. Changing it moves applications that used the previous address."
      />
      <Flash ok={query.ok} />
      <section className="card max-w-2xl p-5">
        <h2 className="mb-4 font-serif text-2xl">Details</h2>
        <ActionForm action={updateProfile} submitLabel="Save profile">
          <Field label="Name" name="name" required defaultValue={ctx.user.name} maxLength={80} />
          <Field label="Email" name="email" type="email" required defaultValue={ctx.user.email} />
          <Field label="Headline" name="title" defaultValue={ctx.user.title} maxLength={120} hint="A short line such as Product engineer. It is not used in scoring." />
          <Field label="Phone" name="phone" defaultValue={ctx.user.phone} maxLength={40} />
          <SelectField label="Timezone" name="timezone" defaultValue={ctx.user.timezone}>
            {TIMEZONES.map((zone) => (
              <option key={zone} value={zone}>{zone}</option>
            ))}
          </SelectField>
        </ActionForm>
      </section>
      <section className="card max-w-2xl p-5">
        <h2 className="mb-4 font-serif text-2xl">Password</h2>
        <ActionForm action={changePassword} submitLabel="Change password">
          <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" required />
          <Field label="New password" name="newPassword" type="password" autoComplete="new-password" required hint="At least 8 characters, with a letter and a number." />
        </ActionForm>
      </section>
    </div>
  );
}
