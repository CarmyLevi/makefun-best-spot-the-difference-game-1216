// fuseRewind.js — the Fuse Rewind: combo x4 banks one way back.
// Reaching a x4 combo earns a single rewind token for the hunt;
// spending it pours 15 seconds of lantern oil back into the fuse.
// One token per hunt, spent once — a second chance, never a refill
// habit, so the fuse keeps its pressure.

export const REWIND_SECONDS = 15;
export const REWIND_COMBO = 4;

export function createRewind() {
  return { tokens: 0, earned: 0, used: false };
}

/** Bank the token when the combo first reaches x4. Returns true if banked. */
export function earnRewind(state, combo) {
  if (combo >= REWIND_COMBO && state.earned === 0 && !state.used) {
    state.tokens = 1;
    state.earned = 1;
    return true;
  }
  return false;
}

export function canRewind(state, fuse) {
  return !!state && state.tokens > 0 && !state.used && !!fuse && !fuse.expired;
}

/**
 * Spend the token: +15s of oil, capped at the fuse's full length so a
 * rewind can never make the lantern fuller than lit. Returns the
 * seconds actually restored.
 */
export function useRewind(state, fuse) {
  if (!canRewind(state, fuse)) return { ok: false, added: 0 };
  const added = Math.min(REWIND_SECONDS, Math.max(0, fuse.total - fuse.left));
  fuse.left += added;
  state.tokens--;
  state.used = true;
  return { ok: true, added };
}

/** The one-line hint under the token: how to bank it, or how to spend it. */
export function rewindHint(state, fuse) {
  if (state.used) return 'rewind spent this hunt';
  if (canRewind(state, fuse)) return `tap to pour +${REWIND_SECONDS}s of oil back`;
  if (!fuse) return 'no fuse in a zen hunt';
  return `reach combo x${REWIND_COMBO} to bank a rewind`;
}

export function rewindLabel(state) {
  if (state.used) return 'REWIND used';
  return state.tokens > 0 ? `REWIND x${state.tokens}` : 'REWIND \u2014';
}

export function rewindState(state, fuse) {
  return {
    tokens: state.tokens,
    earned: state.earned,
    used: state.used,
    canUse: canRewind(state, fuse),
    label: rewindLabel(state),
  };
}
