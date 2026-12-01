/**
 * The polite announcement region (`docs/10-ux-design.md` §7.6): a success is announced politely, a
 * refusal is announced as an alert at its place on the page and takes focus. The region lives outside
 * the screen content so it does not become part of what the screen assertions read.
 */

import { reactive } from 'vue';

export const feedback = reactive({ text: '' });

export function announce(text) {
  // Clearing first makes the same sentence announce again when it repeats.
  feedback.text = '';
  window.setTimeout(() => {
    feedback.text = text;
  }, 20);
}
