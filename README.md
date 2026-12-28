# Sales dashboard

A React dashboard for a year of order data: revenue trend, category mix, channel split, top products, and four headline figures that compare the selected period with the one before it.

![Dashboard screenshot](docs/dashboard.png)

Built with Vite, React 18 and Recharts. All the data work is in plain functions in `src/lib/aggregate.js`, which is what the tests cover.

## What it does

- **Range picker** for the last 3, 6 or 12 months; every figure and chart follows it
- **KPI cards** with the change against the equivalent previous period (refund rate is inverted: down is good)
- **Revenue by month** area chart, with orders and average order value in the tooltip
- **Revenue by category** horizontal bars, sorted by revenue
- **Channel split** as CSS bars with shares
- **Top products** table by revenue
- Refunded orders count for nothing in revenue, so the numbers are net

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm test           # 17 unit tests on the data helpers
npm run build      # production build into dist/
npm run preview    # serve the build
```

## Screenshots

| Desktop | Phone |
| --- | --- |
| ![Desktop](docs/dashboard.png) | ![Mobile](docs/dashboard-mobile.png) |

Both captured from the production build with headless Chrome.

## Tests

```
$ npm test
 ✓ tests/aggregate.test.js  (17 tests)

 Test Files  1 passed (1)
      Tests  17 passed (17)
```

The suite covers month selection and filtering, revenue net of refunds, average order value, refund rate, percentage change including the zero-baseline case, the three groupings (month, category, channel), top-N ordering, and the period-over-period comparison at both ends of the data.

## Data

`src/data/sales.js` holds 425 generated orders across 12 months. Regenerate it with a different seed:

```bash
node scripts/generate-data.mjs 42
```

The generator is deterministic, so the same seed always produces the same file.

## Notes

- `dist/` is not committed; `npm run build` produces it.
- Recharts makes the bundle about 160 kB gzipped. For a dashboard that is fine; if it mattered I would lazy-load the chart panels.
- Charts have animation switched off so a page load renders the final state immediately (and screenshots are honest).

## Licence

MIT. See [LICENSE](LICENSE).

---

Part of my portfolio: **[7ussein-hup.github.io](https://7ussein-hup.github.io)** · all projects and their code on [GitHub](https://github.com/7ussein-hup).
