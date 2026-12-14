import { PLATFORMS, r2 } from './fees.js';

const num = (v) => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// Profit for ONE unit sold as its own order.
export function calculate(input) {
  const p = PLATFORMS[input.platform];
  if (!p) throw new Error(`Unknown platform: ${input.platform}`);
  const o = { variant: p.defaultVariant, ...(input.opts || {}) };
  // Buyer sales tax: an explicit taxPct wins, otherwise the platform field (eBay defaults to 7% in the app).
  const taxPct = input.taxPct !== undefined && input.taxPct !== '' ? num(input.taxPct) : num(o.buyerTax);
  const f = {
    price: num(input.price),
    ship: p.hasShipping ? num(input.shipCharged) : 0,
    tax: p.id === 'ebay' || p.id === 'etsy' ? (num(input.price) + (p.hasShipping ? num(input.shipCharged) : 0)) * taxPct / 100 : 0,
  };
  const lines = p.fees(o, f).map((l) => ({ ...l, amount: r2(l.amount) }));
  const fees = r2(lines.reduce((s, l) => s + l.amount, 0));
  const cost = num(input.cost);
  const shipCost = p.hasShipping && (p.shipCostApplies ? p.shipCostApplies(o) : true) ? num(input.shipCost) : 0;
  const other = num(input.otherCost);
  const ads = r2((f.price * num(input.adPct)) / 100);
  const revenue = r2(f.price + f.ship);
  const profit = r2(revenue - fees - cost - shipCost - other - ads);
  const incomeTax = profit > 0 ? r2((profit * num(input.incomeTaxPct)) / 100) : 0;
  const qty = Math.max(Math.floor(num(input.quantity)) || 1, 1);
  return {
    currency: p.cur(o),
    qty,
    price: f.price,
    revenue,
    lines,
    fees,
    cost,
    shipCost,
    other,
    ads,
    buyerTax: r2(f.tax),
    profit,
    margin: revenue > 0 ? profit / revenue : 0,
    roi: cost + shipCost + other > 0 ? profit / (cost + shipCost + other) : null,
    incomeTax,
    afterTax: r2(profit - incomeTax),
    totals: {
      revenue: r2(revenue * qty),
      fees: r2(fees * qty),
      profit: r2(profit * qty),
      afterTax: r2((profit - incomeTax) * qty),
    },
  };
}

// Smallest item price (to the cent) whose profit meets the target. Fees are piecewise in price
// (e.g. Amazon clothing jumps to 17% above $20), so we scan upward instead of assuming a monotonic curve.
// target: { profit: amount } or { margin: percent }
export function solvePrice(input, target) {
  const ok = (price) => {
    const r = calculate({ ...input, price });
    if ('margin' in target) return r.price > 0 && r.profit >= 0 && r.margin * 100 >= target.margin - 1e-9;
    return r.profit >= target.profit - 1e-9;
  };
  if ('margin' in target && target.margin >= 100) return null;
  const base = num(input.cost) + num(input.shipCost) + num(input.otherCost) + Math.max(target.profit || 0, 0);
  const limit = Math.max(1000, base * 50);
  const step = 0.25;
  let prevProfit = -Infinity;
  for (let p = 0; p <= limit; p += step) {
    const profit = p > 0 ? calculate({ ...input, price: p }).profit : -Infinity;
    // A fee bracket can jump up inside this step (e.g. Amazon clothing above $15). Then a narrow band of
    // prices just below the jump can meet the target even though neither step does: check those cents.
    if (p > 0 && profit < prevProfit - 1e-9) {
      for (let c = Math.round((p - step) * 100) + 1; c < Math.round(p * 100); c++) {
        if (ok(c / 100)) return c / 100;
      }
    }
    prevProfit = profit;
    if (p > 0 && ok(p)) {
      let lo = Math.max(p - step, 0);
      for (let c = Math.round(lo * 100) + 1; c <= Math.round(p * 100); c++) {
        if (c > 0 && ok(c / 100)) return c / 100;
      }
      return p;
    }
  }
  return null;
}

export const breakEvenPrice = (input) => solvePrice(input, { profit: 0 });
