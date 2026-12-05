import { describe, expect, it } from 'vitest';
import {
  calculateProductMarginPct,
  calculateRoas,
  computeAnalyticsSnapshot,
  generateDeterministicRecommendations,
} from '@/lib/analytics/engine';
import {
  buildDemoAdSpends,
  buildDemoBusinesses,
  buildDemoProducts,
  buildDemoTransactions,
  DEMO_BUSINESS_ID,
} from '@/lib/seed/demo-data';

describe('Deterministic Analytics Engine', () => {
  it('calculates product gross margin percentage accurately', () => {
    expect(calculateProductMarginPct(20000, 8000)).toBe(60);
    expect(calculateProductMarginPct(25000, 18500)).toBe(26);
    expect(calculateProductMarginPct(0, 5000)).toBe(0);
  });

  it('calculates ROAS accurately and handles zero ad spend', () => {
    expect(calculateRoas(2150000, 450000)).toBe(4.78);
    expect(calculateRoas(100000, 0)).toBe(0);
  });

  it('flags Matcha Latte HPP spike > 10% and low margin < 30% on demo data', () => {
    const biz = buildDemoBusinesses()[0]!;
    const products = buildDemoProducts(DEMO_BUSINESS_ID);
    const txs = buildDemoTransactions(DEMO_BUSINESS_ID, products, new Date('2026-12-05T12:00:00+07:00'), 90);
    const ads = buildDemoAdSpends(DEMO_BUSINESS_ID);

    const snap = computeAnalyticsSnapshot({
      business: biz,
      products,
      transactions: txs,
      adSpends: ads,
      periodDays: 30,
    });

    expect(snap.hasSufficientData).toBe(true);
    expect(snap.sevenDayTrend).toHaveLength(7);
    expect(snap.healthScore.score).toBeGreaterThanOrEqual(60);

    const matcha = snap.productRankings.find((p) => p.name === 'Matcha Latte');
    expect(matcha).toBeDefined();
    expect(matcha!.marginPct).toBeLessThan(30);
    expect(matcha!.hppChangePct).toBeGreaterThan(10);
    expect(matcha!.badge).toBe('Margin Rendah');

    const recs = generateDeterministicRecommendations(biz, products, txs, ads, snap);
    expect(recs.length).toBeGreaterThanOrEqual(3);
    expect(recs.some((r) => r.category === 'bundling')).toBe(true);
    expect(recs.some((r) => r.category === 'harga_hpp')).toBe(true);
  });

  it('refuses guessing when data is insufficient (<10 transactions)', () => {
    const biz = buildDemoBusinesses()[0]!;
    const products = buildDemoProducts(DEMO_BUSINESS_ID);
    const tinyTxs = buildDemoTransactions(DEMO_BUSINESS_ID, products).slice(0, 3);

    const snap = computeAnalyticsSnapshot({
      business: biz,
      products,
      transactions: tinyTxs,
      adSpends: [],
      periodDays: 30,
    });

    expect(snap.hasSufficientData).toBe(false);
    expect(snap.healthScore.diagnosis).toContain('minimal 10 transaksi');
    const recs = generateDeterministicRecommendations(biz, products, tinyTxs, [], snap);
    expect(recs).toHaveLength(0);
  });
});
