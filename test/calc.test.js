import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, solvePrice, breakEvenPrice } from '../src/calc.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} != ${b}`);

test('Etsy US: listing + 6.5% transaction on item+shipping + 3% + $0.25 processing', () => {
  const r = calculate({ platform: 'etsy', price: 25, shipCharged: 5, cost: 8, shipCost: 5 });
  assert.deepEqual(r.lines.map((l) => l.amount), [0.2, 1.95, 1.15]);
  near(r.fees, 3.3);
  near(r.profit, 13.7);
});

test('Etsy Offsite Ads 15% and 12%', () => {
  const a = calculate({ platform: 'etsy', price: 100, opts: { adSource: '15' } });
  const b = calculate({ platform: 'etsy', price: 100, opts: { adSource: '12' } });
  near(a.lines.find((l) => l.id === 'offsite').amount, 15);
  near(b.lines.find((l) => l.id === 'offsite').amount, 12);
});

test('Etsy UK and euro processing rates', () => {
  near(calculate({ platform: 'etsy', price: 100, opts: { variant: 'uk' } }).lines[2].amount, 4.2);
  near(calculate({ platform: 'etsy', price: 100, opts: { variant: 'nl' } }).lines[2].amount, 4.3);
});

test('eBay: 13.6% + $0.40 per order, $0.30 at $10 or less', () => {
  near(calculate({ platform: 'ebay', price: 20 }).fees, 3.12);
  near(calculate({ platform: 'ebay', price: 10 }).fees, 1.66);
});

test('eBay: 2.35% on the part above $7,500 and fees on buyer tax', () => {
  near(calculate({ platform: 'ebay', price: 8000 }).fees, 1020 + 11.75 + 0.4);
  near(calculate({ platform: 'ebay', price: 100, taxPct: 10 }).fees, 13.6 * 1.1 + 0.4);
});

test('eBay handbags: 15% up to $2,000, 9% on the whole sale above', () => {
  near(calculate({ platform: 'ebay', price: 2000, opts: { variant: 'handbags' } }).lines[0].amount, 300);
  near(calculate({ platform: 'ebay', price: 2001, opts: { variant: 'handbags' } }).lines[0].amount, 180.09);
});

test('Amazon clothing is bracketed on the whole price', () => {
  near(calculate({ platform: 'amazon', price: 15, opts: { variant: 'clothing' } }).lines[0].amount, 0.75);
  near(calculate({ platform: 'amazon', price: 20, opts: { variant: 'clothing' } }).lines[0].amount, 2);
  near(calculate({ platform: 'amazon', price: 20.01, opts: { variant: 'clothing' } }).lines[0].amount, 3.4);
});

test('Amazon marginal tiers, minimum fee, closing fee and plan', () => {
  near(calculate({ platform: 'amazon', price: 300, opts: { variant: 'jewelry' } }).lines[0].amount, 52.5);
  near(calculate({ platform: 'amazon', price: 1, opts: { variant: 'everything' } }).lines[0].amount, 0.3);
  const m = calculate({ platform: 'amazon', price: 10, opts: { variant: 'media' } });
  assert.equal(m.lines.find((l) => l.id === 'closing').amount, 1.8);
  near(calculate({ platform: 'amazon', price: 10, opts: { plan: 'pro', monthlyUnits: 40 } }).lines[1].amount, 1);
});

test('Amazon FBA uses the FBA fee instead of own shipping cost', () => {
  const r = calculate({ platform: 'amazon', price: 30, cost: 10, shipCost: 6, opts: { fulfilment: 'fba', fbaFee: 5 } });
  assert.equal(r.shipCost, 0);
  near(r.profit, 30 - 4.5 - 0.99 - 5 - 10);
});

test('Gumroad direct (fee + card processing), high-volume and Discover', () => {
  near(calculate({ platform: 'gumroad', price: 20 }).fees, 2.5 + 0.88);
  near(calculate({ platform: 'gumroad', price: 20, opts: { variant: 'directHigh' } }).fees, 1.5 + 0.88);
  near(calculate({ platform: 'gumroad', price: 20, opts: { variant: 'discover' } }).fees, 6);
  assert.equal(calculate({ platform: 'gumroad', price: 20, shipCharged: 9, shipCost: 9 }).revenue, 20);
});

test('margin, ad spend, other costs, income tax set-aside, quantity', () => {
  const r = calculate({ platform: 'gumroad', price: 100, otherCost: 5, adPct: 10, incomeTaxPct: 20, quantity: 3 });
  near(r.profit, 100 - 10.5 - 3.2 - 5 - 10);
  near(r.margin, 0.713);
  near(r.incomeTax, 14.26);
  near(r.totals.profit, 71.3 * 3);
});

test('solvePrice returns the cheapest cent that hits the target', () => {
  const input = { platform: 'gumroad', cost: 0 };
  const p = solvePrice(input, { profit: 10 });
  assert.equal(p, 12.4);
  assert.ok(calculate({ ...input, price: p }).profit >= 10);
  assert.ok(calculate({ ...input, price: p - 0.01 }).profit < 10);
});

test('solvePrice for a margin and for break-even on every platform', () => {
  for (const platform of ['etsy', 'ebay', 'amazon', 'gumroad']) {
    const input = { platform, cost: 8, shipCost: 4, shipCharged: 0 };
    const be = breakEvenPrice(input);
    assert.ok(calculate({ ...input, price: be }).profit >= 0, platform);
    assert.ok(calculate({ ...input, price: be - 0.01 }).profit < 0, platform);
    const p = solvePrice(input, { margin: 30 });
    assert.ok(calculate({ ...input, price: p }).margin >= 0.3 - 1e-9, platform);
    assert.ok(calculate({ ...input, price: p - 0.01 }).margin < 0.3, platform);
  }
});

test('solvePrice is impossible at 100% margin and handles the Amazon clothing cliff', () => {
  assert.equal(solvePrice({ platform: 'gumroad' }, { margin: 100 }), null);
  const input = { platform: 'amazon', cost: 9, opts: { variant: 'clothing' } };
  const p = solvePrice(input, { profit: 5 });
  assert.ok(calculate({ ...input, price: p }).profit >= 5);
  assert.ok(calculate({ ...input, price: p - 0.01 }).profit < 5);
});

test('bad input never produces NaN', () => {
  const r = calculate({ platform: 'etsy', price: 'abc', cost: -5, quantity: 0 });
  assert.ok(Object.values(r.totals).every(Number.isFinite));
  assert.equal(r.qty, 1);
});

test('eBay buyer sales tax: field default via opts, explicit taxPct wins', () => {
  near(calculate({ platform: 'ebay', price: 100, opts: { buyerTax: 7 } }).fees, 13.6 * 1.07 + 0.4);
  near(calculate({ platform: 'ebay', price: 100, taxPct: 0, opts: { buyerTax: 7 } }).fees, 13.6 + 0.4);
  near(calculate({ platform: 'ebay', price: 100 }).fees, 13.6 + 0.4);
});

test('solvePrice finds a narrow band just below a fee bracket jump', () => {
  const input = { platform: 'amazon', price: 15, shipCharged: 10.65, cost: 5.84, shipCost: 8.59, otherCost: 0.5, opts: { variant: 'clothing', fulfilment: 'fba', fbaFee: 5.35 } };
  const p = solvePrice(input, { margin: 10 });
  assert.equal(p, 4.28);
  assert.ok(calculate({ ...input, price: p }).margin >= 0.1);
});
