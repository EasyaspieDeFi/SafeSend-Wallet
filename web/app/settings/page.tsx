"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { shortAddress, usd } from "@/lib/format";
import { Avatar, Button, Card, ConfirmSheet, Sheet } from "@/components/ui";
import { Splash } from "@/components/feature";
import { PinDots, PinPad } from "@/components/PinPad";
import { useDocTitle } from "@/lib/useDocTitle";
import {
  Bolt,
  Building,
  ChevronRight,
  Clock,
  Copy,
  Lock,
  ShieldCheck,
  Eye,
} from "@/components/icons";
import { cn } from "@/lib/cn";

const LIMIT_OPTIONS = [0, 100, 500, 2000];

const THEMES: { key: "system" | "light" | "dark"; label: string }[] = [
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
  { key: "system", label: "Auto" },
];

export default function SettingsPage() {
  const { state, ready, dispatch, toast } = useStore();
  const router = useRouter();
  useDocTitle("Settings · SafeSend");

  // All hooks must run before any early return (Rules of Hooks).
  const [pinSheet, setPinSheet] = useState(false);
  const [pinStep, setPinStep] = useState<"enter" | "confirm">("enter");
  const [pinEntry, setPinEntry] = useState("");
  const [pinFirst, setPinFirst] = useState("");
  const [pinErr, setPinErr] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!ready) return <Splash />;

  const { account } = state;
  const notify = account.notify ?? { received: true, verified: true, large: true };

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(account.address);
      toast("Wallet address copied", "success");
    } catch {
      toast("Couldn't copy", "danger");
    }
  }

  function pushPinDigit(d: string) {
    if (pinEntry.length >= 4) return;
    const next = pinEntry + d;
    setPinEntry(next);
    if (next.length < 4) return;
    if (pinStep === "enter") {
      setPinFirst(next);
      setPinEntry("");
      setPinStep("confirm");
    } else if (next === pinFirst) {
      dispatch({ type: "setPin", pin: next });
      toast("App lock turned on", "success");
      closePin();
    } else {
      setPinErr(true);
      setTimeout(() => {
        setPinErr(false);
        setPinEntry("");
      }, 500);
    }
  }
  function closePin() {
    setPinSheet(false);
    setPinStep("enter");
    setPinEntry("");
    setPinFirst("");
    setPinErr(false);
  }

  return (
    <main className="flex-1 overflow-y-auto no-scrollbar pb-28">
      <header className="px-5 pt-6 pb-3">
        <h1 className="text-2xl font-extrabold">Settings</h1>
      </header>

      {/* Profile */}
      <section className="px-5">
        <Card className="p-4 flex items-center gap-3">
          <Avatar name={account.name} size={56} />
          <div className="flex-1 min-w-0">
            <div className="font-extrabold capitalize">{account.name.split(".")[0]}</div>
            <div className="text-sm text-muted truncate">{account.name}</div>
          </div>
          <button
            onClick={copyAddress}
            aria-label="Copy wallet address"
            className="grid place-items-center h-9 w-9 rounded-full bg-ink/[0.06] text-muted active:scale-90 transition"
          >
            <Copy width={16} height={16} />
          </button>
        </Card>
        <p className="px-2 mt-2 text-xs text-muted">
          Wallet address {shortAddress(account.address)} · never shown to people who pay you.
        </p>
      </section>

      {/* Safety controls */}
      <section className="px-5 mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wide text-faint px-1 mb-2.5">
          Safety
        </h2>
        <Card className="divide-y divide-line/70">
          <Row
            icon={<Bolt width={20} height={20} />}
            title="Practice mode"
            subtitle="Caps every payment at $5 while you learn"
          >
            <Toggle
              on={account.practiceMode}
              onChange={(on) => dispatch({ type: "setPractice", on })}
            />
          </Row>

          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="grid place-items-center h-10 w-10 rounded-2xl bg-brand-soft text-brand shrink-0">
                <Lock width={20} height={20} />
              </span>
              <div className="flex-1">
                <div className="font-bold leading-tight">Per-payment limit</div>
                <div className="text-sm text-muted">
                  {account.perTxCapUsd ? `Up to ${usd(account.perTxCapUsd)} each` : "No limit set"}
                </div>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              {LIMIT_OPTIONS.map((v) => (
                <button
                  key={v}
                  onClick={() =>
                    dispatch({ type: "setCaps", perTxUsd: v, dailyUsd: account.dailyCapUsd })
                  }
                  className={cn(
                    "flex-1 h-10 rounded-xl text-sm font-bold transition",
                    account.perTxCapUsd === v
                      ? "bg-brand text-brand-ink"
                      : "bg-ink/[0.06] text-muted"
                  )}
                >
                  {v === 0 ? "Off" : `$${v}`}
                </button>
              ))}
            </div>
          </div>

          <Row
            icon={<Lock width={20} height={20} />}
            title="App lock"
            subtitle="Require a 4-digit PIN to open the app"
          >
            <Toggle
              on={!!account.pin}
              onChange={(on) => {
                if (on) setPinSheet(true);
                else {
                  dispatch({ type: "setPin", pin: null });
                  toast("App lock turned off");
                }
              }}
            />
          </Row>
        </Card>
      </section>

      {/* Appearance */}
      <section className="px-5 mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wide text-faint px-1 mb-2.5">
          Appearance
        </h2>
        <Card className="p-2">
          <div className="grid grid-cols-3 gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t.key}
                onClick={() => dispatch({ type: "setTheme", theme: t.key })}
                className={cn(
                  "h-11 rounded-xl text-sm font-bold transition",
                  account.theme === t.key
                    ? "bg-brand text-brand-ink"
                    : "bg-ink/[0.05] text-muted"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Card>
      </section>

      {/* Notifications */}
      <section className="px-5 mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wide text-faint px-1 mb-2.5">
          Notifications
        </h2>
        <Card className="divide-y divide-line/70">
          {(
            [
              { key: "received", title: "Payment received", sub: "When someone pays you" },
              { key: "verified", title: "Contact verified", sub: "When a Safety check is accepted" },
              { key: "large", title: "Large payment alerts", sub: "Extra heads-up on big sends" },
            ] as const
          ).map((n) => (
            <div key={n.key} className="p-4 flex items-center gap-3">
              <div className="flex-1">
                <div className="font-bold leading-tight">{n.title}</div>
                <div className="text-sm text-muted leading-snug">{n.sub}</div>
              </div>
              <Toggle
                on={notify[n.key]}
                onChange={(value) => dispatch({ type: "setNotify", key: n.key, value })}
              />
            </div>
          ))}
        </Card>
      </section>

      {/* How it protects you */}
      <section className="px-5 mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wide text-faint px-1 mb-2.5">
          How SafeSend protects you
        </h2>
        <Card className="divide-y divide-line/70">
          <Protection
            icon={<ShieldCheck width={20} height={20} />}
            title="Verified contacts only"
            body="Money can only go to people you’ve added and confirmed."
          />
          <Protection
            icon={<Eye width={20} height={20} />}
            title="Address pinning"
            body="Each contact is locked to one address. If their name changes, we freeze it."
          />
          <Protection
            icon={<Bolt width={20} height={20} />}
            title="Undo on first payment"
            body="A short safety hold on first-time sends, so mistakes are reversible."
          />
        </Card>
      </section>

      {/* Links + reset */}
      <section className="px-5 mt-6 space-y-2">
        <Link href="/scheduled">
          <Card className="p-4 flex items-center gap-3 active:scale-[0.99] transition">
            <span className="grid place-items-center h-10 w-10 rounded-2xl bg-brand-soft text-brand shrink-0">
              <Clock width={20} height={20} />
            </span>
            <div className="flex-1">
              <div className="font-bold leading-tight">Scheduled payments</div>
              <div className="text-sm text-muted">Rent, payroll, subscriptions</div>
            </div>
            <ChevronRight width={18} height={18} className="text-faint" />
          </Card>
        </Link>

        <Link href="/for-banks">
          <Card className="p-4 flex items-center gap-3 active:scale-[0.99] transition">
            <span className="grid place-items-center h-10 w-10 rounded-2xl bg-ink text-white shrink-0">
              <Building width={20} height={20} />
            </span>
            <div className="flex-1">
              <div className="font-bold leading-tight">SafeSend for banks</div>
              <div className="text-sm text-muted">Offer this wallet to your customers</div>
            </div>
            <ChevronRight width={18} height={18} className="text-faint" />
          </Card>
        </Link>

        <button
          onClick={() => setConfirmReset(true)}
          className="w-full text-center text-sm font-semibold text-muted py-3"
        >
          Reset demo
        </button>

        <div className="pt-3 pb-1 text-center">
          <div className="flex items-center justify-center gap-1.5">
            <ShieldCheck width={16} height={16} className="text-brand" />
            <span className="font-extrabold">SafeSend</span>
          </div>
          <p className="text-xs text-faint mt-1">
            Send money by name, not addresses · Version 1.0 (demo)
          </p>
        </div>
      </section>

      <ConfirmSheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          try {
            localStorage.removeItem("safesend-demo-dismissed");
          } catch {
            /* ignore */
          }
          dispatch({ type: "reset" });
          router.replace("/welcome");
        }}
        title="Reset the demo?"
        body="This clears your name, contacts, and activity, and starts onboarding from scratch."
        confirmLabel="Reset everything"
        danger
      />

      <Sheet open={pinSheet} onClose={closePin} title="Set an app lock">
        <div className="flex flex-col items-center pt-2 pb-1">
          <p className="text-muted text-sm">
            {pinErr
              ? "PINs didn't match — try again"
              : pinStep === "enter"
                ? "Choose a 4-digit PIN"
                : "Confirm your PIN"}
          </p>
          <div className="my-6">
            <PinDots length={pinEntry.length} error={pinErr} />
          </div>
          <PinPad
            onDigit={pushPinDigit}
            onBackspace={() => setPinEntry((p) => p.slice(0, -1))}
          />
          <Button block variant="ghost" className="mt-4" onClick={closePin}>
            Cancel
          </Button>
        </div>
      </Sheet>
    </main>
  );
}

function Row({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="p-4 flex items-center gap-3">
      <span className="grid place-items-center h-10 w-10 rounded-2xl bg-brand-soft text-brand shrink-0">
        {icon}
      </span>
      <div className="flex-1">
        <div className="font-bold leading-tight">{title}</div>
        <div className="text-sm text-muted leading-snug">{subtitle}</div>
      </div>
      {children}
    </div>
  );
}

function Protection({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="p-4 flex gap-3">
      <span className="grid place-items-center h-10 w-10 rounded-2xl bg-positive/12 text-positive shrink-0">
        {icon}
      </span>
      <div>
        <div className="font-bold leading-tight">{title}</div>
        <div className="text-sm text-muted leading-snug">{body}</div>
      </div>
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className={cn(
        "relative h-7 w-12 rounded-full transition shrink-0",
        on ? "bg-brand" : "bg-ink/15"
      )}
      role="switch"
      aria-checked={on}
    >
      <span
        className={cn(
          "absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all",
          on ? "left-[22px]" : "left-0.5"
        )}
      />
    </button>
  );
}
