"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { PinDots, PinPad } from "./PinPad";
import { ShieldCheck } from "./icons";
import { cn } from "@/lib/cn";

/** Full-screen PIN lock shown on open when the user has set an app lock. */
export function LockGate() {
  const { locked, unlock, state, dispatch } = useStore();
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (pin.length === 4) {
      if (unlock(pin)) {
        setPin("");
      } else {
        setError(true);
        setTimeout(() => {
          setError(false);
          setPin("");
        }, 500);
      }
    }
  }, [pin, unlock]);

  if (!locked) return null;
  const firstName = state.account.name.split(".")[0];

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-center bg-bg"
      role="dialog"
      aria-modal="true"
      aria-label="App locked — enter your PIN"
    >
      <div className="w-full max-w-[440px] flex flex-col items-center justify-center px-8 animate-fade-in">
        <div className="grid place-items-center h-16 w-16 rounded-3xl bg-brand text-brand-ink shadow-brand">
          <ShieldCheck width={32} height={32} />
        </div>
        <h1 className="mt-5 text-xl font-extrabold capitalize">Welcome back, {firstName}</h1>
        <p className="mt-1 text-muted text-sm">
          {error ? "Wrong PIN — try again" : "Enter your PIN to unlock"}
        </p>

        <div className="mt-7 mb-9">
          <PinDots length={pin.length} error={error} />
        </div>

        <PinPad
          onDigit={(d) => setPin((p) => (p.length < 4 ? p + d : p))}
          onBackspace={() => setPin((p) => p.slice(0, -1))}
        />

        {/* Escape hatch so a forgotten PIN never permanently locks anyone out. */}
        <button
          onClick={() => {
            if (confirmReset) {
              dispatch({ type: "reset" });
              router.replace("/welcome");
            } else {
              setConfirmReset(true);
              setTimeout(() => setConfirmReset(false), 4000);
            }
          }}
          className={cn(
            "mt-9 text-sm font-semibold transition",
            confirmReset ? "text-danger" : "text-muted"
          )}
        >
          {confirmReset ? "Tap again to reset wallet & start over" : "Forgot PIN?"}
        </button>
      </div>
    </div>
  );
}
