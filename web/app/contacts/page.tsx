"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { shortAddress } from "@/lib/format";
import type { Contact } from "@/lib/types";
import { Avatar, Button, Card, Chip, ConfirmSheet, Sheet, StatusBadge } from "@/components/ui";
import { ContactListItem, SectionTitle, Splash } from "@/components/feature";
import { useDocTitle } from "@/lib/useDocTitle";
import { Copy, Plus, Search, Send, ShieldCheck, Lock, Clock, Star } from "@/components/icons";

export default function ContactsPage() {
  const { state, ready, now, dispatch, toast } = useStore();
  const router = useRouter();
  useDocTitle("People · SafeSend");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<{ id: string; label: string } | null>(null);

  if (!ready) return <Splash />;

  const match = (c: Contact) =>
    (c.label + c.name).toLowerCase().includes(query.toLowerCase());
  const list = state.contacts.filter(match);
  const verified = list
    .filter((c) => c.status === "verified")
    .sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite));
  const pending = list.filter((c) => c.status === "pending");
  const frozen = list.filter((c) => c.status === "suspended");
  const open = state.contacts.find((c) => c.id === openId);

  return (
    <main className="flex-1 overflow-y-auto no-scrollbar pb-28">
      <header className="px-5 pt-6 pb-3 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">People</h1>
        <Link
          href="/contacts/add"
          className="grid place-items-center h-10 w-10 rounded-full bg-brand text-brand-ink shadow-brand active:scale-90 transition"
          aria-label="Add contact"
        >
          <Plus width={22} height={22} />
        </Link>
      </header>

      <div className="px-5">
        <div className="flex items-center rounded-2xl bg-ink/[0.05] px-4 h-12">
          <Search width={19} height={19} className="text-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people"
            className="flex-1 bg-transparent outline-none ml-2 font-medium"
          />
        </div>
      </div>

      {state.contacts.length === 0 ? (
        <EmptyPeople />
      ) : list.length === 0 ? (
        <div className="px-8 mt-16 text-center text-muted animate-fade-in">
          <p className="font-semibold">No people match “{query}”.</p>
          <p className="text-sm mt-1">Try a different name, or add someone new.</p>
        </div>
      ) : (
        <div className="px-5 mt-5 space-y-6">
          {verified.length > 0 && (
            <Group title="Ready to pay">
              {verified.map((c) => (
                <ContactListItem key={c.id} contact={c} onClick={() => setOpenId(c.id)} />
              ))}
            </Group>
          )}
          {pending.length > 0 && (
            <Group title="Verifying">
              {pending.map((c) => (
                <ContactListItem key={c.id} contact={c} onClick={() => setOpenId(c.id)} />
              ))}
            </Group>
          )}
          {frozen.length > 0 && (
            <Group title="Frozen">
              {frozen.map((c) => (
                <ContactListItem key={c.id} contact={c} onClick={() => setOpenId(c.id)} />
              ))}
            </Group>
          )}
        </div>
      )}

      {/* Contact detail */}
      <Sheet open={!!open} onClose={() => setOpenId(null)} title="">
        {open && (
          <div className="flex flex-col items-center text-center -mt-2">
            <Avatar name={open.name} size={72} />
            <div className="mt-3 text-xl font-extrabold">{open.label}</div>
            <div className="text-muted">
              {open.isAddress ? shortAddress(open.address) : open.name}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <StatusBadge status={open.status} now={now} cooldownUntil={open.cooldownUntil} />
              <button
                onClick={() => {
                  dispatch({ type: "toggleFavorite", id: open.id });
                  toast(open.favorite ? "Removed from favorites" : "Added to favorites");
                }}
                aria-label={open.favorite ? "Remove from favorites" : "Add to favorites"}
                aria-pressed={!!open.favorite}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-ink/[0.06] active:scale-95 transition"
              >
                <Star
                  width={13}
                  height={13}
                  fill={open.favorite ? "currentColor" : "none"}
                  className={open.favorite ? "text-warning" : "text-muted"}
                />
                {open.favorite ? "Favorited" : "Favorite"}
              </button>
            </div>

            <Card className="mt-5 w-full p-4 text-left">
              <div className="text-xs font-bold uppercase tracking-wide text-faint">
                Pinned address
              </div>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(open.address);
                    toast("Address copied", "success");
                  } catch {
                    toast("Couldn't copy", "danger");
                  }
                }}
                className="mt-1 flex items-center gap-2 w-full active:opacity-70 transition"
                aria-label="Copy pinned address"
              >
                <code className="text-sm text-ink/80 break-all flex-1 text-left">
                  {shortAddress(open.address)}
                </code>
                <Copy width={16} height={16} className="text-faint" />
              </button>
              <p className="mt-2 text-xs text-muted leading-snug">
                Payments to {open.label} are locked to this exact address. If their name
                ever points somewhere new, SafeSend freezes it automatically.
              </p>
            </Card>

            <div className="mt-5 w-full space-y-2">
              {open.status === "verified" && (
                <Button
                  block
                  icon={<Send width={19} height={19} />}
                  onClick={() => router.push(`/send?to=${open.id}`)}
                >
                  Pay {open.label}
                </Button>
              )}

              {open.status === "pending" && (
                <>
                  <div className="rounded-2xl bg-warning/10 text-warning text-sm font-semibold px-4 py-3 flex items-center gap-2">
                    <Clock width={16} height={16} /> Waiting for {open.label} to accept your
                    Safety check.
                  </div>
                  <Button
                    block
                    variant="secondary"
                    icon={<ShieldCheck width={18} height={18} />}
                    onClick={() => dispatch({ type: "verifyContact", id: open.id })}
                  >
                    Simulate “{open.label} accepted” (demo)
                  </Button>
                </>
              )}

              {open.status === "suspended" && (
                <div className="rounded-2xl bg-danger/10 text-danger text-sm font-semibold px-4 py-3 flex items-center gap-2">
                  <Lock width={16} height={16} /> Frozen because this name’s address changed.
                  Re-verify to use again.
                </div>
              )}

              <Button
                block
                variant="ghost"
                className="text-danger"
                onClick={() => {
                  setConfirmRemove({ id: open.id, label: open.label });
                  setOpenId(null);
                }}
              >
                Remove contact
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      <ConfirmSheet
        open={!!confirmRemove}
        onClose={() => setConfirmRemove(null)}
        onConfirm={() => {
          if (confirmRemove) {
            dispatch({ type: "removeContact", id: confirmRemove.id });
            toast(`${confirmRemove.label} removed`);
          }
        }}
        title={`Remove ${confirmRemove?.label ?? "contact"}?`}
        body="You'll need to verify them again with a Safety check before you can pay them. This won't affect past payments."
        confirmLabel="Remove"
        danger
      />
    </main>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <SectionTitle>{title}</SectionTitle>
      <Card className="px-1 py-1">{children}</Card>
    </div>
  );
}

function EmptyPeople() {
  return (
    <div className="px-8 mt-16 flex flex-col items-center text-center animate-slide-up">
      <div className="grid place-items-center h-16 w-16 rounded-3xl bg-brand-soft text-brand">
        <Plus width={30} height={30} />
      </div>
      <h2 className="mt-4 text-lg font-bold">Add your first person</h2>
      <p className="mt-1 text-muted text-sm leading-snug max-w-[260px]">
        You can only pay people you’ve added and verified. That’s what keeps your money
        safe.
      </p>
      <Link href="/contacts/add" className="mt-5">
        <Button icon={<Plus width={19} height={19} />}>Add someone</Button>
      </Link>
    </div>
  );
}
