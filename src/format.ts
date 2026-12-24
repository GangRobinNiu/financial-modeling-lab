import type { Decimal } from "decimal.js";
export const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export const metrics = [
  "Annual revenue",
  "Annual operating profit",
  "Operating margin",
  "Ending MRR",
];

export function format(n: Decimal | null, kind = "money", digits = 0, signed = false) {
  if (!n) return "—";
  const rounded = n.toDecimalPlaces(digits);
  const sign = rounded.isZero() ? "" : rounded.isNeg() ? "−" : signed ? "+" : "";
  const [whole, fraction] = rounded.abs().toFixed(digits).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const decimals = kind === "count" ? fraction?.replace(/0+$/, "") : fraction;
  return (
    sign +
    (kind === "money" ? "$" : "") +
    grouped +
    (decimals ? `.${decimals}` : "") +
    (kind === "percent" ? "%" : kind === "points" ? " pp" : "")
  );
}
export function summaryText(n: Decimal | null, i: number, detail = false) {
  return format(n, i === 2 ? "percent" : "money", i === 2 || detail ? 2 : 0);
}
