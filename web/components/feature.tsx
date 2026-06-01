"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { countdown, relativeTime, shortAddress, usd } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import type { Contact, Tx } from "@/lib/types";
import { Avatar, Button, Card, Chip, Sheet, StatusBadge } from "./ui";
import { ArrowDownLeft, ChevronRight, Clock, Copy, Send, ShieldCheck } from "./icons";
import { cn } from "@/lib/cn";

export function Splash() {
  return (
    <div className="flex-1 grid place-items-center">
      <div className="flex flex-col items-center gap-3 animate-fade-in">
        <div className="grid place-items-center h-16 w-16 rounded-3xl bg-brand text-brand-ink shadow-brand">
          <ShieldCheck width={32} height={32} />
        </div>
        <div className="text-muted font-medium">SafeSend</div>
      </div>
    </div>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-1 mb-2.5">
      <h2 className="text-sm font-bold uppercase tracking-wide text-faint">{children}</h2>
      {action}
    </div>
  );
}

/** The grace-period "undo" card — the feature beginners love most. */
export function PendingEscrowCard({ tx }: { tx: Tx }) {
  const { now, dispatch, toast } = useStore();
  const total = 45_000;
  const remaining = Math.max(0, (tx.claimableAt ?? 0) - now);
  const pct = Math.min(100, Math.max(0, (1 - remaining / total) * 100));

  return (
    <Card className="p-4 border-brand/30 bg-brand-soft/40 animate-slide-up">
      <div className="flex items-center gap-3">
        <div className="relative grid place-items-center h-11 w-11 rounded-2xl bg-brand/15 text-brand">
          <Clock width={22} height={22} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold leading-tight">Sending {usd(tx.amountUsd)}</div>
          <div className="text-sm text-muted truncate">
            to {tx.label || tx.name} · you can undo
          </div>
        </div>
        <button
          onClick={() => {
            dispatch({ type: "cancelEscrow", txId: tx.id });
            haptics.warn();
            toast(`Payment to ${tx.label || tx.name} undone`, "success");
          }}
          className="rounded-xl bg-surface px-3.5 h-10 text-sm font-bold text-danger border border-line active:scale-95 transition"
        >
          Undo
        </button>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="h-2 flex-1 rounded-full bg-brand/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="tnum text-sm font-bold text-brand w-12 text-right">
          {countdown(tx.claimableAt ?? 0, now)}
        </span>
      </div>
    </Card>
  );
}

export function ActivityRow({ tx, onClick }: { tx: Tx; onClick?: () => void }) {
  const incoming = tx.type === "received";
  const cancelled = tx.status === "cancelled";
  const pending = tx.status === "pending_escrow";

  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 py-3 w-full text-left",
        onClick && "active:opacity-60 transition"
      )}
    >
      {incoming ? (
        <div className="grid place-items-center h-11 w-11 rounded-2xl bg-positive/12 text-positive shrink-0">
          <ArrowDownLeft width={20} height={20} />
        </div>
      ) : (
        <Avatar name={tx.name} size={44} />
      )}
      <div className="flex-1 min-w-0">
        <div className="font-semibold leading-tight truncate">
          {incoming ? tx.name : tx.label || tx.name}
        </div>
        <div className="text-sm text-muted truncate">
          {pending ? (
            <span className="text-brand font-medium">Safety hold · delivering soon</span>
          ) : cancelled ? (
            <span className="text-danger font-medium">Undone</span>
          ) : (
            tx.note || (incoming ? "Received" : "Sent")
          )}
          {" · "}
          {relativeTime(tx.createdAt)}
        </div>
      </div>
      <div
        className={cn(
          "tnum font-bold shrink-0",
          cancelled && "text-faint line-through",
          !cancelled && incoming && "text-positive",
          !cancelled && !incoming && "text-ink"
        )}
      >
        {incoming ? "+" : "−"}
        {usd(tx.amountUsd)}
      </div>
    </Tag>
  );
}

export function ContactListItem({
  contact,
  href,
  onClick,
}: {
  contact: Contact;
  href?: string;
  onClick?: () => void;
}) {
  const { now } = useStore();
  const inner = (
    <div className="flex items-center gap-3 w-full">
      <Avatar name={contact.name} size={48} />
      <div className="flex-1 min-w-0 text-left">
        <div className="font-bold leading-tight truncate">{contact.label}</div>
        <div className="text-sm text-muted truncate">
          {contact.isAddress ? shortAddress(contact.address) : contact.name}
        </div>
      </div>
      <StatusBadge status={contact.status} now={now} cooldownUntil={contact.cooldownUntil} />
      <ChevronRight width={18} height={18} className="text-faint shrink-0" />
    </div>
  );
  const cls =
    "flex items-center w-full px-3 py-2.5 rounded-2xl active:bg-ink/[0.04] transition";
  if (href)
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  return (
    <button onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function VerifiedPill({ isAddress }: { isAddress?: boolean }) {
  return (
    <Chip tone="brand" icon={<ShieldCheck width={13} height={13} />}>
      {isAddress ? "Verified address" : "Verified by name"}
    </Chip>
  );
}

/** A tappable receipt — clarity beginners trust. */
export function TxReceiptSheet({ tx, onClose }: { tx: Tx | null; onClose: () => void }) {
  const { now, dispatch, contactById, toast } = useStore();
  const router = useRouter();
  if (!tx) return <Sheet open={false} onClose={onClose} children={null} />;

  const incoming = tx.type === "received";
  const cancelled = tx.status === "cancelled";
  const pending = tx.status === "pending_escrow";
  const contact = contactById(tx.contactId);
  const when = new Date(tx.createdAt).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  async function shareReceipt() {
    const text = `${incoming ? "Received" : "Sent"} ${usd(tx!.amountUsd)} ${
      incoming ? "in" : "to"
    } ${tx!.label || tx!.name} on SafeSend`;
    try {
      if (navigator.share) await navigator.share({ title: "SafeSend receipt", text });
      else {
        await navigator.clipboard.writeText(text);
        toast("Receipt copied", "success");
      }
    } catch {
      /* dismissed */
    }
  }

  return (
    <Sheet open={!!tx} onClose={onClose} title="">
      <div className="flex flex-col items-center text-center -mt-1">
        {incoming ? (
          <div className="grid place-items-center h-16 w-16 rounded-3xl bg-positive/12 text-positive">
            <ArrowDownLeft width={30} height={30} />
          </div>
        ) : (
          <Avatar name={tx.name} size={64} />
        )}
        <div
          className={cn(
            "mt-4 text-4xl font-extrabold tnum",
            cancelled && "text-faint line-through",
            incoming && !cancelled && "text-positive"
          )}
        >
          {incoming ? "+" : "−"}
          {usd(tx.amountUsd)}
        </div>
        <div className="mt-2">
          {pending ? (
            <Chip tone="brand" icon={<Clock width={13} height={13} />}>
              In safety hold
            </Chip>
          ) : cancelled ? (
            <Chip tone="danger">Undone</Chip>
          ) : (
            <Chip tone="positive" icon={<ShieldCheck width={13} height={13} />}>
              Completed
            </Chip>
          )}
        </div>
      </div>

      <Card className="mt-5 p-1 divide-y divide-line/70">
        <ReceiptRow label={incoming ? "From" : "To"} value={tx.label || tx.name} />
        <ReceiptRow label="Name" value={tx.name} mono />
        <ReceiptRow label="When" value={when} />
        {tx.note && <ReceiptRow label="Note" value={tx.note} />}
        {!incoming && contact && (
          <ReceiptRow label="Sent to" value={shortAddress(contact.address)} mono />
        )}
      </Card>

      {!incoming && (
        <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
          <ShieldCheck width={14} height={14} className="text-positive" /> Delivered to a
          verified, pinned address
        </div>
      )}

      {pending && (
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-brand-soft/50 p-3">
          <span className="tnum font-bold text-brand">{countdown(tx.claimableAt ?? 0, now)}</span>
          <span className="text-sm text-muted flex-1">left to undo</span>
          <button
            onClick={() => {
              dispatch({ type: "cancelEscrow", txId: tx.id });
              toast(`Payment to ${tx.label || tx.name} undone`, "success");
              onClose();
            }}
            className="rounded-xl bg-surface px-3.5 h-9 text-sm font-bold text-danger border border-line"
          >
            Undo
          </button>
        </div>
      )}

      <div className="mt-5 space-y-2">
        {!incoming && contact?.status === "verified" && !pending && (
          <Button
            block
            icon={<Send width={18} height={18} />}
            onClick={() => router.push(`/send?to=${contact.id}`)}
          >
            Pay {tx.label || "again"}
          </Button>
        )}
        <Button block variant="ghost" icon={<Copy width={18} height={18} />} onClick={shareReceipt}>
          Share receipt
        </Button>
      </div>
    </Sheet>
  );
}

function ReceiptRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-2.5">
      <span className="text-sm text-muted shrink-0">{label}</span>
      <span className={cn("text-sm font-semibold text-right truncate", mono && "font-mono")}>
        {value}
      </span>
    </div>
  );
}
