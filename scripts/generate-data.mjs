// Regenerates src/data/sales.js with the same shape and a new seed.
// Usage: node scripts/generate-data.mjs [seed]
import { writeFileSync } from 'node:fs';

const seed = Number(process.argv[2] ?? 21);
let state = seed;
const random = () => {
  // Small deterministic PRNG so the sample data can be regenerated exactly.
  state = (state * 1664525 + 1013904223) % 4294967296;
  return state / 4294967296;
};
const pick = (list, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let point = random() * total;
  for (let i = 0; i < list.length; i += 1) {
    point -= weights[i];
    if (point <= 0) return list[i];
  }
  return list[list.length - 1];
};

const categories = ['Software', 'Hardware', 'Courses', 'Support', 'Books'];
const weights = [34, 20, 22, 14, 10];
const products = {
  Software: ['Pro licence', 'Team licence', 'Add-on pack'],
  Hardware: ['Keyboard', 'Monitor', 'Dock'],
  Courses: ['Python basics', 'Design systems', 'SQL for analysts'],
  Support: ['Priority support', 'Onboarding call'],
  Books: ['Field guide', 'Workbook'],
};
const basePrice = { Software: 89, Hardware: 129, Courses: 49, Support: 149, Books: 24 };
const channels = ['Direct', 'Marketplace', 'Referral'];

const months = [];
for (let i = 0; i < 12; i += 1) {
  const date = new Date(Date.UTC(2025, 11 + i, 1));
  months.push(date.toISOString().slice(0, 7));
}

const rows = [];
let id = 1000;
months.forEach((month, index) => {
  const growth = 1 + index * 0.045;
  // Order counts move around month to month, the way a real shop does.
  const ordersThisMonth = 30 + Math.floor(random() * 17);
  for (let n = 0; n < ordersThisMonth; n += 1) {
    const category = pick(categories, weights);
    const product = products[category][Math.floor(random() * products[category].length)];
    rows.push({
      id: `ORD-${id++}`,
      month,
      date: `${month}-${String(1 + Math.floor(random() * 28)).padStart(2, '0')}`,
      category,
      product,
      channel: pick(channels, [55, 30, 15]),
      amount: Math.round(basePrice[category] * growth * (0.75 + random() * 0.85) * 100) / 100,
      refunded: random() < 0.045,
      units: 1 + Math.floor(random() * 3),
    });
  }
});

const header = `// Generated sample data: 12 months of orders for a small software shop.
// One row per order. Regenerate with \`node scripts/generate-data.mjs [seed]\`.

export const orders = `;
writeFileSync(new URL('../src/data/sales.js', import.meta.url), `${header}${JSON.stringify(rows, null, 2)};\n`);
console.log(`wrote ${rows.length} orders across ${months.length} months (seed ${seed})`);
