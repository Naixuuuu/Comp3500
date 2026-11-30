/**
 * The countdown controller (C-13; `docs/06-ux-design.md` §4.1).
 *
 * The display is anchored on the remaining interval the server supplied for the render and a
 * monotonic timestamp from an injectable timer source; it recomputes from that anchor once per
 * 1,000 ms, never accumulating error by subtracting from the previous displayed value. It clamps at
 * zero and calls `onZero` once.
 *
 * **The timer source is a composition binding (C-13 item 5).** The release composition serves the
 * client a boot binding with the real monotonic timer (`performance.now`); a test composition may
 * serve a frozen timer, so a browser script can observe the rendered value at the render instant
 * without racing a running timer. The injection is not a customer-visible control: it is decided by
 * the server composition that served the page.
 *
 * This module is DOM-free so its arithmetic can be imported and tested in Node.
 */

import { displayedSeconds, formatCountdown, RENDER_GRANULARITY_MS } from './format.js';

/** The real timer: monotonic milliseconds since the page started. */
export function createRealTimer() {
  return { mode: 'real', now: () => performance.now() };
}

/**
 * A frozen timer: `now()` always returns the configured instant, so the elapsed interval is always
 * zero and the displayed countdown is the value at the render instant.
 */
export function createFrozenTimer(nowMilliseconds) {
  const fixed = Number(nowMilliseconds);
  if (!Number.isFinite(fixed)) throw new Error('a frozen timer needs a numeric instant');
  return { mode: 'frozen', now: () => fixed };
}

/** The timer the boot binding names. */
export function timerFromBoot(boot) {
  const timer = boot?.timer;
  if (timer?.mode === 'frozen') return createFrozenTimer(timer.nowMs);
  return createRealTimer();
}

/**
 * @param {object} options
 * @param {number} options.servedRemainingMs the remaining interval the server supplied for the render
 * @param {{now: () => number}} options.timer
 * @param {(state: {servedRemainingMs: number, displayedSeconds: number, text: string}) => void} options.onTick
 * @param {() => void} options.onZero called once when the displayed value reaches zero
 * @param {number} [options.granularityMs]
 */
export function createCountdown({
  servedRemainingMs,
  timer,
  onTick,
  onZero,
  granularityMs = RENDER_GRANULARITY_MS,
}) {
  const anchorRemaining = Number(servedRemainingMs);
  const anchorTimerNow = timer.now();
  let zeroReached = false;
  let interval;
  let stopped = false;

  function read() {
    const elapsed = timer.now() - anchorTimerNow;
    const remaining = anchorRemaining - elapsed;
    const seconds = displayedSeconds(remaining);
    return {
      servedRemainingMs: Math.max(0, anchorRemaining),
      displayedSeconds: seconds,
      text: formatCountdown(seconds),
    };
  }

  function tick() {
    if (stopped) return;
    const state = read();
    onTick?.(state);
    if (state.displayedSeconds === 0 && !zeroReached) {
      zeroReached = true;
      onZero?.();
    }
  }

  return {
    read,
    granularityMs,
    start() {
      tick();
      interval = setInterval(tick, granularityMs);
    },
    stop() {
      stopped = true;
      if (interval !== undefined) clearInterval(interval);
    },
    /** Replace the anchor (used when the closing time moved and the view was re-requested). */
    reanchor(remainingMs) {
      return createCountdown({ servedRemainingMs: remainingMs, timer, onTick, onZero, granularityMs });
    },
  };
}
