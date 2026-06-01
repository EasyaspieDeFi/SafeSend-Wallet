"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { useDocTitle } from "@/lib/useDocTitle";
import { useCountUp } from "@/lib/useCountUp";
import type { Tx } from "@/lib/types";
import { eth, usd, usdToEth } from "@/lib/format";
import { Avatar, Button, Card } from "@/components/ui";
import {
  ActivityRow,
  PendingEscrowCard,
  SectionTitle,
  Splash,
  TxReceiptSheet,
} from "@/components/feature";
import {
  ArrowDownLeft,
  Bolt,
  ChevronRight,
  Clock,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "@/components/icons";

export default function HomePage() {
  const { state, ready } = useStore();
  const router = useRouter();
  const [openTx, setOpenTx] = useState<Tx | null>(null);
  const [demoNotice, setDemoNotice] = useState(false);
  useDocTitle("SafeSend");
  const shownBalance = useCountUp(state.account.balanceUsd);

  useEffect(() => {
    if (ready && !state.account.onboarded) router.replace("/welcome");
  }, [ready, state.account.onboarded, router]);

  useEffect(() => {
    setDemoNotice(localStorage.getItem("safesend-demo-dismissed") !== "1");
  }, []);

  if (!ready || !state.account.onboarded) return <Splash />;

  const { account, contacts, txs } = state;
  const schedules = [...(state.schedules ?? [])].sort((a, b) => a.nextTs - b.nextTs);
  const nextSchedule = schedules[0];
  const pending = txs.filter((t) => t.status === "pending_escrow");
  const recent = txs.slice(0, 4);
  const payable = contacts
    .filter((c) => c.status === "verified")
    .sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite))
    .slice(0, 5);
  const firstName = account.name.split(".")[0];
  const hr = new Date().getHours();
  const greeting = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";

  return (
    <main className="flex-1 overflow-y-auto no-scrollbar pb-28">
      {/* Header */}
      <header className="px-5 pt-6 pb-3 flex items-center justify-between">
        <div>
          <div className="text-sm text-muted">{greeting}</div>
          <h1 className="text-xl font-extrabold capitalize">{firstName}</h1>
        </div>
        <Link href="/settings" aria-label="Your profile and settings">
          <Avatar name={account.name} size={44} />
        </Link>
      </header>

      {/* First-run orientation */}
      {demoNotice && (
        <div className="px-5 mb-3">
          <div className="flex items-start gap-2.5 rounded-2xl bg-brand-soft/70 px-4 py-3">
            <Sparkles width={18} height={18} className="text-brand shrink-0 mt-0.5" />
            <p className="text-sm text-ink/80 leading-snug flex-1">
              This is a live demo with sample contacts and balance. Everything works — try
              sending, undoing, or adding someone.
            </p>
            <button
              onClick={() => {
                localStorage.setItem("safesend-demo-dismissed", "1");
                setDemoNotice(false);
              }}
              aria-label="Dismiss"
              className="grid place-items-center h-6 w-6 rounded-full text-muted shrink-0 active:scale-90 transition"
            >
              <X width={16} height={16} />
            </button>
          </div>
        </div>
      )}

      {/* Balance */}
      <section className="px-5">
        <Card className="relative overflow-hidden p-5 text-white border-0 shadow-float bg-[linear-gradient(135deg,rgb(10_127_89),rgb(14_116_144))]">
          <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <div className="absolute right-10 top-16 h-24 w-24 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-center gap-1.5 text-white/80 text-sm font-medium">
              <ShieldCheck width={15} height={15} /> Protected balance
            </div>
            <div className="mt-1 text-[44px] leading-none font-extrabold tnum">
              ${Math.round(shownBalance).toLocaleString("en-US")}
            </div>
            <div className="mt-1.5 text-white/70 text-sm tnum">
              ≈ {eth(usdToEth(account.balanceUsd))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                onClick={() => router.push("/send")}
                className="h-12 rounded-2xl bg-white text-brand font-bold flex items-center justify-center gap-2 active:scale-[0.97] transition"
              >
                <Send width={19} height={19} /> Send
              </button>
              <button
                onClick={() => router.push("/receive")}
                className="h-12 rounded-2xl bg-white/15 text-white font-bold flex items-center justify-center gap-2 active:scale-[0.97] transition backdrop-blur"
              >
                <ArrowDownLeft width={19} height={19} /> Receive
              </button>
            </div>
          </div>
        </Card>
      </section>

      {/* Practice-mode notice */}
      {account.practiceMode && (
        <div className="px-5 mt-3">
          <div className="flex items-center gap-2 rounded-2xl bg-warning/12 text-warning px-4 py-2.5 text-sm font-semibold">
            <Bolt width={16} height={16} /> Practice mode is on — payments are capped at $5.
          </div>
        </div>
      )}

      {/* Pending escrow (undo window) */}
      {pending.length > 0 && (
        <section className="px-5 mt-4 space-y-3">
          {pending.map((tx) => (
            <PendingEscrowCard key={tx.id} tx={tx} />
          ))}
        </section>
      )}

      {/* Upcoming recurring payment */}
      {nextSchedule && (
        <section className="px-5 mt-4">
          <Link href="/scheduled">
            <Card className="p-4 flex items-center gap-3 active:scale-[0.99] transition">
              <span className="grid place-items-center h-11 w-11 rounded-2xl bg-brand-soft text-brand shrink-0">
                <Clock width={22} height={22} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-bold leading-tight truncate">
                  Upcoming · {nextSchedule.label} {usd(nextSchedule.amountUsd)}
                </div>
                <div className="text-sm text-muted capitalize">
                  {nextSchedule.cadence} · next{" "}
                  {new Date(nextSchedule.nextTs).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </div>
              </div>
              <ChevronRight width={18} height={18} className="text-faint shrink-0" />
            </Card>
          </Link>
        </section>
      )}

      {/* Quick send to verified people */}
      <section className="px-5 mt-6">
        <SectionTitle
          action={
            <Link href="/contacts" className="text-sm font-bold text-brand">
              See all
            </Link>
          }
        >
          Pay someone
        </SectionTitle>
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1 px-1">
          <Link
            href="/contacts/add"
            className="flex flex-col items-center gap-2 shrink-0 w-16"
          >
            <span className="grid place-items-center h-14 w-14 rounded-2xl border-2 border-dashed border-line text-faint">
              <Plus width={22} height={22} />
            </span>
            <span className="text-xs font-semibold text-muted">Add</span>
          </Link>
          {payable.map((c) => (
            <button
              key={c.id}
              onClick={() => router.push(`/send?to=${c.id}`)}
              className="flex flex-col items-center gap-2 shrink-0 w-16"
            >
              <span className="relative">
                <Avatar name={c.name} size={56} />
                {c.favorite && (
                  <span className="absolute -top-1 -right-1 grid place-items-center h-5 w-5 rounded-full bg-surface shadow-card">
                    <Star width={12} height={12} fill="currentColor" className="text-warning" />
                  </span>
                )}
              </span>
              <span className="text-xs font-semibold truncate w-full text-center">
                {c.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recent activity */}
      <section className="px-5 mt-6">
        <SectionTitle
          action={
            <Link href="/activity" className="text-sm font-bold text-brand">
              See all
            </Link>
          }
        >
          Recent activity
        </SectionTitle>
        <Card className="px-3 py-1 divide-y divide-line/70">
          {recent.length === 0 ? (
            <div className="py-8 text-center text-muted text-sm">No activity yet.</div>
          ) : (
            recent.map((tx) => (
              <ActivityRow key={tx.id} tx={tx} onClick={() => setOpenTx(tx)} />
            ))
          )}
        </Card>
      </section>

      <TxReceiptSheet tx={openTx} onClose={() => setOpenTx(null)} />
    </main>
  );
}
