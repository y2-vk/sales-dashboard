import { describe, expect, it } from 'vitest';
import {
  filterMonths,
  kpis,
  lastMonths,
  percentChange,
  periodComparison,
  revenueByCategory,
  revenueByChannel,
  revenueByMonth,
  topProducts,
} from '../src/lib/aggregate.js';

const order = (over = {}) => ({
  id: 'ORD-1',
  month: '2026-01',
  category: 'Software',
  product: 'Pro licence',
  channel: 'Direct',
  amount: 100,
  refunded: false,
  units: 1,
  ...over,
});

const ORDERS = [
  order({ id: 'a', month: '2026-01', amount: 100 }),
  order({ id: 'b', month: '2026-01', amount: 200, category: 'Hardware', product: 'Keyboard' }),
  order({ id: 'c', month: '2026-02', amount: 300, refunded: true }),
  order({ id: 'd', month: '2026-02', amount: 400, channel: 'Referral', category: 'Courses', product: 'Python basics', units: 2 }),
  order({ id: 'e', month: '2026-03', amount: 500, category: 'Hardware', product: 'Keyboard' }),
];

describe('month helpers', () => {
  it('lists months oldest first without duplicates', () => {
    expect(lastMonths(ORDERS, 10)).toEqual(['2026-01', '2026-02', '2026-03']);
  });

  it('takes the last n months', () => {
    expect(lastMonths(ORDERS, 2)).toEqual(['2026-02', '2026-03']);
  });

  it('filters to the given months', () => {
    expect(filterMonths(ORDERS, ['2026-02']).map((o) => o.id)).toEqual(['c', 'd']);
  });
});

describe('kpis', () => {
  it('counts revenue net of refunds', () => {
    const result = kpis(ORDERS);
    expect(result.revenue).toBe(1200); // 100 + 200 + 0 + 400 + 500
    expect(result.orders).toBe(5);
    expect(result.units).toBe(6);
  });

  it('computes average order value on the same net revenue', () => {
    expect(kpis(ORDERS).averageOrderValue).toBe(240);
  });

  it('computes the refund rate as a percentage', () => {
    expect(kpis(ORDERS).refundRate).toBe(20);
  });

  it('handles an empty selection', () => {
    expect(kpis([])).toEqual({ revenue: 0, orders: 0, averageOrderValue: 0, refundRate: 0, units: 0 });
  });
});

describe('percentChange', () => {
  it('measures growth', () => expect(percentChange(150, 100)).toBe(50));
  it('measures decline', () => expect(percentChange(50, 100)).toBe(-50));
  it('treats a zero baseline as 100% growth', () => expect(percentChange(10, 0)).toBe(100));
  it('stays at zero when both are zero', () => expect(percentChange(0, 0)).toBe(0));
});

describe('grouping', () => {
  it('groups revenue by month in order', () => {
    expect(revenueByMonth(ORDERS)).toEqual([
      { month: '2026-01', revenue: 300, orders: 2 },
      { month: '2026-02', revenue: 400, orders: 2 },
      { month: '2026-03', revenue: 500, orders: 1 },
    ]);
  });

  it('sorts categories by revenue', () => {
    const result = revenueByCategory(ORDERS);
    expect(result[0]).toEqual({ category: 'Hardware', revenue: 700, orders: 2 });
    expect(result.map((row) => row.category)).toContain('Software');
  });

  it('gives channel shares that add up to 100', () => {
    const result = revenueByChannel(ORDERS);
    const total = result.reduce((sum, row) => sum + row.share, 0);
    expect(Math.round(total)).toBe(100);
    expect(result[0].channel).toBe('Direct');
  });

  it('lists top products by revenue and respects the limit', () => {
    const result = topProducts(ORDERS, 2);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ product: 'Keyboard', category: 'Hardware', revenue: 700, units: 2 });
  });
});

describe('periodComparison', () => {
  it('compares the selection with the months before it', () => {
    const result = periodComparison(ORDERS, ['2026-02', '2026-03']);
    expect(result.current.revenue).toBe(900);
    expect(result.previous.revenue).toBe(300);
    expect(result.deltas.revenue).toBe(200);
  });

  it('has no previous period at the start of the data', () => {
    const result = periodComparison(ORDERS, ['2026-01']);
    expect(result.previous.revenue).toBe(0);
    expect(result.deltas.revenue).toBe(100);
  });
});
