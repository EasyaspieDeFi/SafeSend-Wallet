"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui";
import {
  ActivityRow,
  PendingEscrowCard,
  SectionTitle,
  Splash,
  TxReceiptSheet,
} from "@/components/feature";
import { Clock, Search } from "@/components/icons";
import { useDocTitle } from "@/lib/useDocTitle";
import { dateBucket } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Tx } from "@/lib/types";

type Filter = "all" | "sent" | "received";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "sent", label: "Sent" },
  { key: "received", label: "Received" },
];

export default function ActivityPage() {
  const { state, ready } = useStore();
  const [openTx, setOpenTx] = useState<Tx | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  useDocTitle("Activity · SafeSend");
  if (!ready) return <Splash />;

  const q = query.trim().toLowerCase();
  const pending = state.txs.filter((t) => t.status === "pending_escrow");
  const rest = state.txs
    .filter((t) => t.status !== "pending_escrow")
    .filter((t) => filter === "all" || t.type === filter)
    .filter(
      (t) =>
        !q ||
        `${t.name} ${t.label ?? ""} ${t.note ?? ""}`.toLowerCase().includes(q)
    );

  // Group into ordered date buckets (txs are already newest-first).
  const groups: { label: string; items: Tx[] }[] = [];
  for (const tx of rest) {
    const label = dateBucket(tx.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(tx);
    else groups.push({ label, items: [tx] });
  }

  const nothing = state.txs.filter((t) => t.status !== "pending_escrow").length === 0;

  return (
    <main className="flex-1 overflow-y-auto no-scrollbar pb-28">
      <header className="px-5 pt-6 pb-3">
        <h1 className="text-2xl font-extrabold">Activity</h1>
      </header>

      {pending.length > 0 && (
        <section className="px-5 mb-5 space-y-3">
          <SectionTitle>Can still undo</SectionTitle>
          {pending.map((tx) => (
            <PendingEscrowCard key={tx.id} tx={tx} />
          ))}
        </section>
      )}

      {nothing && pending.length === 0 ? (
        <div className="mt-20 flex flex-col items-center text-center text-muted">
          <div className="grid place-items-center h-16 w-16 rounded-3xl bg-ink/[0.05] text-faint">
            <Clock width={30} height={30} />
          </div>
          <p className="mt-4 font-semibold">No activity yet</p>
          <p className="text-sm">Your payments will show up here.</p>
        </div>
      ) : (
        <>
          {/* Search */}
          <div className="px-5 mb-3">
            <div className="flex items-center rounded-2xl bg-ink/[0.05] px-4 h-11">
              <Search width={18} height={18} className="text-faint" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search payments"
                className="flex-1 bg-transparent outline-none ml-2 font-medium text-sm"
              />
            </div>
          </div>

          {/* Filter */}
          <div className="px-5 mb-3">
            <div className="flex gap-1.5 rounded-2xl bg-ink/[0.05] p-1">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    "flex-1 h-9 rounded-xl text-sm font-bold transition",
                    filter === f.key ? "bg-surface text-ink shadow-card" : "text-muted"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <section className="px-5 space-y-5">
            {groups.length === 0 ? (
              <p className="text-center text-muted text-sm py-10">
                {q ? `No payments match “${query}”.` : `No ${filter} payments yet.`}
              </p>
            ) : (
              groups.map((g) => (
                <div key={g.label}>
                  <SectionTitle>{g.label}</SectionTitle>
                  <Card className="px-3 py-1 divide-y divide-line/70">
                    {g.items.map((tx) => (
                      <ActivityRow key={tx.id} tx={tx} onClick={() => setOpenTx(tx)} />
                    ))}
                  </Card>
                </div>
              ))
            )}
          </section>
        </>
      )}

      <TxReceiptSheet tx={openTx} onClose={() => setOpenTx(null)} />
    </main>
  );
}
