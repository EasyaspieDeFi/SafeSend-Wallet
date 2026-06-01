"use client";

import { cn } from "@/lib/cn";

export function PinDots({ length, error }: { length: number; error?: boolean }) {
  return (
    <div className={cn("flex gap-3", error && "animate-[shake_0.4s]")}>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn(
            "h-3.5 w-3.5 rounded-full border-2 transition",
            error
              ? "border-danger bg-danger"
              : i < length
                ? "border-brand bg-brand"
                : "border-ink/25"
          )}
        />
      ))}
    </div>
  );
}

export function PinPad({
  onDigit,
  onBackspace,
}: {
  onDigit: (d: string) => void;
  onBackspace: () => void;
}) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "<"];
  return (
    <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
      {keys.map((k, i) =>
        k === "" ? (
          <span key={i} />
        ) : (
          <button
            key={i}
            onClick={() => (k === "<" ? onBackspace() : onDigit(k))}
            className="h-16 rounded-2xl text-2xl font-bold bg-ink/[0.05] active:bg-ink/[0.12] transition grid place-items-center"
            aria-label={k === "<" ? "Delete" : k}
          >
            {k === "<" ? "⌫" : k}
          </button>
        )
      )}
    </div>
  );
}
