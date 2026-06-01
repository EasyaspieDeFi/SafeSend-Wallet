/** Light haptic feedback on supported devices (mobile). No-op elsewhere —
 *  makes confirmations feel tactile/native, a small but real "premium" cue. */
function buzz(pattern: number | number[]) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    /* ignore */
  }
}

export const haptics = {
  tap: () => buzz(10),
  success: () => buzz([12, 40, 18]),
  warn: () => buzz([20, 30, 20]),
};
