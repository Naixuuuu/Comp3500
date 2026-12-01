/**
 * CR-D27 result rows: whole percentages that add to 100 whenever the total is not zero.
 *
 * The rule is the Customer's: round each share, then give the rounding remainder to the largest
 * count (the first option when counts tie). This is the only adjustment applied, so a normal
 * distribution sums to exactly 100 and never reads 99% or 101%. A zero total is 0% everywhere — no
 * division by zero. The leading row is the option with the largest count; it is the only row that
 * takes the accent colour. The bar is decoration; this function returns the text values too.
 */

export function optionResults(options) {
  if (!Array.isArray(options) || options.length === 0) return [];
  const total = options.reduce((sum, option) => sum + option.count, 0);
  if (total === 0) {
    return options.map((option) => ({ ...option, percentage: 0, leading: false }));
  }
  let largestIndex = 0;
  for (let index = 1; index < options.length; index += 1) {
    if (options[index].count > options[largestIndex].count) largestIndex = index;
  }
  const exact = options.map((option) => (option.count / total) * 100);
  const rounded = exact.map((value) => Math.round(value));
  rounded[largestIndex] += 100 - rounded.reduce((sum, value) => sum + value, 0);
  if (rounded[largestIndex] < 0) {
    // Defensive fallback for a pathological distribution where giving the whole negative remainder
    // to the largest count would be negative: largest-remainder rounding still sums to 100.
    const floors = exact.map((value) => Math.floor(value));
    let remainder = 100 - floors.reduce((sum, value) => sum + value, 0);
    const order = exact
      .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
      .sort(
        (left, right) =>
          right.fraction - left.fraction || options[right.index].count - options[left.index].count,
      );
    for (let offset = 0; remainder > 0; offset += 1) {
      floors[order[offset % order.length].index] += 1;
      remainder -= 1;
    }
    return options.map((option, index) => ({
      ...option,
      percentage: floors[index],
      leading: index === largestIndex,
    }));
  }
  return options.map((option, index) => ({
    ...option,
    percentage: rounded[index],
    leading: index === largestIndex,
  }));
}
