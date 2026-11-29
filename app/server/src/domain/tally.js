/**
 * Counting — CR-3 read back.
 *
 * Pure: takes already-decrypted choices and the option list, returns counts. No database, no
 * crypto, so the arithmetic that decides an election can be tested exhaustively.
 *
 * A ballot that cannot be decrypted is not silently dropped: it is reported in `failures`,
 * because a tampered ballot is something the administrator needs to see.
 */

export function tally(options, choices) {
  const counts = new Map(options.map((o) => [o.id, 0]));
  let failures = 0;

  for (const c of choices) {
    const id = c && Number(c.optionId);
    if (counts.has(id)) counts.set(id, counts.get(id) + 1);
    else failures += 1;
  }

  const total = [...counts.values()].reduce((a, n) => a + n, 0);
  const rows = options
    .map((o) => ({
      optionId: o.id,
      label: o.label,
      votes: counts.get(o.id),
      share: total === 0 ? 0 : Number(((counts.get(o.id) / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.votes - a.votes || a.optionId - b.optionId);

  return { rows, total, failures };
}
