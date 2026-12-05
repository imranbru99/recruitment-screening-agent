"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">500</p>
      <h1 className="mt-2 font-serif text-4xl">The desk hit an unexpected error.</h1>
      <p className="mt-4 text-muted">
        Your SQLite data is still on disk. Try the action again, and check the server log if it keeps failing.
      </p>
      {error.digest ? <p className="mt-2 text-sm text-muted">Reference {error.digest}</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" onClick={() => reset()}>
          Try again
        </button>
        <a className="btn btn-secondary" href="/">
          Home
        </a>
      </div>
    </main>
  );
}
