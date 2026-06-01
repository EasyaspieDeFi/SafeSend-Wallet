/** Demo exchange rate. In production this comes from a price oracle/feed. */
export const ETH_USD = 3200;

export function usd(amount: number, opts: { cents?: boolean } = {}): string {
  const cents = opts.cents ?? amount < 1000;
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  });
}

export function eth(amount: number): string {
  const s = amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
  return `${s} ETH`;
}

export function ethToUsd(amountEth: number): number {
  return amountEth * ETH_USD;
}

export function usdToEth(amountUsd: number): number {
  return amountUsd / ETH_USD;
}

/** Sanitizes free-text money entry: digits, at most one decimal point, and at
 *  most two decimal places (e.g. "1.2.3" -> "1.2", "5.999" -> "5.99"). */
export function sanitizeAmount(raw: string): string {
  let s = raw.replace(/[^0-9.]/g, "");
  const firstDot = s.indexOf(".");
  if (firstDot === -1) return s;
  const intPart = s.slice(0, firstDot);
  const decPart = s.slice(firstDot + 1).replace(/\./g, "").slice(0, 2);
  return `${intPart}.${decPart}`;
}

/** Format check for an EVM address (0x + 40 hex). Production should also do a
 *  full EIP-55 checksum validation (requires keccak256). */
export function isValidAddress(s: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(s.trim());
}

export function shortAddress(addr: string): string {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.round(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day === 1) return "Yesterday";
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Buckets a timestamp into a friendly section header for activity grouping. */
export function dateBucket(ts: number): string {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = 86_400_000;
  if (ts >= startToday) return "Today";
  if (ts >= startToday - day) return "Yesterday";
  if (ts >= startToday - 6 * day) return "Earlier this week";
  return "Earlier";
}

/** Counts down to a future timestamp, e.g. "59:30". */
export function countdown(toTs: number, now: number = Date.now()): string {
  const sec = Math.max(0, Math.round((toTs - now) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
