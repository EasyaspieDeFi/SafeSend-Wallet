"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { checkSend, useStore } from "@/lib/store";
import { useDocTitle } from "@/lib/useDocTitle";
import { haptics } from "@/lib/haptics";
import { shortAddress, usd } from "@/lib/format";
import { PRACTICE_CAP_USD, type Contact } from "@/lib/types";
import { Avatar, Button, Card, Chip } from "@/components/ui";
import { Confetti, SuccessCheck } from "@/components/ui";
import { VerifiedPill, Splash } from "@/components/feature";
import {
  Alert,
  ChevronLeft,
  Clock,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "@/components/icons";
import { cn } from "@/lib/cn";

type Step = "who" | "amount" | "review" | "done";

/** Adds thousands separators to the live amount entry, preserving a trailing
 *  decimal point/digits as typed (e.g. "1234.5" -> "1,234.5"). */
function formatAmount(s: string): string {
  if (!s) return "0";
  const [int, dec] = s.split(".");
  const intF = (int || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec !== undefined ? `${intF}.${dec}` : intF;
}

function SendInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, ready, dispatch, contactById } = useStore();

  const initialTo = params.get("to") || undefined;
  const [contactId, setContactId] = useState<string | undefined>(initialTo);
  const [step, setStep] = useState<Step>(initialTo ? "amount" : "who");
  const [amountStr, setAmountStr] = useState("");
  const [note, setNote] = useState("");
  const [ackAnomaly, setAckAnomaly] = useState(false);
  const [query, setQuery] = useState("");
  const [recurringSet, setRecurringSet] = useState(false);
  const sendingRef = useRef(false); // guards against double-submit (double-tap)

  const contact = contactById(contactId);
  const amount = parseFloat(amountStr || "0") || 0;

  const check = useMemo(
    () => (contact ? checkSend(state, contact, amount) : null),
    [state, contact, amount]
  );
  useDocTitle("Send money · SafeSend");

  if (!ready) return <Splash />;

  const wasFirstSend =
    contact &&
    !state.txs.some(
      (t) => t.contactId === contact.id && t.type === "sent" && t.status === "completed"
    );

  function close() {
    router.push("/");
  }

  function confirmSend() {
    if (!contact || sendingRef.current) return; // block double-tap double-send
    sendingRef.current = true;
    dispatch({ type: "send", contactId: contact.id, amountUsd: amount, note: note.trim() || undefined });
    haptics.success();
    setStep("done");
  }

  // ----------------------------------------------------------- WHO
  if (step === "who") {
    const verified = state.contacts.filter((c) => c.status === "verified");
    const others = state.contacts.filter((c) => c.status !== "verified");
    const match = (c: Contact) =>
      (c.label + c.name).toLowerCase().includes(query.toLowerCase());

    // Recently-paid, verified contacts for a one-tap shortcut row.
    const recentIds: string[] = [];
    for (const t of state.txs) {
      if (t.type === "sent" && t.contactId && !recentIds.includes(t.contactId)) {
        recentIds.push(t.contactId);
      }
    }
    const recent = recentIds
      .map((id) => contactById(id))
      .filter((c): c is Contact => !!c && c.status === "verified")
      .slice(0, 4);

    return (
      <Flow title="Send money" onClose={close}>
        <div className="px-5">
          <div className="flex items-center rounded-2xl bg-ink/[0.05] px-4 h-12">
            <Search width={19} height={19} className="text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people"
              className="flex-1 bg-transparent outline-none ml-2 font-medium"
            />
          </div>

          {!query && recent.length > 0 && (
            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wide text-faint px-1 mb-2">
                Recent
              </div>
              <div className="flex gap-4 overflow-x-auto no-scrollbar px-1">
                {recent.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setContactId(c.id);
                      setStep("amount");
                    }}
                    className="flex flex-col items-center gap-1.5 shrink-0 w-16"
                  >
                    <Avatar name={c.name} size={52} />
                    <span className="text-xs font-semibold truncate w-full text-center">
                      {c.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <Link
            href="/contacts/add"
            className="mt-4 flex items-center gap-3 px-3 py-3 rounded-2xl active:bg-ink/[0.04] transition"
          >
            <span className="grid place-items-center h-12 w-12 rounded-2xl bg-brand-soft text-brand">
              <Plus width={22} height={22} />
            </span>
            <span className="font-bold">Add someone new</span>
          </Link>

          <div className="mt-2 space-y-1">
            {verified.filter(match).map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setContactId(c.id);
                  setStep("amount");
                }}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-2xl active:bg-ink/[0.04] transition text-left"
              >
                <Avatar name={c.name} size={48} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold truncate">{c.label}</div>
                  <div className="text-sm text-muted truncate">
                    {c.isAddress ? shortAddress(c.address) : c.name}
                  </div>
                </div>
                <VerifiedPill isAddress={c.isAddress} />
              </button>
            ))}

            {others.filter(match).length > 0 && (
              <div className="pt-4 pb-1 px-3 text-xs font-bold uppercase tracking-wide text-faint">
                Not ready yet
              </div>
            )}
            {others.filter(match).map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-2xl opacity-60"
              >
                <Avatar name={c.name} size={48} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold truncate">{c.label}</div>
                  <div className="text-sm text-muted truncate">{c.name}</div>
                </div>
                <Chip tone={c.status === "suspended" ? "danger" : "warning"}>
                  {c.status === "suspended" ? "Frozen" : "Verifying"}
                </Chip>
              </div>
            ))}

            {query &&
              verified.filter(match).length === 0 &&
              others.filter(match).length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-muted">
                  No people match “{query}”. Add them with the button above.
                </p>
              )}
          </div>
        </div>
      </Flow>
    );
  }

  if (!contact) {
    setStep("who");
    return <Splash />;
  }

  // ----------------------------------------------------------- AMOUNT
  if (step === "amount") {
    const overMax =
      state.account.practiceMode && amount > PRACTICE_CAP_USD ? true : false;
    const canContinue = amount > 0 && check?.ok;

    return (
      <Flow
        title=""
        onBack={initialTo ? undefined : () => setStep("who")}
        onClose={close}
      >
        <div className="flex-1 flex flex-col px-6">
          {/* recipient */}
          <div className="flex flex-col items-center gap-2 mt-2">
            <Avatar name={contact.name} size={64} />
            <div className="text-center">
              <div className="font-extrabold text-lg leading-tight">{contact.label}</div>
              <div className="text-sm text-muted">
                {contact.isAddress ? shortAddress(contact.address) : contact.name}
              </div>
            </div>
            <VerifiedPill isAddress={contact.isAddress} />
          </div>

          {/* amount */}
          <div className="flex-1 flex flex-col items-center justify-center">
            <div
              className={cn(
                "font-extrabold tnum tracking-tight transition-colors",
                amount > 0 ? "text-ink" : "text-faint",
                formatAmount(amountStr).length > 7 ? "text-5xl" : "text-7xl"
              )}
            >
              ${formatAmount(amountStr)}
            </div>
            <div className="mt-2 text-sm text-muted">
              {usd(state.account.balanceUsd)} available
            </div>
            {check && !check.ok && amount > 0 && (
              <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-danger animate-fade-in">
                <Alert width={15} height={15} /> {check.reason}
              </div>
            )}

            {amount === 0 && contact.lastAmountUsd ? (
              <button
                onClick={() => setAmountStr(String(contact.lastAmountUsd))}
                className="mt-3 text-sm font-semibold text-brand active:opacity-70 transition"
              >
                You usually send {contact.label} {usd(contact.lastAmountUsd)} · tap to use
              </button>
            ) : null}

            <div className="mt-5 flex gap-2">
              {[10, 25, 50].map((q) => (
                <button
                  key={q}
                  onClick={() => setAmountStr(String(q))}
                  className="px-4 h-9 rounded-full bg-ink/[0.06] text-sm font-bold active:scale-95 transition"
                >
                  ${q}
                </button>
              ))}
              <button
                onClick={() => setAmountStr(String(Math.floor(state.account.balanceUsd * 100) / 100))}
                className="px-4 h-9 rounded-full bg-brand-soft text-brand text-sm font-bold active:scale-95 transition"
              >
                Max
              </button>
            </div>
          </div>

          {/* note */}
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What's it for? (optional)"
            className="w-full bg-ink/[0.05] rounded-2xl px-4 h-12 outline-none font-medium text-center placeholder:text-faint mb-3"
            maxLength={40}
          />

          <Keypad value={amountStr} onChange={setAmountStr} />

          <Button
            block
            disabled={!canContinue}
            onClick={() => {
              setAckAnomaly(false);
              setStep("review");
            }}
            className="mt-3 mb-2"
          >
            Review
          </Button>
        </div>
      </Flow>
    );
  }

  // ----------------------------------------------------------- REVIEW
  if (step === "review") {
    const showAnomaly = check?.ok && check.anomaly;
    const confirmEnabled = !showAnomaly || ackAnomaly;

    return (
      <Flow title="Check and confirm" onBack={() => setStep("amount")} onClose={close}>
        <div className="px-6 flex-1 flex flex-col">
          <Card className="p-6 flex flex-col items-center text-center">
            <div className="text-sm font-semibold text-muted">You're sending</div>
            <div className="text-5xl font-extrabold tnum mt-1">{usd(amount)}</div>
            <div className="mt-5 flex items-center gap-3 w-full justify-center">
              <Avatar name={contact.name} size={44} />
              <div className="text-left">
                <div className="font-bold leading-tight">{contact.label}</div>
                <div className="text-sm text-muted">
                  {contact.isAddress ? shortAddress(contact.address) : contact.name}
                </div>
              </div>
            </div>
            <div className="mt-3">
              <VerifiedPill isAddress={contact.isAddress} />
            </div>
            {note.trim() && (
              <div className="mt-4 text-sm text-muted">“{note.trim()}”</div>
            )}
          </Card>

          {wasFirstSend && (
            <InfoNote icon={<Clock width={18} height={18} />} tone="brand">
              <b>First time paying {contact.label}.</b> We’ll hold this for 45
              seconds so you can undo it — just in case.
            </InfoNote>
          )}

          {showAnomaly && (
            <button
              onClick={() => setAckAnomaly((v) => !v)}
              className={cn(
                "mt-3 w-full text-left rounded-2xl p-4 flex gap-3 border-2 transition",
                ackAnomaly ? "border-warning bg-warning/10" : "border-warning/40 bg-warning/5"
              )}
            >
              <Alert width={20} height={20} className="text-warning shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-bold text-warning">This is much larger than usual</div>
                <div className="text-ink/70">
                  You normally send {contact.label} less. Tap to confirm {usd(amount)} is
                  correct.
                </div>
              </div>
              <span
                className={cn(
                  "shrink-0 mt-0.5 grid place-items-center h-6 w-6 rounded-full border-2",
                  ackAnomaly ? "bg-warning border-warning text-white" : "border-warning/50"
                )}
              >
                {ackAnomaly && <span className="text-xs font-bold">✓</span>}
              </span>
            </button>
          )}

          <div className="mt-auto pb-2 pt-5">
            <div className="flex items-center justify-center gap-1.5 text-xs text-faint mb-3">
              <ShieldCheck width={14} height={14} /> Going to a verified, pinned address
            </div>
            <Button block disabled={!confirmEnabled} onClick={confirmSend}>
              Send {usd(amount)}
            </Button>
          </div>
        </div>
      </Flow>
    );
  }

  // ----------------------------------------------------------- DONE
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-8 text-center animate-fade-in">
      <div className="relative grid place-items-center">
        <Confetti />
        <SuccessCheck size={96} />
      </div>
      <h1 className="mt-6 text-2xl font-extrabold">
        {wasFirstSend ? "On its way" : "Sent!"}
      </h1>
      <p className="mt-2 text-muted leading-snug">
        {wasFirstSend ? (
          <>
            {usd(amount)} to <b>{contact.label}</b> is in a 45-second safety hold. You can
            undo it from the home screen.
          </>
        ) : (
          <>
            {usd(amount)} sent to <b>{contact.label}</b>.
          </>
        )}
      </p>
      <div className="mt-8 w-full max-w-xs space-y-3">
        {recurringSet ? (
          <div className="flex items-center justify-center gap-1.5 text-sm font-semibold text-brand">
            <ShieldCheck width={16} height={16} /> Monthly payment to {contact.label} set up
          </div>
        ) : (
          <Button
            block
            variant="secondary"
            icon={<Clock width={18} height={18} />}
            onClick={() => {
              dispatch({
                type: "addSchedule",
                contactId: contact.id,
                amountUsd: amount,
                cadence: "monthly",
              });
              setRecurringSet(true);
              haptics.success();
            }}
          >
            Make this monthly
          </Button>
        )}
        <Button block onClick={() => router.push("/")}>
          Done
        </Button>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------- helpers

function Flow({
  title,
  children,
  onClose,
  onBack,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  onBack?: () => void;
}) {
  return (
    <main className="flex-1 flex flex-col pt-5 pb-4 animate-fade-in">
      <div className="flex items-center justify-between px-5 mb-3">
        {onBack ? (
          <button
            onClick={onBack}
            className="grid place-items-center h-10 w-10 rounded-full bg-ink/[0.06] active:scale-90 transition"
            aria-label="Back"
          >
            <ChevronLeft width={20} height={20} />
          </button>
        ) : (
          <span className="w-10" />
        )}
        <div className="font-bold">{title}</div>
        <button
          onClick={onClose}
          className="grid place-items-center h-10 w-10 rounded-full bg-ink/[0.06] active:scale-90 transition"
          aria-label="Close"
        >
          <X width={20} height={20} />
        </button>
      </div>
      {children}
    </main>
  );
}

function InfoNote({
  children,
  icon,
  tone = "brand",
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  tone?: "brand";
}) {
  return (
    <div className="mt-3 rounded-2xl bg-brand-soft/60 p-4 flex gap-3">
      <span className="text-brand shrink-0 mt-0.5">{icon}</span>
      <p className="text-sm text-ink/80 leading-snug">{children}</p>
    </div>
  );
}

function Keypad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  function press(k: string) {
    if (k === "<") {
      onChange(value.slice(0, -1));
      return;
    }
    if (k === ".") {
      if (value.includes(".")) return;
      onChange(value === "" ? "0." : value + ".");
      return;
    }
    // limit to 2 decimals
    if (value.includes(".") && value.split(".")[1]?.length >= 2) return;
    if (value === "0" && k !== ".") {
      onChange(k);
      return;
    }
    if (value.replace(".", "").length >= 7) return;
    onChange(value + k);
  }

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "<"];
  return (
    <div className="grid grid-cols-3 gap-1">
      {keys.map((k) => (
        <button
          key={k}
          onClick={() => press(k)}
          aria-label={k === "<" ? "Delete" : k}
          className="h-14 rounded-2xl text-2xl font-bold text-ink active:bg-ink/[0.06] transition grid place-items-center"
        >
          {k === "<" ? "⌫" : k}
        </button>
      ))}
    </div>
  );
}

export default function SendPage() {
  return (
    <Suspense fallback={<Splash />}>
      <SendInner />
    </Suspense>
  );
}
