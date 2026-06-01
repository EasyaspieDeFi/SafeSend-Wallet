// Domain model mirroring the on-chain contracts (WhitelistManager + SafeSendWallet).

export type ContactStatus = "pending" | "verified" | "suspended";

export interface Contact {
  id: string;
  name: string; // ENS name, e.g. "mom.safesend.eth"
  label: string; // human note: "Mom", "Rent", "Work"
  address: string; // pinned address (#2 address pinning)
  status: ContactStatus;
  createdAt: number;
  verifiedAt?: number;
  cooldownUntil?: number; // sends blocked until this time after verifying
  lastAmountUsd?: number; // for the >10x anomaly guard (#3)
  perTxCapUsd?: number; // per-contact limit override
  favorite?: boolean;
  isAddress?: boolean; // added by raw address rather than an ENS name
}

export type TxType = "sent" | "received";
export type TxStatus = "completed" | "pending_escrow" | "cancelled";

export interface Tx {
  id: string;
  type: TxType;
  contactId?: string;
  name: string; // counterparty display name
  label?: string;
  amountUsd: number;
  note?: string;
  status: TxStatus;
  createdAt: number;
  claimableAt?: number; // grace-period end for first sends (#4)
}

export type ThemePref = "system" | "light" | "dark";

export interface Account {
  name: string; // your own ENS, e.g. "you.safesend.eth"
  address: string;
  balanceUsd: number;
  onboarded: boolean;
  practiceMode: boolean; // #7
  perTxCapUsd: number; // 0 = no limit
  dailyCapUsd: number; // 0 = no limit
  theme: ThemePref;
  pin?: string; // optional 4-digit app lock (demo: stored locally)
  notify?: { received: boolean; verified: boolean; large: boolean };
}

export type Cadence = "weekly" | "monthly";

export interface Schedule {
  id: string;
  contactId: string;
  name: string;
  label: string;
  amountUsd: number;
  cadence: Cadence;
  nextTs: number; // when the next payment is due
  note?: string;
}

export interface State {
  account: Account;
  contacts: Contact[];
  txs: Tx[];
  schedules: Schedule[];
}

// Accelerated demo timings so a user can actually experience the safety
// mechanics in one sitting. On-chain these are 1 hour each.
export const DEMO_COOLDOWN_MS = 20_000;
export const DEMO_GRACE_MS = 45_000;
export const PRACTICE_CAP_USD = 5;
export const ANOMALY_MULTIPLE = 10;
