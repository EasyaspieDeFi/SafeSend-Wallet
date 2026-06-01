"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useDocTitle } from "@/lib/useDocTitle";
import { haptics } from "@/lib/haptics";
import { isValidAddress } from "@/lib/format";
import { Avatar, Button, Card } from "@/components/ui";
import { Confetti, SuccessCheck } from "@/components/ui";
import { Splash } from "@/components/feature";
import { Alert, AtSign, Check, ChevronLeft, Send, ShieldCheck, Wallet, X } from "@/components/icons";
import { cn } from "@/lib/cn";

type Step = "enter" | "confirm" | "waiting" | "done";
type Mode = "name" | "address";

/** Lightweight stand-in for ENSIP-15 normalization + confusable detection. */
function inspectName(raw: string): { normalized: string; suspicious: boolean; reason?: string } {
  const lower = raw.trim().toLowerCase();
  const asciiSafe = /^[a-z0-9.-]*$/.test(lower);
  if (!asciiSafe) {
    return {
      normalized: lower.normalize("NFKC"),
      suspicious: true,
      reason: "This name uses unusual characters that can disguise an imposter.",
    };
  }
  return { normalized: lower, suspicious: false };
}

export default function AddContactPage() {
  const router = useRouter();
  const { state, ready, dispatch, contactById } = useStore();
  const [mode, setMode] = useState<Mode>("name");
  const [step, setStep] = useState<Step>("enter");
  const [name, setName] = useState("");
  const [addr, setAddr] = useState("");
  const [label, setLabel] = useState("");
  const [addrAck, setAddrAck] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  useDocTitle("Add someone · SafeSend");

  if (!ready) return <Splash />;

  const inspect = inspectName(name);
  const looksLikeEns = /\.[a-z]{2,}$/.test(inspect.normalized);
  const addrValid = isValidAddress(addr);
  const valid =
    mode === "name"
      ? looksLikeEns && !inspect.suspicious && label.trim().length > 0
      : addrValid && label.trim().length > 0;
  const created = contactById(createdId || undefined);

  function startVerification() {
    dispatch({ type: "addContact", name: inspect.normalized, label: label.trim() });
    setStep("waiting");
  }

  function addAddress() {
    dispatch({ type: "addAddressContact", address: addr.trim(), label: label.trim() });
    haptics.success();
    setStep("done");
  }

  const pendingMatch =
    createdId == null
      ? state.contacts.find((c) => c.name === inspect.normalized && c.status !== "verified")
      : created;
  if (step === "waiting" && createdId == null && pendingMatch) {
    setCreatedId(pendingMatch.id);
  }

  function simulateAccept() {
    if (createdId) dispatch({ type: "verifyContact", id: createdId });
    haptics.success();
    setStep("done");
  }

  return (
    <main className="flex-1 flex flex-col pt-5 pb-6 animate-fade-in">
      <div className="flex items-center justify-between px-5 mb-4">
        {step === "confirm" ? (
          <button
            onClick={() => setStep("enter")}
            className="grid place-items-center h-10 w-10 rounded-full bg-ink/[0.06] active:scale-90 transition"
            aria-label="Back"
          >
            <ChevronLeft width={20} height={20} />
          </button>
        ) : (
          <span className="w-10" />
        )}
        <div className="font-bold">Add someone</div>
        <button
          onClick={() => router.push("/contacts")}
          className="grid place-items-center h-10 w-10 rounded-full bg-ink/[0.06] active:scale-90 transition"
          aria-label="Close"
        >
          <X width={20} height={20} />
        </button>
      </div>

      {/* STEP 1 — enter */}
      {step === "enter" && (
        <div className="flex-1 flex flex-col px-6">
          <h1 className="text-2xl font-extrabold">Who do you want to pay?</h1>
          <p className="mt-2 text-muted leading-snug">
            Add them once and verify; after that, paying is one tap.
          </p>

          {/* Mode toggle */}
          <div className="mt-6 flex gap-1.5 rounded-2xl bg-ink/[0.05] p-1">
            {(
              [
                { k: "name", label: "SafeSend name" },
                { k: "address", label: "Wallet address" },
              ] as const
            ).map((m) => (
              <button
                key={m.k}
                onClick={() => setMode(m.k)}
                className={cn(
                  "flex-1 h-10 rounded-xl text-sm font-bold transition",
                  mode === m.k ? "bg-surface text-ink shadow-card" : "text-muted"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {mode === "name" ? (
            <>
              <label className="mt-5 text-sm font-bold text-muted">Their name</label>
              <div
                className={cn(
                  "mt-2 flex items-center rounded-2xl border-2 bg-surface px-4 h-14 transition",
                  inspect.suspicious ? "border-danger" : looksLikeEns ? "border-brand" : "border-line"
                )}
              >
                <AtSign width={20} height={20} className="text-faint mr-1" />
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="alex.safesend.eth"
                  className="flex-1 min-w-0 bg-transparent font-semibold outline-none placeholder:text-faint/70"
                />
                {looksLikeEns && !inspect.suspicious && (
                  <Check width={18} height={18} className="text-positive" />
                )}
              </div>
              {inspect.suspicious && (
                <div className="mt-2.5 flex items-start gap-2 text-sm font-semibold text-danger animate-fade-in">
                  <Alert width={16} height={16} className="shrink-0 mt-0.5" />
                  <span>{inspect.reason}</span>
                </div>
              )}
            </>
          ) : (
            <>
              <label className="mt-5 text-sm font-bold text-muted">Their wallet address</label>
              <div
                className={cn(
                  "mt-2 flex items-center rounded-2xl border-2 bg-surface px-4 h-14 transition",
                  addr.length === 0 ? "border-line" : addrValid ? "border-brand" : "border-danger"
                )}
              >
                <Wallet width={20} height={20} className="text-faint mr-1 shrink-0" />
                <input
                  autoFocus
                  value={addr}
                  onChange={(e) => setAddr(e.target.value.trim())}
                  placeholder="0x…"
                  spellCheck={false}
                  className="flex-1 min-w-0 bg-transparent font-mono text-sm outline-none placeholder:text-faint/70"
                />
                {addrValid && <Check width={18} height={18} className="text-positive" />}
              </div>
              {addr.length > 0 && !addrValid && (
                <div className="mt-2.5 flex items-start gap-2 text-sm font-semibold text-danger animate-fade-in">
                  <Alert width={16} height={16} className="shrink-0 mt-0.5" />
                  <span>That doesn’t look like a valid wallet address (0x + 40 characters).</span>
                </div>
              )}
              <p className="mt-2.5 text-xs text-muted leading-snug">
                Use this for an exchange deposit or someone without a SafeSend name. You’ll
                confirm it once; then it’s pinned and you pay by the name you give it.
              </p>
            </>
          )}

          <label className="mt-5 text-sm font-bold text-muted">Save them as</label>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Mom, Coinbase, Landlord…"
            className="mt-2 rounded-2xl border-2 border-line bg-surface px-4 h-14 font-semibold outline-none focus:border-brand transition placeholder:text-faint/70"
            maxLength={24}
          />

          <div className="mt-auto pt-6">
            <Button block disabled={!valid} onClick={() => setStep("confirm")}>
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* STEP 2 — confirm (name: safety check / address: double-check) */}
      {step === "confirm" && mode === "name" && (
        <div className="flex-1 flex flex-col px-6">
          <div className="flex flex-col items-center text-center mt-2">
            <Avatar name={inspect.normalized} size={72} />
            <div className="mt-3 text-xl font-extrabold">{label}</div>
            <div className="text-muted">{inspect.normalized}</div>
          </div>

          <Card className="mt-7 p-5">
            <div className="flex items-center gap-2 font-bold">
              <ShieldCheck width={20} height={20} className="text-brand" /> One-time safety
              check
            </div>
            <ol className="mt-4 space-y-4">
              <Stepi n={1} title="We send a tiny test">
                SafeSend sends {label} a free “Safety” token — no real money.
              </Stepi>
              <Stepi n={2} title={`${label} taps Accept`}>
                This proves it’s really them and locks in their address.
              </Stepi>
              <Stepi n={3} title="You’re cleared to pay">
                From then on, paying {label} is instant and safe.
              </Stepi>
            </ol>
          </Card>

          <div className="mt-auto pt-6">
            <Button block icon={<Send width={19} height={19} />} onClick={startVerification}>
              Send safety check
            </Button>
          </div>
        </div>
      )}

      {step === "confirm" && mode === "address" && (
        <div className="flex-1 flex flex-col px-6">
          <div className="flex flex-col items-center text-center mt-2">
            <Avatar name={addr} size={72} />
            <div className="mt-3 text-xl font-extrabold">{label}</div>
          </div>

          <Card className="mt-7 p-5">
            <div className="flex items-center gap-2 font-bold">
              <Wallet width={20} height={20} className="text-brand" /> Double-check the address
            </div>
            <p className="text-sm text-muted mt-1 leading-snug">
              Payments can’t be reversed once the safety window passes. Make sure every
              character matches.
            </p>
            <div className="mt-4 rounded-2xl bg-ink/[0.05] p-3 font-mono text-sm break-all leading-relaxed select-all">
              {addr}
            </div>
            <button
              onClick={() => setAddrAck((v) => !v)}
              className={cn(
                "mt-4 w-full flex items-center gap-3 rounded-2xl p-3 border-2 text-left transition",
                addrAck ? "border-brand bg-brand-soft/50" : "border-line"
              )}
            >
              <span
                className={cn(
                  "grid place-items-center h-6 w-6 rounded-md border-2 shrink-0",
                  addrAck ? "bg-brand border-brand text-brand-ink" : "border-faint"
                )}
              >
                {addrAck && <Check width={15} height={15} />}
              </span>
              <span className="text-sm font-semibold">
                I’ve checked this address is correct.
              </span>
            </button>
          </Card>

          <div className="mt-auto pt-6">
            <Button block disabled={!addrAck} icon={<ShieldCheck width={19} height={19} />} onClick={addAddress}>
              Add {label}
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3 — waiting (name mode only) */}
      {step === "waiting" && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
          <div className="relative grid place-items-center h-24 w-24">
            <span className="absolute inset-0 rounded-full bg-brand/15 animate-ping" />
            <span className="relative grid place-items-center h-20 w-20 rounded-full bg-brand-soft text-brand">
              <Send width={34} height={34} />
            </span>
          </div>
          <h1 className="mt-7 text-2xl font-extrabold">Safety check sent</h1>
          <p className="mt-2 text-muted leading-snug max-w-[280px]">
            Ask <b>{label}</b> to open SafeSend and tap <b>Accept</b>. We’ll let you know the
            moment they do.
          </p>

          <div className="mt-10 w-full max-w-xs space-y-3">
            <Button block onClick={simulateAccept}>
              Simulate {label} accepting (demo)
            </Button>
            <Button block variant="ghost" onClick={() => router.push("/contacts")}>
              I’ll wait
            </Button>
          </div>
        </div>
      )}

      {/* STEP 4 — done */}
      {step === "done" && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8 animate-fade-in">
          <div className="relative grid place-items-center">
            <Confetti />
            <SuccessCheck size={96} />
          </div>
          <h1 className="mt-6 text-2xl font-extrabold">
            {mode === "address" ? `${label} is ready` : `${label} is verified!`}
          </h1>
          <p className="mt-2 text-muted leading-snug max-w-[280px]">
            {mode === "address"
              ? `Their address is pinned. There’s a short safety hold, and your first payment to ${label} can be undone.`
              : `There’s a short safety hold on brand-new contacts. After that, you can pay ${label} anytime.`}
          </p>
          <div className="mt-8 w-full max-w-xs space-y-3">
            <Button block onClick={() => router.push("/contacts")}>
              View people
            </Button>
            <Button block variant="ghost" onClick={() => router.push("/")}>
              Back home
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}

function Stepi({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid place-items-center h-7 w-7 rounded-full bg-brand text-brand-ink text-sm font-bold shrink-0">
        {n}
      </span>
      <div>
        <div className="font-bold leading-tight">{title}</div>
        <div className="text-sm text-muted leading-snug">{children}</div>
      </div>
    </li>
  );
}
