"use client";

import { useRouter } from "next/navigation";
import { useDocTitle } from "@/lib/useDocTitle";
import { Button, Card } from "@/components/ui";
import {
  Building,
  ChevronLeft,
  ShieldCheck,
  Users,
  Lock,
  AtSign,
  Bolt,
} from "@/components/icons";

const FEATURES = [
  {
    Icon: AtSign,
    title: "Branded ENS names",
    body: "Issue every customer a name like john.yourbank.eth — your domain, your brand, on-chain.",
  },
  {
    Icon: ShieldCheck,
    title: "Wrong-address errors → zero",
    body: "Verified-contact-only sends and address pinning remove the #1 irreversible support ticket.",
  },
  {
    Icon: Lock,
    title: "Compliance built in",
    body: "Roles, per-customer limits, recovery, and a full on-chain audit trail map to your KYC/AML.",
  },
  {
    Icon: Users,
    title: "Onboard true beginners",
    body: "No seed phrases, no hex. Customers who’ve never touched crypto are productive in minutes.",
  },
];

export default function ForBanksPage() {
  const router = useRouter();
  useDocTitle("SafeSend for banks");

  return (
    <main className="flex-1 overflow-y-auto no-scrollbar pb-10">
      <div className="px-5 pt-5">
        <button
          onClick={() => router.back()}
          className="grid place-items-center h-10 w-10 rounded-full bg-ink/[0.06] active:scale-90 transition"
          aria-label="Back"
        >
          <ChevronLeft width={20} height={20} />
        </button>
      </div>

      {/* Hero */}
      <section className="px-6 pt-4 text-center">
        <div className="inline-grid place-items-center h-16 w-16 rounded-3xl bg-ink text-white mb-4">
          <Building width={30} height={30} />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight leading-tight">
          Give your customers a wallet they can’t mess up.
        </h1>
        <p className="mt-3 text-muted leading-snug">
          SafeSend is a white-label, beginner-first wallet. Ship it under your brand and put
          your customers on ENS — safely.
        </p>
      </section>

      {/* White-label proof */}
      <section className="px-5 mt-7">
        <Card className="p-5 bg-grid">
          <div className="text-xs font-bold uppercase tracking-wide text-faint">
            Fully themeable
          </div>
          <div className="mt-3 flex gap-3">
            {[
              ["#0DA87C", "SafeSend"],
              ["#2563EB", "BlueBank"],
              ["#7C3AED", "Aubergine"],
              ["#E11D48", "Crimson CU"],
            ].map(([color, label]) => (
              <div key={label} className="flex flex-col items-center gap-1.5">
                <span
                  className="grid place-items-center h-12 w-12 rounded-2xl text-white shadow"
                  style={{ background: color }}
                >
                  <ShieldCheck width={22} height={22} />
                </span>
                <span className="text-[11px] font-semibold text-muted">{label}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted leading-snug">
            The entire wallet is driven by design tokens — your colors, logo, and ENS domain
            drop in without a rebuild.
          </p>
        </Card>
      </section>

      {/* Features */}
      <section className="px-5 mt-5 space-y-3">
        {FEATURES.map((f) => (
          <Card key={f.title} className="p-4 flex gap-3.5">
            <span className="grid place-items-center h-11 w-11 rounded-2xl bg-brand-soft text-brand shrink-0">
              <f.Icon width={22} height={22} />
            </span>
            <div>
              <div className="font-bold leading-tight">{f.title}</div>
              <div className="text-sm text-muted leading-snug">{f.body}</div>
            </div>
          </Card>
        ))}
      </section>

      {/* Stat band */}
      <section className="px-5 mt-6">
        <Card className="p-5 text-white border-0 bg-[linear-gradient(135deg,rgb(14_27_38),rgb(13_88_72))]">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat big="0" small="wrong-address losses" />
            <Stat big="<2min" small="to onboard" />
            <Stat big="100%" small="your brand" />
          </div>
        </Card>
      </section>

      {/* CTA */}
      <section className="px-6 mt-7 text-center">
        <h2 className="text-xl font-extrabold flex items-center justify-center gap-2">
          <Bolt width={20} height={20} className="text-brand" /> Make ENS your standard
        </h2>
        <p className="mt-2 text-muted text-sm leading-snug">
          Pilot SafeSend with a cohort of customers and turn confusing addresses into simple,
          safe names.
        </p>
        <div className="mt-5">
          <Button block onClick={() => router.push("/")}>
            Book a pilot
          </Button>
        </div>
      </section>
    </main>
  );
}

function Stat({ big, small }: { big: string; small: string }) {
  return (
    <div>
      <div className="text-2xl font-extrabold tnum">{big}</div>
      <div className="text-[11px] text-white/70 leading-tight mt-0.5">{small}</div>
    </div>
  );
}
