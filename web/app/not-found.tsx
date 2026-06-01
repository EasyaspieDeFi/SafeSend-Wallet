import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center text-center px-8 animate-fade-in">
      <div className="grid place-items-center h-16 w-16 rounded-3xl bg-brand-soft text-brand mb-5">
        <span className="text-2xl font-extrabold">?</span>
      </div>
      <h1 className="text-2xl font-extrabold">Nothing here</h1>
      <p className="mt-2 text-muted leading-snug max-w-[260px]">
        That page doesn’t exist. Let’s get you back to your wallet.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex items-center justify-center h-12 px-6 rounded-2xl bg-brand text-brand-ink font-bold shadow-brand active:scale-[0.97] transition"
      >
        Back home
      </Link>
    </main>
  );
}
