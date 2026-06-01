"use client";

import type { ComponentType, SVGProps } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { Home, Users, Clock, Settings, Send } from "./icons";

const TABS = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/contacts", label: "People", Icon: Users },
  { href: "/activity", label: "Activity", Icon: Clock },
  { href: "/settings", label: "Settings", Icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  // Hidden on full-screen flows (onboarding, send, add-contact).
  const hidden =
    pathname === "/welcome" ||
    pathname.startsWith("/send") ||
    pathname.startsWith("/receive") ||
    pathname.startsWith("/contacts/add");
  if (hidden) return null;

  return (
    <div className="sticky bottom-0 z-30 mt-auto">
      <div className="relative border-t border-line bg-surface/90 backdrop-blur-xl px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <nav className="flex items-stretch justify-around">
          {TABS.slice(0, 2).map((t) => (
            <Tab key={t.href} {...t} active={isActive(pathname, t.href)} />
          ))}
          <div className="w-16" aria-hidden />
          {TABS.slice(2).map((t) => (
            <Tab key={t.href} {...t} active={isActive(pathname, t.href)} />
          ))}
        </nav>

        {/* Center floating Send action — the primary thing this wallet does. */}
        <button
          onClick={() => router.push("/send")}
          aria-label="Send money"
          className="absolute left-1/2 -translate-x-1/2 -top-6 grid place-items-center h-16 w-16 rounded-full bg-brand text-brand-ink shadow-brand active:scale-95 transition border-4 border-bg"
        >
          <Send width={26} height={26} />
        </button>
      </div>
    </div>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

function Tab({
  href,
  label,
  Icon,
  active,
}: {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 py-1.5 rounded-2xl transition",
        active ? "text-brand" : "text-faint hover:text-muted"
      )}
    >
      <Icon width={23} height={23} strokeWidth={active ? 2.4 : 2} />
      <span className={cn("text-[11px]", active ? "font-bold" : "font-medium")}>{label}</span>
    </Link>
  );
}
