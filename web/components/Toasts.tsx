"use client";

import { useStore } from "@/lib/store";
import { cn } from "@/lib/cn";
import { Check, Alert, ShieldCheck } from "./icons";

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-3 shadow-float text-sm font-semibold animate-slide-up max-w-[400px] w-full",
            t.tone === "danger"
              ? "bg-danger text-white"
              : t.tone === "success"
                ? "bg-brand text-brand-ink"
                : "bg-ink text-white"
          )}
        >
          {t.tone === "success" ? (
            <ShieldCheck width={18} height={18} />
          ) : t.tone === "danger" ? (
            <Alert width={18} height={18} />
          ) : (
            <Check width={18} height={18} />
          )}
          {t.message}
        </div>
      ))}
    </div>
  );
}
