"use client";

export function ConfirmForm({
  action,
  message,
  label,
  hidden,
  danger = true,
}: {
  action: (formData: FormData) => Promise<void>;
  message: string;
  label: string;
  hidden: Record<string, string>;
  danger?: boolean;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {Object.entries(hidden).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      <button type="submit" className={danger ? "btn btn-danger btn-small" : "btn btn-secondary btn-small"}>
        {label}
      </button>
    </form>
  );
}
