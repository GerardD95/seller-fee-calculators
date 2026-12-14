// Fee rules. Every rate below was read from the platform's official page on VERIFIED (see SOURCES).
// Anything we could not verify is listed in UNVERIFIED and is never used in a calculation.
export const VERIFIED = '2026-12-14';

export const UNVERIFIED = [
  { name: 'Shopify (Payments and plan fees)', why: 'The official pricing page shows rates by country and plan and served us euro prices only; we could not read the US table.' },
  { name: 'Stripe', why: 'The official pricing page is localised and we could not read the US rate card.' },
  { name: 'PayPal', why: 'The official merchant-fee page returned an access error (HTTP 403) to our check.' },
  { name: 'Poshmark, Depop, Vinted, Mercari', why: 'Not checked yet. We only publish rates we have verified.' },
  { name: 'Amazon FBA fulfilment fees', why: 'These depend on size, weight and season. Enter your own figure from Amazon\'s Revenue Calculator.' },
];

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Etsy payment processing, "Location of Bank Account" table (US, UK and euro-area rows).
const ETSY_PP = {
  us: { label: 'United States (USD)', cur: '$', pct: 3, flat: 0.25 },
  uk: { label: 'United Kingdom (GBP)', cur: '£', pct: 4, flat: 0.2 },
  de: { label: 'Germany (EUR)', cur: '€', pct: 4, flat: 0.3 },
  nl: { label: 'Netherlands (EUR)', cur: '€', pct: 4, flat: 0.3 },
  fr: { label: 'France (EUR)', cur: '€', pct: 4, flat: 0.3 },
  ie: { label: 'Ireland (EUR)', cur: '€', pct: 4, flat: 0.3 },
  es: { label: 'Spain (EUR)', cur: '€', pct: 4, flat: 0.3 },
  it: { label: 'Italy (EUR)', cur: '€', pct: 4, flat: 0.3 },
};

// eBay US "Basic fees for most categories": rate on total sale up to cap, 2.35% above the cap.
const EBAY_CATS = {
  most: { label: 'Most categories', rule: 'cap', pct: 13.6, cap: 7500 },
  media: { label: 'Books, Movies & TV, Music', rule: 'cap', pct: 15.3, cap: 7500 },
  coins: { label: 'Coins & Paper Money (not bullion)', rule: 'cap', pct: 13.25, cap: 7500 },
  cards: { label: 'Trading cards, comics, collectible card games', rule: 'cap', pct: 13.25, cap: 7500 },
  handbags: { label: "Women's Bags & Handbags", rule: 'cliff', pct: 15, over: 9, at: 2000 },
  jewelry: { label: 'Jewelry (not watches, parts)', rule: 'cliff', pct: 15, over: 9, at: 5000 },
};

// Amazon US referral fees. marginal = each slice at its own rate; threshold = whole price at the bracket's rate.
const AMZ_CATS = {
  everything: { label: 'Everything Else', t: [[null, 15]], min: 0.3 },
  home: { label: 'Home and Kitchen', t: [[null, 15]], min: 0.3 },
  beauty: { label: 'Beauty, Health and Personal Care', m: 'threshold', t: [[10, 8], [null, 15]], min: 0.3 },
  clothing: { label: 'Clothing and Accessories', m: 'threshold', t: [[15, 5], [20, 10], [null, 17]], min: 0.3 },
  footwear: { label: 'Footwear', t: [[null, 15]], min: 0.3 },
  jewelry: { label: 'Jewelry', t: [[250, 20], [null, 5]], min: 0.3 },
  watches: { label: 'Watches', t: [[1500, 16], [null, 3]], min: 0.3 },
  bags: { label: 'Backpacks, Handbags, and Luggage', t: [[null, 15]], min: 0.3 },
  baby: { label: 'Baby Products', m: 'threshold', t: [[10, 8], [null, 15]], min: 0.3 },
  toys: { label: 'Toys and Games', t: [[null, 15]], min: 0.3 },
  sports: { label: 'Sports and Outdoors', t: [[null, 15]], min: 0.3 },
  tools: { label: 'Tools and Home Improvement', t: [[null, 15]], min: 0.3 },
  office: { label: 'Office Products', t: [[null, 15]], min: 0.3 },
  pets: { label: 'Pet Supplies (veterinary diets are 22%)', t: [[null, 15]], min: 0.3 },
  lawn: { label: 'Lawn and Garden', t: [[null, 15]], min: 0.3 },
  furniture: { label: 'Furniture', t: [[200, 15], [null, 10]], min: 0.3 },
  eleacc: { label: 'Electronics Accessories', t: [[100, 15], [null, 8]], min: 0.3 },
  eleccons: { label: 'Consumer Electronics', t: [[null, 8]], min: 0.3 },
  computers: { label: 'Computers', t: [[null, 8]], min: 0.3 },
  auto: { label: 'Automotive and Powersports', t: [[null, 12]], min: 0.3 },
  industrial: { label: 'Business, Industrial, and Scientific Supplies', t: [[null, 12]], min: 0.3 },
  music: { label: 'Musical Instruments and AV Production', t: [[null, 15]], min: 0.3 },
  eyewear: { label: 'Eyewear', t: [[null, 15]], min: 0.3 },
  grocery: { label: 'Grocery and Gourmet', m: 'threshold', t: [[15, 8], [null, 15]], min: 0 },
  media: { label: 'Media: Books, DVD, Music, Software, Video (+$1.80 closing fee)', t: [[null, 15]], min: 0, closing: 1.8 },
  games: { label: 'Video Games and Gaming Accessories', t: [[null, 15]], min: 0 },
};

function amazonReferral(cat, base) {
  let fee = 0;
  if (cat.m === 'threshold') {
    const tier = cat.t.find(([upTo]) => upTo === null || base <= upTo);
    fee = (base * tier[1]) / 100;
  } else {
    let prev = 0;
    for (const [upTo, pct] of cat.t) {
      const top = upTo === null ? base : Math.min(base, upTo);
      if (top > prev) fee += ((top - prev) * pct) / 100;
      prev = upTo === null ? base : upTo;
      if (upTo === null || base <= upTo) break;
    }
  }
  return Math.max(fee, cat.min);
}

const opt = (o) => Object.entries(o).map(([value, v]) => ({ value, label: v.label }));

export const PLATFORMS = {
  etsy: {
    id: 'etsy',
    name: 'Etsy',
    cur: (o) => ETSY_PP[o.variant]?.cur ?? '$',
    hasShipping: true,
    variantLabel: 'Where is your bank account?',
    variants: opt(ETSY_PP),
    defaultVariant: 'us',
    fields: [
      { id: 'buyerTax', label: 'Sales tax the buyer pays (%)', type: 'number', default: 0, hint: 'Etsy charges payment processing on the tax too. Leave 0 if you are unsure.' },
      { id: 'adSource', label: 'Did this order come from an Etsy Offsite Ad?', type: 'select', default: 'none', options: [{ value: 'none', label: 'No' }, { value: '15', label: 'Yes, shop under $10,000 a year (15%)' }, { value: '12', label: 'Yes, shop over $10,000 a year (12%)' }], hint: 'Offsite Ads are charged only when a sale came from one.' },
    ],
    sources: [
      { label: 'Etsy Fee Basics', url: 'https://help.etsy.com/hc/en-us/articles/360035902374-Etsy-Fee-Basics' },
      { label: 'Etsy payment processing fees (by country)', url: 'https://help.etsy.com/hc/en-us/articles/115015628847' },
      { label: "How Etsy's Offsite Ads work", url: 'https://help.etsy.com/hc/en-us/articles/360000338367' },
    ],
    notes: [
      'Etsy bills the $0.20 USD listing fee in your shop currency; non-US amounts here use 0.20 as an approximation.',
      'Etsy payment processing fees can carry VAT in some countries; this tool does not add it.',
    ],
    fees(o, f) {
      const pp = ETSY_PP[o.variant] ?? ETSY_PP.us;
      const sale = f.price + f.ship;
      const lines = [
        { id: 'listing', label: 'Listing fee ($0.20 per item sold)', amount: 0.2 },
        { id: 'transaction', label: 'Transaction fee (6.5% of item + shipping)', amount: (sale * 6.5) / 100 },
        { id: 'processing', label: `Payment processing (${pp.pct}% + ${pp.cur}${pp.flat.toFixed(2)})`, amount: ((sale + f.tax) * pp.pct) / 100 + pp.flat },
      ];
      const ad = Number(o.adSource);
      if (ad) lines.push({ id: 'offsite', label: `Offsite Ads fee (${ad}%)`, amount: (sale * ad) / 100 });
      return lines;
    },
  },

  ebay: {
    id: 'ebay',
    name: 'eBay',
    cur: () => '$',
    hasShipping: true,
    variantLabel: 'Category',
    variants: opt(EBAY_CATS),
    defaultVariant: 'most',
    fields: [
      { id: 'buyerTax', primary: true, label: 'Sales tax the buyer pays (%)', type: 'number', default: 7, hint: "Most US buyers pay sales tax, and eBay's fee is charged on it too. 7% is a typical rate; use 0 for tax-free sales." },
      { id: 'insertion', label: 'Insertion fee per item ($)', type: 'number', default: 0, hint: 'First 250 listings a month are free, then $0.35. Leave 0 if free.' },
    ],
    sources: [{ label: 'eBay Selling fees', url: 'https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822' }],
    notes: [
      'eBay US, private and business sellers in the standard fee table. Store subscription discounts, promoted listings and international fees are not included (use "ad spend" for promoted listings).',
      'eBay charges its final value fee on the full amount the buyer pays, including shipping and sales tax.',
    ],
    fees(o, f) {
      const cat = EBAY_CATS[o.variant] ?? EBAY_CATS.most;
      const total = f.price + f.ship + f.tax;
      let fvf;
      let label;
      if (cat.rule === 'cap') {
        fvf = (Math.min(total, cat.cap) * cat.pct) / 100 + (Math.max(total - cat.cap, 0) * 2.35) / 100;
        label = `Final value fee (${cat.pct}% of total sale)`;
      } else {
        const pct = total <= cat.at ? cat.pct : cat.over;
        fvf = (total * pct) / 100;
        label = `Final value fee (${pct}% of total sale)`;
      }
      const lines = [
        { id: 'fvf', label, amount: fvf },
        { id: 'order', label: `Per-order fee ($${total <= 10 ? '0.30' : '0.40'})`, amount: total <= 10 ? 0.3 : 0.4 },
      ];
      const ins = Number(o.insertion) || 0;
      if (ins > 0) lines.push({ id: 'insertion', label: 'Insertion fee', amount: ins });
      return lines;
    },
  },

  amazon: {
    id: 'amazon',
    name: 'Amazon',
    cur: () => '$',
    hasShipping: true,
    variantLabel: 'Fee category',
    variants: opt(AMZ_CATS),
    defaultVariant: 'everything',
    fields: [
      { id: 'fulfilment', primary: true, label: 'Who ships it?', type: 'select', default: 'fbm', options: [{ value: 'fbm', label: 'Me (FBM): use the shipping cost above' }, { value: 'fba', label: 'Amazon (FBA): enter the FBA fee' }] },
      { id: 'fbaFee', primary: true, label: 'FBA fulfilment fee per unit ($)', type: 'number', default: 0, showIf: { fulfilment: 'fba' }, hint: "Get it from Amazon's Revenue Calculator; it depends on size and weight." },
      { id: 'plan', label: 'Selling plan', type: 'select', default: 'individual', options: [{ value: 'individual', label: 'Individual ($0.99 per item sold)' }, { value: 'pro', label: 'Professional ($39.99 per month)' }] },
      { id: 'monthlyUnits', label: 'Units you sell per month', type: 'number', default: 100, showIf: { plan: 'pro' }, hint: 'Spreads the $39.99 over your monthly sales.' },
    ],
    sources: [{ label: 'Amazon selling plans and referral fees', url: 'https://sell.amazon.com/pricing' }],
    notes: [
      'Amazon US. A selection of the most common fee categories; the referral fee is charged on item price plus shipping and gift wrap.',
      'Storage, returns processing, advertising, inbound shipping and new-brand incentives are not included. Use the other-costs and ad-spend fields.',
    ],
    shipCostApplies: (o) => o.fulfilment !== 'fba',
    fees(o, f) {
      const cat = AMZ_CATS[o.variant] ?? AMZ_CATS.everything;
      const lines = [{ id: 'referral', label: 'Referral fee', amount: amazonReferral(cat, f.price + f.ship) }];
      if (cat.closing) lines.push({ id: 'closing', label: 'Media closing fee', amount: cat.closing });
      if (o.plan === 'pro') {
        const units = Math.max(Number(o.monthlyUnits) || 0, 1);
        lines.push({ id: 'plan', label: `Professional plan ($39.99 ÷ ${units} units)`, amount: 39.99 / units });
      } else {
        lines.push({ id: 'plan', label: 'Individual plan fee ($0.99 per item)', amount: 0.99 });
      }
      if (o.fulfilment === 'fba') lines.push({ id: 'fba', label: 'FBA fulfilment (your figure)', amount: Number(o.fbaFee) || 0 });
      return lines;
    },
  },

  gumroad: {
    id: 'gumroad',
    name: 'Gumroad',
    cur: () => '$',
    hasShipping: false,
    variantLabel: 'How did the buyer find you?',
    variants: [
      { value: 'direct', label: 'Your profile or direct link (10% + $0.50, plus card processing)' },
      { value: 'directHigh', label: 'Direct link, after $20,000 in sales this month (5% + $0.50, plus card processing)' },
      { value: 'discover', label: 'Gumroad Discover marketplace (30%, processing included)' },
    ],
    defaultVariant: 'direct',
    fields: [],
    sources: [{ label: 'Gumroad pricing', url: 'https://gumroad.com/pricing' }, { label: "Gumroad's fees (help center)", url: 'https://gumroad.com/help/article/66-gumroads-fees' }],
    notes: [
      'Gumroad is the Merchant of Record since 1 January 2025 and handles sales tax and VAT, so no buyer tax is added here.',
      'Card processing (2.9% + $0.30) is charged on top of the 10% + $0.50 fee for direct sales; Discover\'s 30% already includes it. PayPal payments carry PayPal\'s own fees instead, which are not shown here.',
      'Payout and currency-conversion fees by country are not included.',
    ],
    fees(o, f) {
      if (o.variant === 'discover') return [{ id: 'discover', label: 'Gumroad fee (30% Discover, processing included)', amount: (f.price * 30) / 100 }];
      const pct = o.variant === 'directHigh' ? 5 : 10;
      return [
        { id: 'direct', label: `Gumroad fee (${pct}% + $0.50)`, amount: (f.price * pct) / 100 + 0.5 },
        { id: 'card', label: 'Card processing (2.9% + $0.30)', amount: (f.price * 2.9) / 100 + 0.3 },
      ];
    },
  },
};

export const ORDER = ['etsy', 'ebay', 'amazon', 'gumroad'];
export { r2 };
