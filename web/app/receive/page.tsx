"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useDocTitle } from "@/lib/useDocTitle";
import { sanitizeAmount } from "@/lib/format";
import { Avatar, Button, Card } from "@/components/ui";
import { Splash } from "@/components/feature";
import { AtSign, Check, Copy, Heart, Send, ShieldCheck, X } from "@/components/icons";
import { haptics } from "@/lib/haptics";
import { cn } from "@/lib/cn";

export default function ReceivePage() {
  const router = useRouter();
  const { state, ready, dispatch, toast } = useStore();
  const [amount, setAmount] = useState("");
  const [copied, setCopied] = useState(false);
  useDocTitle("Get paid · SafeSend");

  if (!ready) return <Splash />;
  const { account } = state;
  const amt = parseFloat(amount || "0") || 0;

  async function copyName() {
    try {
      await navigator.clipboard.writeText(account.name);
      setCopied(true);
      haptics.tap();
      toast("Name copied", "success");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast("Couldn't copy", "danger");
    }
  }

  async function invite() {
    const msg =
      "I'm using SafeSend — a wallet that sends money to people by name, not confusing addresses. It's the easiest way to start with crypto. Join me 👉 https://safesend.app";
    try {
      if (navigator.share) await navigator.share({ title: "Join me on SafeSend", text: msg });
      else {
        await navigator.clipboard.writeText(msg);
        toast("Invite copied to share", "success");
      }
    } catch {
      /* dismissed */
    }
  }

  async function share() {
    const msg = amt
      ? `Pay me $${amt} on SafeSend — my name is ${account.name}`
      : `Pay me on SafeSend — my name is ${account.name}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Pay me on SafeSend", text: msg });
      } else {
        await navigator.clipboard.writeText(msg);
        toast("Request copied to share", "success");
      }
    } catch {
      /* user dismissed share sheet */
    }
  }

  return (
    <main className="flex-1 flex flex-col pt-5 pb-6 animate-fade-in overflow-y-auto no-scrollbar">
      <div className="flex items-center justify-between px-5 mb-2">
        <span className="w-10" />
        <div className="font-bold">Get paid</div>
        <button
          onClick={() => router.push("/")}
          className="grid place-items-center h-10 w-10 rounded-full bg-ink/[0.06] active:scale-90 transition"
          aria-label="Close"
        >
          <X width={20} height={20} />
        </button>
      </div>

      <div className="px-6 flex flex-col items-center">
        <Avatar name={account.name} size={80} />
        <p className="mt-4 text-sm text-muted">Your name — share it to get paid</p>

        {/* The name, front and center */}
        <button
          onClick={copyName}
          className="mt-2 group flex items-center gap-2 rounded-2xl bg-brand-soft px-5 py-3 active:scale-[0.98] transition"
        >
          <AtSign width={20} height={20} className="text-brand" />
          <span className="text-xl font-extrabold text-ink">{account.name}</span>
          {copied ? (
            <Check width={18} height={18} className="text-brand" />
          ) : (
            <Copy width={18} height={18} className="text-brand/70" />
          )}
        </button>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <ShieldCheck width={14} height={14} className="text-positive" /> No address, no
          QR codes to mismatch — just your name.
        </div>
      </div>

      {/* Optional: request a specific amount */}
      <div className="px-6 mt-7">
        <Card className="p-5">
          <div className="font-bold">Request a specific amount</div>
          <div className="text-sm text-muted mt-0.5">Optional — adds it to your message.</div>

          <div className="mt-4 flex items-center rounded-2xl border-2 border-line bg-bg px-4 h-14 focus-within:border-brand transition">
            <span className="text-2xl font-extrabold text-faint mr-1">$</span>
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(sanitizeAmount(e.target.value))}
              placeholder="0"
              className="flex-1 min-w-0 bg-transparent text-2xl font-extrabold outline-none placeholder:text-faint/60 tnum"
            />
          </div>

          <div className="mt-3 flex gap-2">
            {[20, 50, 100].map((q) => (
              <button
                key={q}
                onClick={() => setAmount(String(q))}
                className={cn(
                  "flex-1 h-10 rounded-xl text-sm font-bold transition",
                  amt === q ? "bg-brand text-brand-ink" : "bg-ink/[0.06] text-muted"
                )}
              >
                ${q}
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="px-6 mt-auto pt-6 space-y-3">
        <Button block icon={<Send width={19} height={19} />} onClick={share}>
          {amt ? `Request $${amt}` : "Share my name"}
        </Button>
        <Button
          block
          variant="secondary"
          icon={<Heart width={18} height={18} />}
          onClick={invite}
        >
          Invite a friend to SafeSend
        </Button>
        <Button
          block
          variant="ghost"
          onClick={() => {
            dispatch({ type: "addFunds", amountUsd: 250 });
            toast("$250 demo funds added", "success");
            router.push("/");
          }}
        >
          ＋ Add demo funds
        </Button>
      </div>
    </main>
  );
}
