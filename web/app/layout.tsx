import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { BottomNav } from "@/components/BottomNav";
import { Toasts } from "@/components/Toasts";
import { LockGate } from "@/components/LockGate";

export const metadata: Metadata = {
  title: "SafeSend — the wallet that can't send to the wrong person",
  description:
    "A beginner-friendly crypto wallet that sends money to people by name, not confusing addresses. Verified contacts, a safety hold on first payments, and limits you control.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "SafeSend" },
};

export const viewport: Viewport = {
  themeColor: "#0A7F59",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <StoreProvider>
          <div className="app-shell no-scrollbar">
            {children}
            <BottomNav />
          </div>
          <Toasts />
          <LockGate />
        </StoreProvider>
      </body>
    </html>
  );
}
