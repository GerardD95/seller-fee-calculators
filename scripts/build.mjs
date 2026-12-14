import fs from 'node:fs';
import path from 'node:path';
import { PLATFORMS, ORDER, VERIFIED, UNVERIFIED } from '../src/fees.js';
import { calculate } from '../src/calc.js';

const ORIGIN = 'https://gerardd95.github.io';
const BASE = '/seller-fee-calculators/';
const SITE = ORIGIN + BASE;
const SLUG = 'seller-fee-calculators';
const dist = path.resolve('dist');
const key = fs.readFileSync('indexnow.key', 'utf8').trim();
// Paid spreadsheet link: shown only when config/payment.json has enabled=true and an https checkout URL.
const pay = JSON.parse(fs.readFileSync('config/payment.json', 'utf8'));
const SHEET_ON = Boolean(pay.enabled && /^https:\/\//.test(pay.checkoutUrl || ''));

const money = (n) => `${n < 0 ? '−' : ''}$${Math.abs(n).toFixed(2)}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const GUIDES = {
  etsy: {
    path: 'etsy-fee-calculator/',
    title: 'Etsy Fee Calculator: what you keep after fees (2026 rates)',
    h1: 'Etsy fee calculator',
    desc: 'Free Etsy fee calculator with the current listing, transaction and payment processing fees. See your profit, margin and the price to charge. Rates sourced from Etsy, dated.',
    lede: 'Type your price and costs. See exactly what Etsy takes and what you keep.',
    example: { platform: 'etsy', price: 25, shipCharged: 5, cost: 8, shipCost: 5 },
    exampleText: 'A $25 item with $5 shipping charged to the buyer, $8 of materials and $5 of postage, from a US shop',
    table: [
      ['Listing fee', '$0.20 per listing, and $0.20 for each extra item sold from a multi-quantity listing. Charged whether or not it sells.'],
      ['Transaction fee', '6.5% of the order amount, including shipping and gift wrap you charge.'],
      ['Payment processing (US)', '3% + $0.25 of the total sale price, including shipping and sales tax. Rates differ by bank-account country: UK 4% + £0.20, Germany/Netherlands/France/Ireland/Spain/Italy 4% + €0.30.'],
      ['Offsite Ads', 'Only when an Offsite Ad led to the sale: 15% (shop under $10,000 a year) or 12% (over $10,000, and then mandatory).'],
    ],
    tips: [
      'Shipping you charge is part of the base for the 6.5% transaction fee and the processing fee. "Free shipping" does not avoid fees; it just moves the cost into your price.',
      'Offsite Ads can take 12-15% of an order on top of the other fees. A sale from one often has a much thinner margin; the calculator has a switch for it.',
      'Sales tax the buyer pays is included in the processing fee base. Use the "sales tax the buyer pays" field if you want to see that effect.',
    ],
    faq: [
      ['What are Etsy\'s fees?', 'A $0.20 listing fee, a 6.5% transaction fee on the item plus shipping, and a payment processing fee that depends on your bank country (3% + $0.25 for US shops). Optional Offsite Ads and Etsy Ads cost extra.'],
      ['Does Etsy charge fees on shipping?', 'Yes. The 6.5% transaction fee applies to the total order amount including shipping and gift wrap you charge, and the payment processing fee applies to the total sale price including shipping and sales tax.'],
      ['How do I price an Etsy item to make a profit?', 'Switch the calculator to "What should I charge?", enter your cost and the margin you want, and it solves the price for you, including every fee.'],
    ],
  },
  ebay: {
    path: 'ebay-fee-calculator/',
    title: 'eBay Fee Calculator: final value fees and profit (US, 2026)',
    h1: 'eBay fee calculator',
    desc: 'Free eBay fee calculator for US sellers: final value fee by category, per-order fee, profit, margin and break-even price. Rates sourced from eBay, dated.',
    lede: 'Enter what you will sell it for. See eBay\'s cut and the profit you keep.',
    example: { platform: 'ebay', price: 40, shipCharged: 0, cost: 12, shipCost: 7, opts: { buyerTax: 7 } },
    exampleText: 'A $40 item with free shipping ($7 postage you pay) that cost you $12, in a standard category, to a buyer who pays 7% sales tax',
    table: [
      ['Final value fee, most categories', '13.6% of the total amount of the sale up to $7,500, and 2.35% on the portion above $7,500, calculated per item.'],
      ['Per-order fee', '$0.30 for orders of $10.00 or less, $0.40 for orders over $10.00.'],
      ['Books, Movies & TV, Music', '15.3% up to $7,500, then 2.35%.'],
      ['Coins & Paper Money; trading cards, comics, collectible card games', '13.25% up to $7,500, then 2.35%.'],
      ['Women\'s Bags & Handbags', '15% if the sale is $2,000 or less, 9% if over $2,000.'],
      ['Jewelry (not watches or parts)', '15% if the sale is $5,000 or less, 9% if over $5,000.'],
      ['Insertion fee', 'First 250 listings a month are free in most categories, then $0.35 per listing.'],
    ],
    tips: [
      'The final value fee is charged on the total amount of the sale: item, shipping you collect, and sales tax. Most US buyers pay sales tax, so the calculator assumes 7% unless you change it. Free shipping lowers the fee base only because the shipping cost is already in your price.',
      'The per-order fee jumps from $0.30 to $0.40 above $10, so it matters for cheap items.',
      'Promoted Listings and store subscriptions are not in the fee table. Put your promoted-listing rate in the "ad spend" field.',
    ],
    faq: [
      ['How much does eBay charge to sell?', 'In most US categories, 13.6% of the total sale (item, shipping and sales tax) up to $7,500, plus $0.30 per order up to $10 or $0.40 above $10. Some categories differ.'],
      ['Does eBay take a fee on shipping and sales tax?', 'Yes. The final value fee is calculated on the total amount of the sale, which includes shipping costs collected from the buyer and sales tax.'],
      ['Are there separate payment processing fees?', 'eBay states you do not have to worry about third-party payment processing fees; the final value fee covers it.'],
    ],
  },
  amazon: {
    path: 'amazon-fba-fee-calculator/',
    title: 'Amazon FBA & FBM Fee Calculator: referral fees and profit (US, 2026)',
    h1: 'Amazon FBA & FBM fee calculator',
    desc: 'Free Amazon seller fee calculator (FBA and FBM): referral fee by category, plan fee, FBA fee input, profit, margin and break-even. Rates sourced from Amazon, dated.',
    lede: 'Pick your category and who ships. See referral fees, plan fee and what you keep.',
    example: { platform: 'amazon', price: 30, shipCharged: 0, cost: 9, shipCost: 4 },
    exampleText: 'A $30 item (Everything Else category) that cost $9 with $4 of postage, shipped by you (FBM) on the Individual plan',
    table: [
      ['Individual plan', '$0.99 per item sold, no monthly fee.'],
      ['Professional plan', '$39.99 per month, no per-item fee.'],
      ['Referral fee', 'A percentage of the total sales price (item + shipping + gift wrap) by category, with a minimum of $0.30 in most categories. Most categories are 15%; examples: Clothing 5% to $15, 10% to $20, 17% above; Electronics Accessories 15% up to $100 then 8%; Consumer Electronics 8%; Jewelry 20% up to $250 then 5%.'],
      ['Media closing fee', 'Books, DVD, Music, Software and Video add a $1.80 closing fee per item.'],
      ['FBA fulfilment fee', 'Depends on size, weight and season. We do not publish a table; enter your own figure from Amazon\'s Revenue Calculator.'],
    ],
    tips: [
      'Clothing referral fees use brackets on the whole price: 5% up to $15, 10% up to $20, 17% above. A $20.01 item pays $3.40 where a $20 item pays $2.00. The calculator reproduces that cliff.',
      'On the Professional plan the $39.99 is spread over the units you sell per month. Under about 40 units a month the Individual plan is usually cheaper.',
      'FBA costs for storage, returns and advertising are not in the referral table; use "other costs" and "ad spend".',
    ],
    faq: [
      ['What are Amazon seller fees?', 'A selling-plan fee ($0.99 per item on Individual or $39.99 per month on Professional), a referral fee that is a percentage of the total sales price by category, and FBA fulfilment fees if Amazon ships the order.'],
      ['What is the Amazon referral fee?', 'A category percentage of the total sales price (item price plus shipping and gift wrapping), usually 15%, with a minimum such as $0.30. Some categories use tiers or brackets.'],
      ['Is this an FBA calculator?', 'Yes. Choose "Amazon (FBA)" and type the FBA fee from Amazon\'s Revenue Calculator, and we add the referral and plan fees and work out profit and margin.'],
    ],
  },
  gumroad: {
    path: 'gumroad-fee-calculator/',
    title: 'Gumroad Fee Calculator: 10% + $0.50 plus card processing, or 30% on Discover (2026)',
    h1: 'Gumroad fee calculator',
    desc: 'Free Gumroad fee calculator: direct-sale fee (10% + $0.50 plus 2.9% + $0.30 card processing) vs the 30% Discover fee, profit, margin and the price to charge. Rates sourced from Gumroad, dated.',
    lede: 'See what Gumroad keeps on a sale, and what to charge to net the amount you want.',
    example: { platform: 'gumroad', price: 19, cost: 0 },
    exampleText: 'A $19 digital product sold through your own link',
    table: [
      ['Your profile or direct links', '10% + $0.50 per transaction, plus credit card processing of 2.9% + $0.30.'],
      ['High-volume months', 'Once your paid sales reach $20,000 in a calendar month, new direct sales that month are 5% + $0.50 (card processing still applies). Resets on the 1st.'],
      ['Gumroad Discover marketplace', '30% per transaction when new customers find you through Discover. This includes processing fees.'],
      ['PayPal payments', 'Charged PayPal\'s own merchant fees instead of card processing; not shown here.'],
      ['Monthly fee', 'None.'],
      ['Sales tax and VAT', 'Gumroad is Merchant of Record since 1 January 2025 and handles sales tax and VAT worldwide.'],
    ],
    tips: [
      'The fixed fees hurt low prices: on a $3 product, $0.50 + $0.30 fixed plus the percentages is $1.19, about 40% of the price.',
      'A Discover sale takes 30%, three times a direct sale. Sending your own audience to your direct link keeps far more.',
      'Gumroad does not require shipping or buyer tax inputs. Payout fees by country are not included here.',
    ],
    faq: [
      ['How much does Gumroad take?', '10% + $0.50 per transaction on sales through your profile or direct links, plus credit card processing of 2.9% + $0.30, so about $3.38 on a $20 sale. Discover sales are 30% with processing included. There is no monthly fee.'],
      ['Do I need to handle sales tax on Gumroad?', 'No. Gumroad has been the Merchant of Record since 1 January 2025 and handles sales tax collection and remittance worldwide, per its pricing page.'],
      ['What should I charge to make $10 profit?', 'Switch to "What should I charge?" and enter your target. For a direct sale with no other costs, $12.40 nets $10.00 after the Gumroad fee and card processing.'],
    ],
  },
};

const layout = ({ slug, depth, title, desc, h1, body, ld, nav }) => {
  const up = '../'.repeat(depth);
  const canonical = SITE + slug;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#eef1f6">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
<a class="brand" href="${up || './'}"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="5" width="26" height="22" rx="4" fill="#fff" stroke="#1d2433" stroke-width="2.5"/><path d="M9 12h14M9 17h9" stroke="#1d2433" stroke-width="2.5" stroke-linecap="round"/><circle cx="23" cy="21" r="4" fill="#c2410c"/></svg>Seller Fee Calculators</a>
<nav class="main" aria-label="Main">${nav}</nav>
</div></header>
<main id="main" class="wrap">
${body}
</main>
<footer><div class="wrap">
<p><strong>Estimates, not advice.</strong> Not affiliated with Etsy, eBay, Amazon or Gumroad. Fees change; always check the platform's own page before you rely on a number. Not tax or legal advice.</p>
<p>Privacy: the maths runs in your browser. We do not store what you type. One anonymous, cookie-free counter records page views and a coarse referrer. No accounts, no tracking cookies.</p>
<p><a href="${up}sources/">Sources and verification dates</a> · <a href="${up}about/">About</a> · <a href="https://github.com/GerardD95/seller-fee-calculators/issues">Report a wrong rate</a> · Last verified ${VERIFIED}</p>
</div></footer>
<script src="${up}count.js" data-key="${SLUG}" defer></script>
</body>
</html>
`;
};

const navFor = (up, cur) => [['etsy', 'Etsy'], ['ebay', 'eBay'], ['amazon', 'Amazon'], ['gumroad', 'Gumroad']]
  .map(([id, n]) => `<a href="${up}${GUIDES[id].path}"${cur === id ? ' aria-current="page"' : ''}>${n}</a>`).join('') + `<a href="${up}sources/"${cur === 'sources' ? ' aria-current="page"' : ''}>Sources</a>`;

const calcBlock = (platform, up) => `<div id="calc" data-platform="${platform}" data-verified="${VERIFIED}" data-sources="${up}sources/"><noscript><p class="note">This calculator needs JavaScript. The fee tables below list every rate we use, and the maths is open source on GitHub.</p></noscript></div><script type="module" src="${up}app.js"></script>`;

const sheetCta = () => SHEET_ON ? `<aside class="sheet-cta" aria-label="Spreadsheet version"><p class="kicker">Selling more than a few things?</p>
<h2>Get the spreadsheet</h2>
<p>The same fee maths for all your products at once, plus inventory and cost per item, a monthly P&amp;L and an income-tax set-aside. Works in Excel and Google Sheets. One-off ${esc(pay.price)}, rates dated and sourced like this site.</p>
<p><a class="btn-sheet" href="${esc(pay.checkoutUrl)}" rel="noopener">Get the spreadsheet (${esc(pay.price)})</a></p>
<p class="hint">Sold through Gumroad. The calculators on this site stay free.</p></aside>` : '';

const webApp = (name, url, desc) => ({
  '@type': 'WebApplication', name, url, description: desc, applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, inLanguage: 'en', isAccessibleForFree: true,
});
const crumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: u })) });
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = (faq) => faq.map(([q, a], i) => `<details class="faq"${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');

const pages = [];
const write = (rel, html) => {
  const f = path.join(dist, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
};

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

// Home
{
  const faq = [
    ['How do I calculate my profit after marketplace fees?', 'Take the price the buyer pays you (item plus shipping you charge), subtract the platform fees, your item cost, your shipping cost and any other costs. This site does it for Etsy, eBay, Amazon and Gumroad with sourced, dated rates.'],
    ['Are the fee rates current?', `Each rate was read from the platform's official fee page on ${VERIFIED}, and the source link is shown next to the result and on the sources page. Rates we could not verify are listed as unverified and are not used.`],
    ['Is my data sent anywhere?', 'No. The calculation runs in your browser. The only network request is an anonymous page-view counter with no cookies.'],
  ];
  const body = `<section class="intro"><h1>What do you actually keep after marketplace fees?</h1>
<p class="lede">Price, cost, shipping in. Profit, margin and the price to charge out. Sourced fee rates for Etsy, eBay, Amazon and Gumroad. No sign-up.</p></section>
${calcBlock('etsy', '')}
<h2>Fee guides by platform</h2>
<div class="cards c4">${ORDER.map((id) => `<a class="card" style="--stamp:${{ etsy: '#c2410c', ebay: '#0b5fd1', amazon: '#232f3e', gumroad: '#c4177a' }[id]}" href="${GUIDES[id].path}"><strong>${GUIDES[id].h1.replace(' calculator', '')}</strong><span>${esc(GUIDES[id].lede)}</span></a>`).join('')}</div>
<section class="prose"><h2>Rates you can trust</h2>
<p>Every rate comes from the platform's own fee page, read on <strong>${VERIFIED}</strong>, with the link shown on each result. If we cannot verify a platform's rate, we do not show it: Shopify, Stripe and PayPal are listed as <em>unverified, not shown</em> on the <a href="sources/">sources page</a>.</p>
<h2>Questions</h2>${faqHtml(faq)}
${SHEET_ON ? sheetCta() : '<p class="note">Want this as a spreadsheet with inventory and tax tracking? <a href="https://github.com/GerardD95/seller-fee-calculators/issues/new?title=Spreadsheet%20version">Tell us what you need</a>. It helps us decide what to build.</p>'}</section>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', name: 'Seller Fee Calculators', url: SITE },
    webApp('Seller Fee Calculators', SITE, 'Marketplace seller fee and profit calculators for Etsy, eBay, Amazon and Gumroad.'),
    faqLd(faq),
  ] };
  write('index.html', layout({ slug: '', depth: 0, title: 'Seller Fee Calculators: Etsy, eBay, Amazon, Gumroad profit after fees', desc: 'Free marketplace seller fee calculators. Enter price, cost and shipping to see fees, profit, margin and the price to charge. Sourced, dated rates for Etsy, eBay, Amazon, Gumroad.', body, ld, nav: navFor('', null) }));
  pages.push('');
}

// Guides
for (const id of ORDER) {
  const g = GUIDES[id];
  const p = PLATFORMS[id];
  const r = calculate(g.example);
  const ex = `<table class="fees-table"><tbody>${r.lines.map((l) => `<tr><th scope="row">${esc(l.label)}</th><td>${money(l.amount)}</td></tr>`).join('')}<tr><th scope="row">Total platform fees</th><td><strong>${money(r.fees)}</strong></td></tr></tbody></table>`;
  const sources = p.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.label)}</a>, read ${VERIFIED}</li>`).join('');
  const body = `<nav aria-label="Breadcrumb" class="hint"><a href="../">Home</a> / ${esc(g.h1)}</nav>
<section class="intro"><h1>${esc(g.h1)}</h1><p class="lede">${esc(g.lede)}</p></section>
${calcBlock(id, '../')}
<section class="prose"><h2>${p.name} fees at a glance</h2>
<table class="fees-table"><thead><tr><th scope="col">Fee</th><th scope="col">Rate</th></tr></thead><tbody>${g.table.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table>
<p class="hint">Rates read from ${p.sources.map((s) => `<a href="${esc(s.url)}" rel="noopener">${esc(s.label)}</a>`).join(', ')} on ${VERIFIED}.</p>
<h2>Worked example</h2>
<p>${esc(g.exampleText)}:</p>${ex}
<p>After costs of ${money(r.cost + r.shipCost)}, <strong>you keep ${money(r.profit)}</strong>, a ${(r.margin * 100).toFixed(1)}% margin on ${money(r.revenue)}.</p>
<h2>What to watch for</h2><ul>${g.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<h2>What this calculator leaves out</h2><ul>${p.notes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
${sheetCta()}
<h2>Questions</h2>${faqHtml(g.faq)}
<h2>Sources</h2><ul>${sources}</ul>
<p>Compare: ${ORDER.filter((x) => x !== id).map((x) => `<a href="../${GUIDES[x].path}">${PLATFORMS[x].name}</a>`).join(', ')}</p>
<p class="note">Spotted a rate that changed? <a href="https://github.com/GerardD95/seller-fee-calculators/issues/new?title=Rate%20changed:%20${p.name}">Tell us</a> and we will re-check it against the official page.</p></section>`;
  const url = SITE + g.path;
  const ld = { '@context': 'https://schema.org', '@graph': [webApp(g.h1, url, g.desc), faqLd(g.faq), crumbs([['Home', SITE], [g.h1, url]])] };
  write(g.path + 'index.html', layout({ slug: g.path, depth: 1, title: g.title, desc: g.desc, body, ld, nav: navFor('../', id) }));
  pages.push(g.path);
}

// Sources
{
  const sec = ORDER.map((id) => `<h2>${PLATFORMS[id].name}</h2><ul>${PLATFORMS[id].sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.label)}</a>, read ${VERIFIED}</li>`).join('')}</ul>`).join('');
  const body = `<section class="intro"><h1>Sources and verification</h1><p class="lede">Every rate in the calculators comes from one of these official pages, read on ${VERIFIED}. If a platform changes a fee, tell us and we re-check.</p></section>
<section class="prose">${sec}
<h2>Unverified, not shown</h2><p>We do not publish a rate we cannot verify against the official page. These are <strong>not</strong> in the calculators:</p>
<ul>${UNVERIFIED.map((u) => `<li><strong>${esc(u.name)}</strong>: ${esc(u.why)}</li>`).join('')}</ul>
<h2>How we calculate</h2><p>Profit = what the buyer pays you (item + shipping you charge) − platform fees − item cost − shipping you pay − other costs − ad spend. Margin = profit ÷ what the buyer pays you, before sales tax. "What should I charge?" finds the lowest price, to the cent, that reaches your target after every fee, including fee brackets that jump at certain prices. The maths is covered by unit tests in the <a href="https://github.com/GerardD95/seller-fee-calculators">open-source repository</a>.</p></section>`;
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: 'Sources and verification', url: SITE + 'sources/' }, crumbs([['Home', SITE], ['Sources', SITE + 'sources/']])] };
  write('sources/index.html', layout({ slug: 'sources/', depth: 1, title: 'Sources and fee verification dates | Seller Fee Calculators', desc: 'Official fee pages used by the calculators, the date each was verified, and the platforms we do not show because we could not verify them.', body, ld, nav: navFor('../', 'sources') }));
  pages.push('sources/');
}

// About
{
  const body = `<section class="intro"><h1>About</h1></section><section class="prose">
<p>Seller Fee Calculators is a free, open-source set of calculators for people who sell on Etsy, eBay, Amazon and Gumroad. The goal is one clear answer: <strong>what do I keep?</strong></p>
<h2>Privacy</h2><p>The calculation runs entirely in your browser. What you type is never sent anywhere or stored. A cookie-free counter records page views and a coarse referrer (search, social, direct) so we can see whether the site is useful. No accounts, no ads, no tracking cookies.</p>
<h2>Accuracy</h2><p>Fees are read from official pages and dated on every result. They still change; always confirm on the platform. This is an estimate, not tax, legal or financial advice.</p>
<h2>Contact</h2><p>Found a wrong rate or want a platform added? <a href="https://github.com/GerardD95/seller-fee-calculators/issues">Open an issue</a>.</p></section>`;
  const ld = { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'About Seller Fee Calculators', url: SITE + 'about/' };
  write('about/index.html', layout({ slug: 'about/', depth: 1, title: 'About | Seller Fee Calculators', desc: 'Free, open-source, private marketplace seller fee calculators. How they work and how we treat your data.', body, ld, nav: navFor('../', null) }));
  pages.push('about/');
}

// 404
write('404.html', layout({ slug: '404.html', depth: 0, title: 'Page not found | Seller Fee Calculators', desc: 'Page not found.', body: `<section class="intro"><h1>That page is not here</h1><p class="lede"><a href="${BASE}">Go to the calculators</a></p></section>`, ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Not found' }, nav: navFor(BASE, null) }).replace(/(href|src)="(\.\/|)(style\.css|favicon\.svg|count\.js)"/g, `$1="${BASE}$3"`));

for (const f of ['style.css', 'app.js', 'fees.js', 'calc.js', 'count.js']) fs.copyFileSync(path.join('src', f), path.join(dist, f));
fs.writeFileSync(path.join(dist, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="3" y="5" width="26" height="22" rx="4" fill="#fff" stroke="#1d2433" stroke-width="2.5"/><path d="M9 12h14M9 17h9" stroke="#1d2433" stroke-width="2.5" stroke-linecap="round"/><circle cx="23" cy="21" r="4" fill="#c2410c"/></svg>');
fs.writeFileSync(path.join(dist, `${key}.txt`), key);
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${SITE}${p}</loc><lastmod>${VERIFIED}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`built ${pages.length} pages -> dist`);
