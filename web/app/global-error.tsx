"use client";

// Last-resort boundary for errors thrown in the root layout itself. Must render
// its own <html>/<body>.
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          background: "#0a0f14",
          color: "#e9eff3",
          textAlign: "center",
          padding: "0 24px",
        }}
      >
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>Something went wrong</h1>
          <p style={{ color: "#9ca9b4", marginTop: 8 }}>
            Your money is safe. Please reload SafeSend.
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: 24,
              height: 52,
              padding: "0 28px",
              borderRadius: 16,
              border: "none",
              background: "#0a7f59",
              color: "#fff",
              fontWeight: 700,
              fontSize: 16,
            }}
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
