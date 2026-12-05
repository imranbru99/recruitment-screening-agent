"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f4f1ea", color: "#1a2332", fontFamily: "Georgia, serif" }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "4rem 1.25rem" }}>
          <p style={{ letterSpacing: "0.14em", textTransform: "uppercase", color: "#c46b2d" }}>500</p>
          <h1>Screenline failed to load.</h1>
          <p>Reload the page. If you just installed the app, confirm the database was seeded and AUTH_SECRET is at least 32 characters.</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{ marginTop: 16, padding: "0.6rem 1rem", borderRadius: 999, background: "#1f4b6e", color: "#f4fbff", border: 0 }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
