"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useDocTitle } from "@/lib/useDocTitle";
import { sanitizeAmount, usd } from "@/lib/format";
import type { Cadence, Contact } from "@/lib/types";
import { Avatar, Button, Card, ConfirmSheet, Sheet } from "@/components/ui";
import { Splash } from "@/components/feature";
import { ChevronLeft, Clock, Plus, ShieldCheck } from "@/components/icons";
import { cn } from "@/lib/cn";

function nextLabel(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function ScheduledPage() {
  const router = useRouter();
  const { state, ready, dispatch, toast } = useStore();
  const [adding, setAdding] = useState(false);
  const [pickId, setPickId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [cadence, setCadence] = useState<Cadence>("monthly");
  const [cancelId, setCancelId] = useState<{ id: string; label: string } | null>(null);
  useDocTitle("Scheduled · SafeSend");

  if (!ready) return <Splash />;

  const schedules = state.schedules ?? [];
  const verified = state.contacts.filter((c) => c.status === "verified");
  const amt = parseFloat(amount || "0") || 0;
  const canCreate = !!pickId && amt > 0;

  function reset() {
    setAdding(false);
    setPickId(null);
    setAmount("");
    setCadence("monthly");
  }

  function create() {
    if (!canCreate) return;
    dispatch({ type: "addSchedule", contactId: pickId!, amountUsd: amt, cadence });
    toast("Recurring payment set up", "success");
    reset();
  }

  return (
    <main className="flex-1 overflow-y-auto no-scrollbar pb-28">
      <div className="flex items-center justify-between px-5 pt-5 mb-2">
        <button
          onClick={() => router.back()}
          className="grid place-items-center h-10 w-10 rounded-full bg-ink/[0.06] active:scale-90 transition"
          aria-label="Back"
        >
          <ChevronLeft width={20} height={20} />
        </button>
        <div className="font-bold">Scheduled</div>
        <span className="w-10" />
      </div>

      <header className="px-5 pt-2 pb-4">
        <h1 className="text-2xl font-extrabold">Recurring payments</h1>
        <p className="text-muted text-sm mt-1 leading-snug">
          Set up rent, payroll, or subscriptions once — they go out on schedule to a
          verified contact, with the same safety checks.
        </p>
      </header>

      <section className="px-5 space-y-3">
        {schedules.length === 0 ? (
          <div className="mt-10 flex flex-col items-center text-center text-muted">
            <div className="grid place-items-center h-16 w-16 rounded-3xl bg-brand-soft text-brand">
              <Clock width={30} height={30} />
            </div>
            <p className="mt-4 font-semibold text-ink">No recurring payments yet</p>
            <p className="text-sm">Great for rent, payroll, or subscriptions.</p>
          </div>
        ) : (
          schedules.map((s) => (
            <Card key={s.id} className="p-4 flex items-center gap-3">
              <Avatar name={s.name} size={48} />
              <div className="flex-1 min-w-0">
                <div className="font-bold leading-tight truncate">
                  {s.label} · {usd(s.amountUsd)}
                </div>
                <div className="text-sm text-muted capitalize">
                  {s.cadence} · next {nextLabel(s.nextTs)}
                </div>
              </div>
              <button
                onClick={() => setCancelId({ id: s.id, label: s.label })}
                className="text-sm font-bold text-danger px-3 h-9 rounded-xl bg-danger/10 active:scale-95 transition"
              >
                Cancel
              </button>
            </Card>
          ))
        )}

        <Button
          block
          variant="secondary"
          icon={<Plus width={19} height={19} />}
          onClick={() => setAdding(true)}
          className="mt-2"
        >
          Add recurring payment
        </Button>
      </section>

      {/* Add sheet */}
      <Sheet open={adding} onClose={reset} title="New recurring payment">
        {verified.length === 0 ? (
          <p className="text-muted text-sm py-4">
            Verify a contact first — recurring payments can only go to people you’ve
            confirmed.
          </p>
        ) : (
          <div className="space-y-5 pt-1">
            <div>
              <div className="text-sm font-bold text-muted mb-2">To</div>
              <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
                {verified.map((c: Contact) => (
                  <button
                    key={c.id}
                    onClick={() => setPickId(c.id)}
                    className="flex flex-col items-center gap-1.5 shrink-0 w-16"
                  >
                    <span
                      className={cn(
                        "rounded-2xl p-0.5 transition",
                        pickId === c.id ? "ring-2 ring-brand" : "ring-0"
                      )}
                    >
                      <Avatar name={c.name} size={52} />
                    </span>
                    <span className="text-xs font-semibold truncate w-full text-center">
                      {c.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-sm font-bold text-muted mb-2">Amount</div>
              <div className="flex items-center rounded-2xl border-2 border-line bg-bg px-4 h-14 focus-within:border-brand transition">
                <span className="text-2xl font-extrabold text-faint mr-1">$</span>
                <input
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(sanitizeAmount(e.target.value))}
                  placeholder="0"
                  className="flex-1 min-w-0 bg-transparent text-2xl font-extrabold outline-none placeholder:text-faint/60 tnum"
                />
              </div>
            </div>

            <div>
              <div className="text-sm font-bold text-muted mb-2">How often</div>
              <div className="flex gap-1.5 rounded-2xl bg-ink/[0.05] p-1">
                {(["weekly", "monthly"] as Cadence[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setCadence(c)}
                    className={cn(
                      "flex-1 h-11 rounded-xl text-sm font-bold capitalize transition",
                      cadence === c ? "bg-surface text-ink shadow-card" : "text-muted"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs text-muted">
              <ShieldCheck width={14} height={14} className="text-positive" /> Only goes to
              verified, pinned contacts
            </div>

            <Button block disabled={!canCreate} onClick={create}>
              Set up recurring payment
            </Button>
          </div>
        )}
      </Sheet>

      <ConfirmSheet
        open={!!cancelId}
        onClose={() => setCancelId(null)}
        onConfirm={() => {
          if (cancelId) {
            dispatch({ type: "cancelSchedule", id: cancelId.id });
            toast("Recurring payment cancelled");
          }
        }}
        title={`Cancel ${cancelId?.label ?? ""} recurring payment?`}
        body="No more automatic payments will be sent. You can set it up again anytime."
        confirmLabel="Cancel it"
        danger
      />
    </main>
  );
}
