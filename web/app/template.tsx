"use client";

// Re-mounts on every navigation, giving each route a subtle entrance.
// Uses a flex wrapper so the page's `main.flex-1` still fills the shell.
// Neutralized automatically under prefers-reduced-motion (see globals.css).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col min-h-0 animate-fade-in">{children}</div>;
}
