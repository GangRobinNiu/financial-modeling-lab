// Exact fixed-point oracle. No application code or decimal library.
const scale = 10n ** 60n;
const basis = 10000n;
export type Fixture = {
  start: bigint;
  adds: bigint;
  churnBP: bigint;
  priceCents: bigint;
  fixedCents: bigint;
  costBP: bigint;
};
export const original: Fixture = {
  start: 1000n,
  adds: 50n,
  churnBP: 200n,
  priceCents: 10000n,
  fixedCents: 6000000n,
  costBP: 2000n,
};
export const additional: Fixture[] = [
  { ...original, churnBP: 400n },
  { ...original, churnBP: 100n, adds: 70n },
  { ...original, churnBP: 400n, adds: 30n },
  { ...original, churnBP: 0n, priceCents: 5n, costBP: 5000n, adds: 1n },
  { ...original, churnBP: 10000n, adds: 0n, costBP: 10000n },
  { start: 37n, adds: 11n, churnBP: 317n, priceCents: 1299n, fixedCents: 179999n, costBP: 1749n },
  {
    ...original,
    start: 999999n,
    adds: 1000000n,
    priceCents: 99999999n,
    churnBP: 1n,
    costBP: 9999n,
  },
];

function exact(n: bigint) {
  const digits = (n < 0n ? -n : n).toString().padStart(61, "0");
  return `${(n < 0n ? "-" : "") + digits.slice(0, -60)}.${digits.slice(-60)}`;
}
export function reference(f: Fixture) {
  // Solve C(t) directly with geometric survival of the initial and new cohorts.
  function customers(t: bigint) {
    if (!f.churnBP) return (f.start + t * f.adds) * scale;
    const retained = (scale * (basis - f.churnBP) ** t) / basis ** t;
    return f.start * retained + (f.adds * basis * (scale - retained)) / f.churnBP;
  }
  const expected: Record<string, string> = {};
  let sales = 0n;
  for (let t = 1n; t <= 12n; t++) {
    const end = customers(t),
      open = customers(t - 1n);
    const revenue = (end * f.priceCents) / 100n;
    const gross = (revenue * (basis - f.costBP)) / basis;
    const fixed = (f.fixedCents * scale) / 100n;
    const values = {
      beginning: open,
      new: f.adds * scale,
      lost: open + f.adds * scale - end,
      ending: end,
      revenue,
      variable: revenue - gross,
      gross,
      expenses: fixed,
      profit: gross - fixed,
    };
    for (const [key, v] of Object.entries(values)) expected[key + (t - 1n)] = exact(v);
    sales += revenue;
  }
  const income = (sales * (basis - f.costBP)) / basis - (12n * f.fixedCents * scale) / 100n;
  expected.annual = exact(sales);
  expected.income = exact(income);
  const magnitude = income < 0n ? -income : income;
  const marginBP = sales
    ? ((magnitude * 10000n + sales / 2n) / sales) * (income < 0n ? -1n : 1n)
    : null;
  return { expected, marginBP };
}
