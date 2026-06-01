/**
 * Deterministic, friendly gradient avatar derived from an ENS name. Two soft
 * brand-adjacent hues so every contact gets a recognizable, colorful chip —
 * easier for a beginner to scan than a string of hex.
 */
const PALETTES: [string, string][] = [
  ["#0DA87C", "#0EA5E9"],
  ["#6366F1", "#22D3EE"],
  ["#F59E0B", "#EF4444"],
  ["#EC4899", "#8B5CF6"],
  ["#10B981", "#84CC16"],
  ["#0EA5E9", "#6366F1"],
  ["#F97316", "#EAB308"],
  ["#14B8A6", "#3B82F6"],
];

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

export function avatarGradient(seed: string): string {
  const [a, b] = PALETTES[hash(seed) % PALETTES.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

/** Initials for an ENS name: "mom.safesend.eth" -> "MO", "alice.eth" -> "AL".
 *  For a raw 0x address, uses the first two hex digits (e.g. "0x9a3f…" -> "9A"). */
export function initials(name: string): string {
  if (/^0x[0-9a-fA-F]+$/.test(name)) return name.slice(2, 4).toUpperCase();
  const label = name.replace(/\.(eth|safesend\.eth)$/i, "").replace(/\..*$/, "");
  const letters = label.replace(/[^a-zA-Z0-9]/g, "");
  return (letters.slice(0, 2) || "??").toUpperCase();
}

/** The display label a beginner reads, hiding the .eth machinery a little. */
export function displayName(name: string): string {
  return name;
}
