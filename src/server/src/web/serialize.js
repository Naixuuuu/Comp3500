/**
 * Response shaping.
 *
 * The application returns values in the domain's value types; this module renders them on the wire.
 * The only conversion that happens here is the instant (epoch milliseconds at the domain and
 * application layers, ISO-8601 UTC text on the wire, C-3). Everything else — the phase names, the
 * remaining interval, the counts, the masked phone number — is already the documented shape, so
 * there is exactly one place a response field can be renamed or dropped by accident.
 *
 * The refusal and transport-error envelopes are built in `server.js`; this module never decides
 * whether a result is a refusal.
 */

import { formatInstant } from './wire.js';

function formSummary(summary) {
  return {
    form_ref: summary.form_ref,
    name: summary.name,
    opens_at: formatInstant(summary.opens_at),
    closes_at: formatInstant(summary.closes_at),
    phase: summary.phase,
  };
}

/** A voting form as the form-view operation returns it: options, phase and the countdown value. */
export function formView(view) {
  return {
    form_ref: view.form_ref,
    name: view.name,
    opens_at: formatInstant(view.opens_at),
    closes_at: formatInstant(view.closes_at),
    phase: view.phase,
    remaining_ms: view.remaining_ms,
    options: view.options.map((option) => ({
      option_ref: option.option_ref,
      label: option.label,
      position: option.position,
    })),
  };
}

export function formList(forms) {
  return { forms: forms.map(formSummary) };
}

/** The per-option aggregate. Option order is presentation order; a zero count is a number. */
export function countRows(rows) {
  return rows.map((row) => ({
    option_ref: row.option_ref,
    label: row.label,
    count: row.count,
  }));
}
