"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import {
  ANOMALY_MULTIPLE,
  DEMO_COOLDOWN_MS,
  DEMO_GRACE_MS,
  PRACTICE_CAP_USD,
  type Account,
  type Cadence,
  type Contact,
  type Schedule,
  type State,
  type ThemePref,
  type Tx,
} from "./types";

const DAY = 86_400_000;

const STORAGE_KEY = "safesend-state-v2";

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function fakeAddress(seed: string): string {
  // FNV-1a seed, then xorshift32 taking a high nibble each step for good
  // distribution (a plain LCG's low bits are too regular and trend to zeros).
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  let x = h || 0x9e3779b9;
  let hex = "";
  for (let i = 0; i < 40; i++) {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >> 17;
    x ^= x << 5;
    x >>>= 0;
    hex += ((x >>> 24) & 15).toString(16);
  }
  return "0x" + hex;
}

const emptyAccount: Account = {
  name: "",
  address: "",
  balanceUsd: 0,
  onboarded: false,
  practiceMode: false,
  perTxCapUsd: 0,
  dailyCapUsd: 0,
  theme: "system",
};

const initialState: State = {
  account: emptyAccount,
  contacts: [],
  txs: [],
  schedules: [],
};

function nextCadenceTs(from: number, cadence: Cadence): number {
  return from + (cadence === "weekly" ? 7 * DAY : 30 * DAY);
}

/** Seeds a believable, lived-in account after onboarding so the wallet never
 *  feels empty — one verified friend ready to pay, one mid-verification, and a
 *  little history. */
function seedAfterOnboard(name: string): State {
  const now = Date.now();
  // Alex is verified but never paid yet — so the first payment to Alex shows
  // the grace-period "undo" experience.
  const alex: Contact = {
    id: uid("c"),
    name: "alex.safesend.eth",
    label: "Alex",
    address: fakeAddress("alex"),
    status: "verified",
    createdAt: now - 1000 * 60 * 60 * 24 * 9,
    verifiedAt: now - 1000 * 60 * 60 * 24 * 9,
    cooldownUntil: now - 1000,
    favorite: true,
  };
  const landlord: Contact = {
    id: uid("c"),
    name: "sunsetrentals.eth",
    label: "Rent",
    address: fakeAddress("rent"),
    status: "verified",
    createdAt: now - 1000 * 60 * 60 * 24 * 20,
    verifiedAt: now - 1000 * 60 * 60 * 24 * 20,
    cooldownUntil: now - 1000,
    lastAmountUsd: 1200,
  };
  const sam: Contact = {
    id: uid("c"),
    name: "sam.safesend.eth",
    label: "Sam",
    address: fakeAddress("sam"),
    status: "pending",
    createdAt: now - 1000 * 60 * 5,
  };
  return {
    account: { ...emptyAccount, name, address: fakeAddress(name), balanceUsd: 1250, onboarded: true },
    contacts: [alex, landlord, sam],
    txs: [
      {
        id: uid("t"),
        type: "received",
        name: "Welcome bonus",
        amountUsd: 1250,
        note: "Funds added to your wallet",
        status: "completed",
        createdAt: now - 1000 * 60 * 30,
      },
      {
        id: uid("t"),
        type: "sent",
        contactId: landlord.id,
        name: landlord.name,
        label: landlord.label,
        amountUsd: 1200,
        note: "May rent",
        status: "completed",
        createdAt: now - 1000 * 60 * 60 * 24 * 18,
      },
    ],
    schedules: [
      {
        id: uid("s"),
        contactId: landlord.id,
        name: landlord.name,
        label: landlord.label,
        amountUsd: 1200,
        cadence: "monthly",
        nextTs: now + 12 * DAY,
        note: "Monthly rent",
      },
    ],
  };
}

// --------------------------------------------------------------------------
// Reducer
// --------------------------------------------------------------------------

type Action =
  | { type: "hydrate"; state: State }
  | { type: "onboard"; name: string }
  | { type: "addContact"; name: string; label: string }
  | { type: "addAddressContact"; address: string; label: string }
  | { type: "verifyContact"; id: string }
  | { type: "suspendContact"; id: string }
  | { type: "removeContact"; id: string }
  | { type: "toggleFavorite"; id: string }
  | { type: "send"; contactId: string; amountUsd: number; note?: string }
  | { type: "claimEscrow"; txId: string }
  | { type: "cancelEscrow"; txId: string }
  | { type: "setPractice"; on: boolean }
  | { type: "setCaps"; perTxUsd: number; dailyUsd: number }
  | { type: "setTheme"; theme: ThemePref }
  | { type: "setNotify"; key: "received" | "verified" | "large"; value: boolean }
  | { type: "setPin"; pin: string | null }
  | { type: "addFunds"; amountUsd: number }
  | {
      type: "addSchedule";
      contactId: string;
      amountUsd: number;
      cadence: Cadence;
      note?: string;
    }
  | { type: "cancelSchedule"; id: string }
  | { type: "reset" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return action.state;

    case "onboard":
      return seedAfterOnboard(action.name);

    case "addContact": {
      const c: Contact = {
        id: uid("c"),
        name: action.name,
        label: action.label || action.name.split(".")[0],
        address: fakeAddress(action.name),
        status: "pending",
        createdAt: Date.now(),
      };
      return { ...state, contacts: [c, ...state.contacts] };
    }

    case "addAddressContact": {
      // Added by raw address: no recipient handshake, but still pinned, labeled,
      // cooldown-gated, and subject to the first-send undo window.
      const c: Contact = {
        id: uid("c"),
        name: action.address.toLowerCase(),
        label: action.label || "Address",
        address: action.address,
        status: "verified",
        isAddress: true,
        createdAt: Date.now(),
        verifiedAt: Date.now(),
        cooldownUntil: Date.now() + DEMO_COOLDOWN_MS,
      };
      return { ...state, contacts: [c, ...state.contacts] };
    }

    case "verifyContact":
      return {
        ...state,
        contacts: state.contacts.map((c) =>
          c.id === action.id
            ? {
                ...c,
                status: "verified",
                verifiedAt: Date.now(),
                cooldownUntil: Date.now() + DEMO_COOLDOWN_MS,
              }
            : c
        ),
      };

    case "suspendContact":
      return {
        ...state,
        contacts: state.contacts.map((c) =>
          c.id === action.id ? { ...c, status: "suspended" } : c
        ),
      };

    case "removeContact":
      return { ...state, contacts: state.contacts.filter((c) => c.id !== action.id) };

    case "toggleFavorite":
      return {
        ...state,
        contacts: state.contacts.map((c) =>
          c.id === action.id ? { ...c, favorite: !c.favorite } : c
        ),
      };

    case "send": {
      const contact = state.contacts.find((c) => c.id === action.contactId);
      if (!contact) return state;
      const hadCompletedSend = state.txs.some(
        (t) => t.contactId === contact.id && t.type === "sent" && t.status === "completed"
      );
      const firstSend = !hadCompletedSend;
      const now = Date.now();
      const tx: Tx = {
        id: uid("t"),
        type: "sent",
        contactId: contact.id,
        name: contact.name,
        label: contact.label,
        amountUsd: action.amountUsd,
        note: action.note,
        status: firstSend ? "pending_escrow" : "completed",
        createdAt: now,
        claimableAt: firstSend ? now + DEMO_GRACE_MS : undefined,
      };
      return {
        ...state,
        account: { ...state.account, balanceUsd: state.account.balanceUsd - action.amountUsd },
        contacts: state.contacts.map((c) =>
          c.id === contact.id ? { ...c, lastAmountUsd: action.amountUsd } : c
        ),
        txs: [tx, ...state.txs],
      };
    }

    case "claimEscrow":
      return {
        ...state,
        txs: state.txs.map((t) =>
          t.id === action.txId ? { ...t, status: "completed", claimableAt: undefined } : t
        ),
      };

    case "cancelEscrow": {
      const tx = state.txs.find((t) => t.id === action.txId);
      if (!tx || tx.status !== "pending_escrow") return state;
      return {
        ...state,
        account: { ...state.account, balanceUsd: state.account.balanceUsd + tx.amountUsd },
        txs: state.txs.map((t) =>
          t.id === action.txId ? { ...t, status: "cancelled", claimableAt: undefined } : t
        ),
      };
    }

    case "setPractice":
      return { ...state, account: { ...state.account, practiceMode: action.on } };

    case "setCaps":
      return {
        ...state,
        account: { ...state.account, perTxCapUsd: action.perTxUsd, dailyCapUsd: action.dailyUsd },
      };

    case "setTheme":
      return { ...state, account: { ...state.account, theme: action.theme } };

    case "setNotify":
      return {
        ...state,
        account: {
          ...state.account,
          notify: {
            received: true,
            verified: true,
            large: true,
            ...state.account.notify,
            [action.key]: action.value,
          },
        },
      };

    case "setPin":
      return { ...state, account: { ...state.account, pin: action.pin ?? undefined } };

    case "addFunds": {
      const tx: Tx = {
        id: uid("t"),
        type: "received",
        name: "Added funds",
        amountUsd: action.amountUsd,
        status: "completed",
        createdAt: Date.now(),
      };
      return {
        ...state,
        account: { ...state.account, balanceUsd: state.account.balanceUsd + action.amountUsd },
        txs: [tx, ...state.txs],
      };
    }

    case "addSchedule": {
      const c = state.contacts.find((x) => x.id === action.contactId);
      if (!c) return state;
      const s: Schedule = {
        id: uid("s"),
        contactId: c.id,
        name: c.name,
        label: c.label,
        amountUsd: action.amountUsd,
        cadence: action.cadence,
        nextTs: nextCadenceTs(Date.now(), action.cadence),
        note: action.note,
      };
      return { ...state, schedules: [s, ...(state.schedules ?? [])] };
    }

    case "cancelSchedule":
      return {
        ...state,
        schedules: (state.schedules ?? []).filter((s) => s.id !== action.id),
      };

    case "reset":
      return initialState;

    default:
      return state;
  }
}

// --------------------------------------------------------------------------
// Send pre-flight: mirrors the wallet's on-chain guards so the UI can warn
// before a user ever signs.
// --------------------------------------------------------------------------

export type SendCheck =
  | { ok: true; anomaly: boolean; firstSend: boolean }
  | { ok: false; reason: string; anomaly?: boolean };

export function checkSend(state: State, contact: Contact, amountUsd: number): SendCheck {
  if (contact.status === "suspended")
    return { ok: false, reason: "This contact is frozen because their name changed." };
  if (contact.status !== "verified")
    return { ok: false, reason: "Verify this contact before sending." };
  if (contact.cooldownUntil && Date.now() < contact.cooldownUntil)
    return { ok: false, reason: "New contact — a short safety hold is still active." };
  if (amountUsd <= 0) return { ok: false, reason: "Enter an amount." };
  if (amountUsd > state.account.balanceUsd)
    return { ok: false, reason: "That's more than your balance." };

  const cap = state.account.practiceMode
    ? PRACTICE_CAP_USD
    : Math.min(
        contact.perTxCapUsd || Infinity,
        state.account.perTxCapUsd || Infinity
      );
  if (amountUsd > cap)
    return {
      ok: false,
      reason: state.account.practiceMode
        ? `Practice mode caps sends at $${PRACTICE_CAP_USD}.`
        : `Over your per-payment limit.`,
    };

  const hadCompletedSend = state.txs.some(
    (t) => t.contactId === contact.id && t.type === "sent" && t.status === "completed"
  );
  const anomaly =
    !!contact.lastAmountUsd &&
    hadCompletedSend &&
    amountUsd > contact.lastAmountUsd * ANOMALY_MULTIPLE;

  return { ok: true, anomaly, firstSend: !hadCompletedSend };
}

// --------------------------------------------------------------------------
// Context
// --------------------------------------------------------------------------

export interface Toast {
  id: number;
  message: string;
  tone: "default" | "success" | "danger";
}

interface StoreValue {
  state: State;
  ready: boolean;
  now: number; // ticking clock for countdowns
  dispatch: React.Dispatch<Action>;
  contactById: (id?: string) => Contact | undefined;
  toast: (message: string, tone?: Toast["tone"]) => void;
  toasts: Toast[];
  locked: boolean;
  unlock: (pin: string) => boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [unlocked, setUnlocked] = useState(true);

  const toast = (message: string, tone: Toast["tone"] = "default") => {
    const id = Date.now() + Math.floor(performance.now());
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  };

  // Hydrate from localStorage on mount (client-only to avoid SSR mismatch).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as State;
        if (!parsed.schedules) parsed.schedules = [];
        dispatch({ type: "hydrate", state: parsed });
        if (parsed.account?.pin) setUnlocked(false); // require PIN on open
      }
    } catch {
      /* ignore */
    }
    setReady(true);
    setNow(Date.now());
  }, []);

  const unlock = (pin: string) => {
    if (pin === state.account.pin) {
      setUnlocked(true);
      return true;
    }
    return false;
  };
  const locked = ready && state.account.onboarded && !!state.account.pin && !unlocked;

  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* ignore */
      }
    }
  }, [state, ready]);

  // 1s tick drives live countdowns (cooldowns, escrow grace).
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Auto-deliver any escrow once its undo window has elapsed (on-chain this is
  // the permissionless `claim`). The user keeps the ability to undo until then.
  useEffect(() => {
    if (!ready || now === 0) return;
    for (const t of state.txs) {
      if (t.status === "pending_escrow" && t.claimableAt && now >= t.claimableAt) {
        dispatch({ type: "claimEscrow", txId: t.id });
      }
    }
  }, [now, ready, state.txs]);

  // Apply explicit theme overrides to <html>. "system" wears no class and is
  // resolved entirely by the prefers-color-scheme media query in CSS.
  useEffect(() => {
    const pref = state.account.theme || "system";
    const el = document.documentElement;
    el.classList.remove("theme-light", "theme-dark");
    if (pref === "light") el.classList.add("theme-light");
    else if (pref === "dark") el.classList.add("theme-dark");
  }, [state.account.theme]);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      ready,
      now,
      dispatch,
      contactById: (id?: string) => state.contacts.find((c) => c.id === id),
      toast,
      toasts,
      locked,
      unlock,
    }),
    [state, ready, now, toasts, locked]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
