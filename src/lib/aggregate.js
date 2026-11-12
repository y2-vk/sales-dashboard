// Pure data helpers. Kept out of the components so they can be unit tested
// without a DOM, and so the chart code stays about charts.

export function monthList(orders) {
  return [...new Set(orders.map((o) => o.month))].sort();
}

/** The last `count` months present in the data, oldest first. */
export function lastMonths(orders, count) {
  return monthList(orders).slice(-count);
}

export function filterMonths(orders, months) {
  const wanted = new Set(months);
  return orders.filter((o) => wanted.has(o.month));
}

const net = (order) => (order.refunded ? 0 : order.amount);

export function kpis(orders) {
  const count = orders.length;
  const revenue = orders.reduce((sum, o) => sum + net(o), 0);
  const refunds = orders.filter((o) => o.refunded);
  return {
    revenue: round2(revenue),
    orders: count,
    averageOrderValue: count ? round2(revenue / count) : 0,
    refundRate: count ? round2((refunds.length / count) * 100) : 0,
    units: orders.reduce((sum, o) => sum + o.units, 0),
  };
}

/** Percentage change between two numbers, guarding against a zero baseline. */
export function percentChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return round2(((current - previous) / previous) * 100);
}

export function revenueByMonth(orders) {
  const buckets = new Map();
  for (const order of orders) {
    const bucket = buckets.get(order.month) ?? { month: order.month, revenue: 0, orders: 0 };
    bucket.revenue += net(order);
    bucket.orders += 1;
    buckets.set(order.month, bucket);
  }
  return [...buckets.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((b) => ({ ...b, revenue: round2(b.revenue) }));
}

export function revenueByCategory(orders) {
  const buckets = new Map();
  for (const order of orders) {
    const bucket = buckets.get(order.category) ?? { category: order.category, revenue: 0, orders: 0 };
    bucket.revenue += net(order);
    bucket.orders += 1;
    buckets.set(order.category, bucket);
  }
  return [...buckets.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .map((b) => ({ ...b, revenue: round2(b.revenue) }));
}

export function revenueByChannel(orders) {
  const buckets = new Map();
  for (const order of orders) {
    const bucket = buckets.get(order.channel) ?? { channel: order.channel, revenue: 0 };
    bucket.revenue += net(order);
    buckets.set(order.channel, bucket);
  }
  const total = [...buckets.values()].reduce((sum, b) => sum + b.revenue, 0);
  return [...buckets.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .map((b) => ({ ...b, revenue: round2(b.revenue), share: total ? round2((b.revenue / total) * 100) : 0 }));
}

export function topProducts(orders, limit = 5) {
  const buckets = new Map();
  for (const order of orders) {
    const key = `${order.category} · ${order.product}`;
    const bucket = buckets.get(key) ?? { product: order.product, category: order.category, revenue: 0, units: 0 };
    bucket.revenue += net(order);
    bucket.units += order.units;
    buckets.set(key, bucket);
  }
  return [...buckets.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
    .map((b) => ({ ...b, revenue: round2(b.revenue) }));
}

/** Compare the selected months against the same number of months before them. */
export function periodComparison(orders, selectedMonths) {
  const all = monthList(orders);
  const firstIndex = all.indexOf(selectedMonths[0]);
  const span = selectedMonths.length;
  const previousMonths = firstIndex > 0 ? all.slice(Math.max(0, firstIndex - span), firstIndex) : [];

  const current = kpis(filterMonths(orders, selectedMonths));
  const previous = kpis(filterMonths(orders, previousMonths));

  return {
    current,
    previous,
    deltas: {
      revenue: percentChange(current.revenue, previous.revenue),
      orders: percentChange(current.orders, previous.orders),
      averageOrderValue: percentChange(current.averageOrderValue, previous.averageOrderValue),
      refundRate: percentChange(current.refundRate, previous.refundRate),
    },
  };
}

function round2(value) {
  return Math.round(value * 100) / 100;
}
