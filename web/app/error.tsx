"use client";

import { useEffect } from "react";

// Graceful recovery for any runtime error in a route segment, so users get a
// friendly screen and a way out — never a blank white page.
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production this is where you'd report to your error service.
    console.error(error);
  }, [error]);

  return (
    <main className="flex-1 flex flex-col items-center justify-center text-center px-8 animate-fade-in">
      <div className="grid place-items-center h-16 w-16 rounded-3xl bg-warning/15 text-warning mb-5">
        <span className="text-3xl font-extrabold">!</span>
      </div>
      <h1 className="text-2xl font-extrabold">Something went wrong</h1>
      <p className="mt-2 text-muted leading-snug max-w-[280px]">
        Your money is safe — this was just a display hiccup. Let’s try that again.
      </p>
      <div className="mt-7 w-full max-w-xs space-y-3">
        <button
          onClick={reset}
          className="w-full h-14 rounded-2xl bg-brand text-brand-ink font-bold shadow-brand active:scale-[0.97] transition"
        >
          Try again
        </button>
        <a
          href="/"
          className="block w-full h-14 leading-[3.5rem] rounded-2xl font-bold text-ink active:scale-[0.97] transition"
        >
          Back home
        </a>
      </div>
    </main>
  );
}
