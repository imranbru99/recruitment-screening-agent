export function StatusScreen({ code, title, body }: { code: string; title: string; body: string }) {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">{code}</p>
      <h1 className="mt-2 font-serif text-4xl">{title}</h1>
      <p className="mt-4 text-muted">{body}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a className="btn btn-primary" href="/">
          Home
        </a>
        <a className="btn btn-secondary" href="/login">
          Log in
        </a>
        <a className="btn btn-secondary" href="/contact">
          Contact
        </a>
      </div>
    </main>
  );
}
