"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useDocTitle } from "@/lib/useDocTitle";
import { Button } from "@/components/ui";
import { Alert, AtSign, Check, ShieldCheck, Send, Bolt, Lock } from "@/components/icons";
import { cn } from "@/lib/cn";

// Stand-in for an on-chain ENS availability check — some names are already
// claimed, so the picker teaches that names are unique (like a username).
const TAKEN = new Set([
  "alex", "sam", "admin", "satoshi", "vitalik", "support", "wallet", "bank", "test", "john", "mary",
]);

const PROMISES = [
  {
    Icon: AtSign,
    title: "Send to names, not addresses",
    body: "Pay “mom” or “alex”, never a 42-character code you could mistype.",
  },
  {
    Icon: ShieldCheck,
    title: "Locked to people you’ve verified",
    body: "Money can only go to contacts you’ve confirmed. Strangers are blocked.",
  },
  {
    Icon: Bolt,
    title: "Undo your first payment",
    body: "First time you pay someone, there’s a short window to cancel. No “oops”.",
  },
];

export default function WelcomePage() {
  const router = useRouter();
  const { dispatch } = useStore();
  const [step, setStep] = useState<"intro" | "name">("intro");
  const [handle, setHandle] = useState("");
  useDocTitle("Welcome to SafeSend");

  const clean = handle.toLowerCase().replace(/[^a-z0-9-]/g, "");
  const fullName = clean ? `${clean}.safesend.eth` : "";
  const taken = clean.length >= 2 && TAKEN.has(clean);
  const valid = clean.length >= 2 && !taken;

  function finish() {
    if (!valid) return;
    dispatch({ type: "onboard", name: fullName });
    router.replace("/");
  }

  if (step === "intro") {
    return (
      <main className="flex-1 flex flex-col px-6 pt-12 pb-8 bg-grid">
        <div className="flex-1 flex flex-col justify-center animate-slide-up">
          <div className="grid place-items-center h-20 w-20 rounded-[1.75rem] bg-brand text-brand-ink shadow-brand mb-7">
            <ShieldCheck width={40} height={40} />
          </div>
          <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-tight">
            The wallet that
            <br />
            <span className="text-brand">can’t</span> send to the
            <br />
            wrong person.
          </h1>
          <p className="mt-4 text-lg text-muted leading-snug">
            Crypto, made as simple as texting a friend. Built for your very first
            wallet.
          </p>

          <div className="mt-8 space-y-4">
            {PROMISES.map((p) => (
              <div key={p.title} className="flex gap-3.5">
                <span className="grid place-items-center h-11 w-11 rounded-2xl bg-brand-soft text-brand shrink-0">
                  <p.Icon width={22} height={22} />
                </span>
                <div>
                  <div className="font-bold leading-tight">{p.title}</div>
                  <div className="text-sm text-muted leading-snug">{p.body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Button block onClick={() => setStep("name")} className="mt-8">
          Get started
        </Button>
        <p className="text-center text-xs text-faint mt-3 flex items-center justify-center gap-1.5">
          <Lock width={13} height={13} /> No seed phrase to lose. Set up in 20 seconds.
        </p>
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col px-6 pt-12 pb-8">
      <button
        onClick={() => setStep("intro")}
        className="text-muted text-sm font-semibold w-fit"
      >
        ← Back
      </button>

      <div className="flex-1 flex flex-col justify-center animate-slide-up">
        <h1 className="text-3xl font-extrabold tracking-tight">Pick your name</h1>
        <p className="mt-2 text-muted leading-snug">
          This is how friends will pay you — like a username for your money.
        </p>

        <div className="mt-8">
          <div
            className={cn(
              "flex items-center rounded-2xl border-2 bg-surface px-4 h-16 transition",
              taken ? "border-danger" : valid ? "border-brand" : "border-line"
            )}
          >
            <span className="text-faint mr-1">
              <AtSign width={22} height={22} />
            </span>
            <input
              autoFocus
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && finish()}
              placeholder="yourname"
              className="flex-1 min-w-0 bg-transparent text-xl font-bold outline-none placeholder:text-faint/70"
              maxLength={20}
            />
            <span className="text-muted font-semibold">.safesend.eth</span>
          </div>

          {clean &&
            (taken ? (
              <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-danger animate-fade-in">
                <Alert width={16} height={16} /> {fullName} is taken — try another
              </div>
            ) : valid ? (
              <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-positive animate-fade-in">
                <Check width={16} height={16} /> {fullName} is available
              </div>
            ) : null)}
        </div>

        <div className="mt-7 rounded-2xl bg-brand-soft/60 p-4 flex gap-3">
          <Send width={20} height={20} className="text-brand shrink-0 mt-0.5" />
          <p className="text-sm text-ink/80 leading-snug">
            Your name works like an email address for money. Banks and friends can
            send to <span className="font-bold">{fullName || "yourname.safesend.eth"}</span>{" "}
            without ever handling a confusing crypto address.
          </p>
        </div>
      </div>

      <Button block disabled={!valid} onClick={finish}>
        Create my wallet
      </Button>
    </main>
  );
}
