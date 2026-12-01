/**
 * The client-only memory of a choice (CR-D23; `docs/10` §17.1).
 *
 * The chosen option label is written by this browser after a successful cast and read only by this
 * browser when S2 loads. It is **not** a record: no operation reads or writes it, nothing is sent to
 * the server, it never appears in the audit log, and clearing site data loses it. `CR-13`/`ADR-004`
 * are untouched because the system still cannot connect a ballot to an account or an option.
 *
 * The key includes the form reference because the memory is per browser and per form. A malformed or
 * missing value is simply no memory, never guessed at.
 */

const KEY_PREFIX = 'election.remembered-choice.';

function keyFor(formRef) {
  return `${KEY_PREFIX}${formRef}`;
}

/** Remember the label this browser chose on one form. Storage failures never break the vote. */
export function rememberChoice(formRef, label) {
  if (typeof formRef !== 'string' || typeof label !== 'string' || label.length === 0) return;
  try {
    window.localStorage.setItem(keyFor(formRef), JSON.stringify({ label }));
  } catch {
    // Private mode or a full/blocked storage: the choice simply cannot be remembered, and the vote
    // that succeeded must not fail because of it.
  }
}

/** The label this browser remembers for the form, or null when it remembers nothing. */
export function rememberedChoice(formRef) {
  if (typeof formRef !== 'string') return null;
  try {
    const raw = window.localStorage.getItem(keyFor(formRef));
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return parsed !== null && typeof parsed === 'object' && typeof parsed.label === 'string' && parsed.label.length > 0
      ? parsed.label
      : null;
  } catch {
    return null;
  }
}
