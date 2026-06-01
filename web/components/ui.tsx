"use client";

import { type ButtonHTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { avatarGradient, initials } from "@/lib/avatar";
import { Check, ShieldCheck, Clock, Lock, X } from "./icons";
import type { ContactStatus } from "@/lib/types";

// ---------------------------------------------------------------- Button

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "lg";
  block?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "lg",
  block,
  icon,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 disabled:cursor-not-allowed select-none",
        size === "lg" ? "h-14 px-6 text-[17px]" : "h-11 px-4 text-[15px]",
        block && "w-full",
        variant === "primary" && "bg-brand text-brand-ink shadow-brand hover:brightness-[1.04]",
        variant === "secondary" && "bg-brand-soft text-brand hover:brightness-[0.98]",
        variant === "ghost" && "bg-transparent text-ink hover:bg-ink/[0.05]",
        variant === "danger" && "bg-danger/10 text-danger hover:bg-danger/15",
        className
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- Card

export function Card({
  className,
  children,
  ...rest
}: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-3xl bg-surface shadow-card border border-line/60", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- Avatar

export function Avatar({
  name,
  size = 44,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-2xl font-bold text-white shrink-0",
        className
      )}
      style={{
        width: size,
        height: size,
        background: avatarGradient(name),
        fontSize: size * 0.36,
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

// ---------------------------------------------------------------- StatusBadge

export function StatusBadge({ status, now = Date.now(), cooldownUntil }: {
  status: ContactStatus;
  now?: number;
  cooldownUntil?: number;
}) {
  const inCooldown = status === "verified" && cooldownUntil && now < cooldownUntil;

  if (status === "pending")
    return (
      <Chip tone="warning" icon={<Clock width={13} height={13} />}>
        Verifying
      </Chip>
    );
  if (status === "suspended")
    return (
      <Chip tone="danger" icon={<Lock width={13} height={13} />}>
        Frozen
      </Chip>
    );
  if (inCooldown)
    return (
      <Chip tone="muted" icon={<Clock width={13} height={13} />}>
        Safety hold
      </Chip>
    );
  return (
    <Chip tone="positive" icon={<ShieldCheck width={13} height={13} />}>
      Protected
    </Chip>
  );
}

export function Chip({
  tone = "muted",
  icon,
  children,
}: {
  tone?: "positive" | "warning" | "danger" | "muted" | "brand";
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        tone === "positive" && "bg-positive/12 text-positive",
        tone === "warning" && "bg-warning/15 text-warning",
        tone === "danger" && "bg-danger/12 text-danger",
        tone === "brand" && "bg-brand-soft text-brand",
        tone === "muted" && "bg-ink/[0.06] text-muted"
      )}
    >
      {icon}
      {children}
    </span>
  );
}

// ---------------------------------------------------------------- Sheet

export function Sheet({
  open,
  onClose,
  children,
  title,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const prevFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      // Keep keyboard focus inside the dialog while it's open.
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.hasAttribute("disabled"));
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      prevFocused?.focus?.(); // restore focus to whatever opened the dialog
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-ink/40 animate-fade-in" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title || "Dialog"}
        tabIndex={-1}
        className="relative w-full max-w-[440px] rounded-t-3xl sm:rounded-3xl bg-surface p-5 pb-7 shadow-float animate-sheet-up sm:animate-scale-in outline-none"
      >
        <div className="flex items-center justify-between mb-1">
          <div className="text-lg font-bold">{title}</div>
          <button
            onClick={onClose}
            className="grid place-items-center h-9 w-9 rounded-full bg-ink/[0.06] text-muted active:scale-90 transition"
            aria-label="Close"
          >
            <X width={18} height={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Misc

export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Confirm",
  danger,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel?: string;
  danger?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-muted leading-snug mt-1 mb-5">{body}</p>
      <div className="space-y-2">
        <Button
          block
          variant={danger ? "danger" : "primary"}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
        <Button block variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Sheet>
  );
}

/** A short celebratory burst behind success screens. Pure CSS, deterministic,
 *  and inert under prefers-reduced-motion (the keyframe is neutralized). */
export function Confetti({ count = 14 }: { count?: number }) {
  const colors = ["#0A7F59", "#16C794", "#0EA5E9", "#F59E0B", "#EC4899", "#8B5CF6"];
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden">
      {Array.from({ length: count }).map((_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const radius = 70 + (i % 4) * 26;
        const cx = Math.round(Math.cos(angle) * radius);
        const cy = Math.round(Math.sin(angle) * radius);
        return (
          <span
            key={i}
            className="absolute h-2 w-2 rounded-sm animate-confetti"
            style={
              {
                background: colors[i % colors.length],
                animationDelay: `${(i % 5) * 30}ms`,
                ["--cx" as string]: `${cx}px`,
                ["--cy" as string]: `${cy}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

export function SuccessCheck({ size = 88 }: { size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="text-brand">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        opacity={0.18}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c}
        className="animate-draw-check"
        style={{ transform: "rotate(-90deg)", transformOrigin: "center" }}
      />
      <path
        d={`M${size * 0.32} ${size * 0.52} l${size * 0.12} ${size * 0.12} l${size * 0.24} -${size * 0.26}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={size}
        strokeDashoffset={size}
        className="animate-draw-check"
        style={{ animationDelay: "0.35s" }}
      />
    </svg>
  );
}

export { Check };
