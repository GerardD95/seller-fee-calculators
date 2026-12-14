import { PLATFORMS, ORDER } from './fees.js';
import { calculate, solvePrice, breakEvenPrice } from './calc.js';

const DEFAULTS = {
  etsy: { price: '25', cost: '8', shipCharged: '5', shipCost: '5' },
  ebay: { price: '40', cost: '12', shipCharged: '0', shipCost: '7' },
  amazon: { price: '30', cost: '9', shipCharged: '0', shipCost: '4' },
  gumroad: { price: '19', cost: '0', shipCharged: '0', shipCost: '0' },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (cur, n) => `${n < 0 ? '−' : ''}${cur}${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (x) => `${(x * 100).toFixed(1)}%`;

function init(el) {
  const s = {
    platform: el.dataset.platform in PLATFORMS ? el.dataset.platform : 'etsy',
    mode: 'keep',
    target: '30',
    targetType: 'margin',
    quantity: '1',
    otherCost: '',
    adPct: '',
    taxPct: '',
    incomeTaxPct: '',
    opts: {},
    ...DEFAULTS[el.dataset.platform in PLATFORMS ? el.dataset.platform : 'etsy'],
  };

  function buildForm() {
    const p = PLATFORMS[s.platform];
    const optFor = (f) => s.opts[s.platform + f.id] ?? f.default;
    const field = (id, label, value, extra = '') => `<div class="f"><label for="${id}">${label}</label><input id="${id}" data-k="${id}" inputmode="decimal" autocomplete="off" value="${esc(value)}" ${extra}></div>`;
    const sel = (id, label, options, value, data) => `<div class="f"><label for="${id}">${label}</label><select id="${id}" ${data}>${options.map((o) => `<option value="${esc(o.value)}"${o.value === value ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select></div>`;
    const cur = '<span class="cur"></span>';
    const tags = ORDER.map((id) => `<button type="button" class="tag" data-platform="${id}" aria-pressed="${id === s.platform}">${PLATFORMS[id].name}</button>`).join('');
    const modes = [['keep', 'What do I keep?'], ['charge', 'What should I charge?']].map(([m, l]) => `<button type="button" class="seg" data-mode="${m}" aria-pressed="${s.mode === m}">${l}</button>`).join('');
    const optHtml = (f) => {
      const hidden = f.showIf && !Object.entries(f.showIf).every(([k, v]) => (s.opts[s.platform + k] ?? p.fields.find((x) => x.id === k).default) === v);
      const wrap = hidden ? ' hidden' : '';
      const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '';
      if (f.type === 'select') return `<div class="f"${wrap} data-show="${esc(JSON.stringify(f.showIf || {}))}"><label for="o-${f.id}">${esc(f.label)}</label><select id="o-${f.id}" data-opt="${f.id}">${f.options.map((o) => `<option value="${esc(o.value)}"${o.value === optFor(f) ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>${hint}</div>`;
      return `<div class="f"${wrap} data-show="${esc(JSON.stringify(f.showIf || {}))}"><label for="o-${f.id}">${esc(f.label)}</label><input id="o-${f.id}" data-opt="${f.id}" inputmode="decimal" value="${esc(optFor(f))}">${hint}</div>`;
    };
    const primaryOpts = p.fields.filter((f) => f.primary).map(optHtml).join('');
    const platOpts = p.fields.filter((f) => !f.primary).map(optHtml).join('');
    const taxField = p.id === 'etsy' || p.id === 'ebay' ? field('taxPct', 'Sales tax the buyer pays (%)', s.taxPct, 'placeholder="0"') + '<small class="hint">Both platforms charge fees on the tax too. Leave 0 if you are unsure.</small>' : '';
    el.innerHTML = `
      <div class="tags" role="group" aria-label="Platform">${tags}</div>
      <div class="segs" role="group" aria-label="Calculator mode">${modes}</div>
      <div class="grid">
        <form class="card form" novalidate onsubmit="return false">
          <div class="row2">
            ${s.mode === 'keep' ? field('price', `Selling price ${cur}`, s.price) : `<div class="f"><label for="target">${s.targetType === 'margin' ? 'Profit margin you want (%)' : 'Profit you want per item'}</label><input id="target" data-k="target" inputmode="decimal" value="${esc(s.target)}"></div>`}
            ${s.mode === 'keep' ? field('cost', `What the item cost you ${cur}`, s.cost) : field('cost', `What the item cost you ${cur}`, s.cost)}
          </div>
          ${s.mode === 'charge' ? sel('targetType', 'I want to set my…', [{ value: 'margin', label: 'profit margin (%)' }, { value: 'profit', label: 'profit per item' }], s.targetType, 'data-k="targetType"') : ''}
          ${p.hasShipping ? `<div class="row2">${field('shipCharged', `Shipping you charge the buyer ${cur}`, s.shipCharged)}${field('shipCost', `Shipping you pay ${cur}`, s.shipCost)}</div>` : ''}
          ${primaryOpts}
          <details class="more"${s.open ? ' open' : ''}>
            <summary>More details (fees, ads, tax)</summary>
            ${field('quantity', 'How many do you sell?', s.quantity)}
            ${sel('variant', p.variantLabel, p.variants, s.opts[s.platform + 'variant'] ?? p.defaultVariant, 'data-opt="variant"')}
            ${platOpts}
            ${field('otherCost', `Other costs per item (packaging, labels) ${cur}`, s.otherCost, 'placeholder="0"')}
            ${field('adPct', 'Ad spend (% of price)', s.adPct, 'placeholder="0"')}
            ${taxField}
            ${field('incomeTaxPct', 'Income tax to set aside (% of profit)', s.incomeTaxPct, 'placeholder="0"')}
            <small class="hint">Shows what is left after you put that share of profit aside. We do not know your tax situation; ask an accountant.</small>
          </details>
        </form>
        <div id="bar" class="bar" aria-hidden="true"></div>
        <section class="result" aria-labelledby="rt"><h2 id="rt" class="sr">Result</h2><div id="out"></div></section>
      </div>
      <section class="compare card" aria-labelledby="cmp"><h2 id="cmp">Same item on every platform</h2><div id="cmpout"></div></section>`;
  }

  const inputFor = (platform = s.platform, price = s.price) => {
    const opts = {};
    for (const f of PLATFORMS[platform].fields) opts[f.id] = s.opts[platform + f.id] ?? f.default;
    opts.variant = s.opts[platform + 'variant'] ?? PLATFORMS[platform].defaultVariant;
    return { platform, price, cost: s.cost, shipCharged: s.shipCharged, shipCost: s.shipCost, quantity: s.quantity, otherCost: s.otherCost, adPct: s.adPct, taxPct: s.taxPct, incomeTaxPct: s.incomeTaxPct, opts };
  };

  function update() {
    const p = PLATFORMS[s.platform];
    const input = inputFor();
    let price = s.price;
    let note = '';
    let heroLabel = 'You keep';
    if (s.mode === 'charge') {
      const t = parseFloat(String(s.target).replace(',', '.'));
      const target = s.targetType === 'margin' ? { margin: Number.isFinite(t) ? t : 0 } : { profit: Number.isFinite(t) ? t : 0 };
      price = solvePrice(input, target);
      if (price === null) note = 'No price reaches that target. The fees and costs are too high.';
    }
    const r = calculate({ ...input, price: price ?? 0 });
    const c = r.currency;
    document.querySelectorAll('.cur').forEach((n) => { n.textContent = `(${c})`; });
    const lose = r.profit < 0;
    const out = document.getElementById('out');
    const be = breakEvenPrice(input);
    const p30 = solvePrice(input, { margin: 30 });
    const row = (l, v, cls = '') => `<li class="${cls}"><span>${esc(l)}</span><i></i><b>${v}</b></li>`;
    const heroLine = s.mode === 'charge'
      ? `<p class="kicker">To hit your target, charge</p><p class="hero" role="status">${price === null ? 'n/a' : money(c, price)}</p><p class="sub">${price === null ? esc(note) : `You keep ${money(c, r.profit)} per item (${pct(r.margin)} margin)`}</p>`
      : `<p class="kicker">${lose ? 'You lose' : heroLabel}</p><p class="hero ${lose ? 'neg' : 'pos'}" role="status">${money(c, Math.abs(r.profit))}</p><p class="sub">${lose ? 'on every sale, ' : ''}${pct(r.margin)} margin${r.qty > 1 ? ` · ${money(c, r.totals.profit)} on ${r.qty} sold` : ''}</p>`;
    out.innerHTML = `<div class="slip ${lose ? 'lose' : ''}">
      ${heroLine}
      <ul class="lines" aria-label="Where the money goes">
        ${row('Buyer pays you', money(c, r.revenue))}
        ${r.lines.map((l) => row(l.label, '−' + money(c, l.amount))).join('')}
        ${r.cost ? row('Item cost', '−' + money(c, r.cost)) : ''}
        ${r.shipCost ? row('Shipping you pay', '−' + money(c, r.shipCost)) : ''}
        ${r.other ? row('Other costs', '−' + money(c, r.other)) : ''}
        ${r.ads ? row('Ad spend', '−' + money(c, r.ads)) : ''}
        ${row('You keep', money(c, r.profit), 'total')}
        ${r.incomeTax ? row('Set aside for income tax', '−' + money(c, r.incomeTax)) : ''}
        ${r.incomeTax ? row('Left after tax', money(c, r.afterTax), 'total') : ''}
      </ul>
      <dl class="facts">
        <div><dt>Total fees</dt><dd>${money(c, r.fees)} <small>(${r.revenue ? pct(r.fees / r.revenue) : '0.0%'} of sale)</small></dd></div>
        <div><dt>Break-even price</dt><dd>${be === null ? 'n/a' : money(c, be)}</dd></div>
        <div><dt>Price for 30% margin</dt><dd>${p30 === null ? 'n/a' : money(c, p30)}</dd></div>
        ${r.roi !== null ? `<div><dt>Return on cost</dt><dd>${pct(r.roi)}</dd></div>` : ''}
      </dl>
      <p class="src">Rates checked ${esc(el.dataset.verified)} · <a href="${esc(p.sources[0].url)}" rel="noopener">${esc(p.sources[0].label)}</a> · <a href="${esc(el.dataset.sources)}">all sources</a></p>
    </div>`;

    const bar = document.getElementById('bar');
    bar.innerHTML = s.mode === 'charge' ? `<span>Charge</span><b>${price === null ? 'n/a' : money(c, price)}</b><span>${pct(r.margin)} margin</span>` : `<span>${lose ? 'You lose' : 'You keep'}</span><b class="${lose ? 'neg' : 'pos'}">${money(c, Math.abs(r.profit))}</b><span>${pct(r.margin)} margin</span>`;
    const cmpPrice = s.mode === 'charge' && price !== null ? String(price) : s.price;
    const rows = ORDER.map((id) => {
      const x = calculate(inputFor(id, cmpPrice));
      return { id, x };
    }).sort((a, b) => b.x.profit - a.x.profit);
    const bestId = rows.find((q) => PLATFORMS[q.id].hasShipping)?.id;
    document.getElementById('cmpout').innerHTML = `<table><thead><tr><th scope="col">Platform</th><th scope="col">Fees</th><th scope="col">You keep</th><th scope="col">Margin</th></tr></thead><tbody>${rows.map(({ id, x }) => `<tr${id === s.platform ? ' class="cur-row"' : ''}><th scope="row">${PLATFORMS[id].name}${id === bestId ? ' <span class="best">best</span>' : id === 'gumroad' ? ' <small class="dig">digital: no shipping</small>' : ''}</th><td>${money(x.currency, x.fees)}</td><td class="${x.profit < 0 ? 'neg' : 'pos'}">${money(x.currency, x.profit)}</td><td>${pct(x.margin)}</td></tr>`).join('')}</tbody></table><p class="hint">Uses each platform's default category and your price, cost and shipping. Currencies differ if you picked a non-US Etsy country. Gumroad is for digital products, so shipping is ignored and it is not ranked.</p>`;
  }

  function toggleShowIf() {
    const p = PLATFORMS[s.platform];
    el.querySelectorAll('[data-show]').forEach((n) => {
      const cond = JSON.parse(n.dataset.show);
      const ok = Object.entries(cond).every(([k, v]) => (s.opts[s.platform + k] ?? p.fields.find((x) => x.id === k).default) === v);
      n.hidden = !ok;
    });
  }

  el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.platform) { s.platform = t.dataset.platform; s.open = el.querySelector('.more')?.open; buildForm(); update(); }
    if (t.dataset.mode) { s.mode = t.dataset.mode; s.open = el.querySelector('.more')?.open; buildForm(); update(); }
  });
  el.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.k) {
      s[t.dataset.k] = t.value;
      if (t.dataset.k === 'targetType') { s.target = t.value === 'margin' ? '30' : '10'; s.open = el.querySelector('.more')?.open; buildForm(); }
    } else if (t.dataset.opt) {
      s.opts[s.platform + t.dataset.opt] = t.value;
      toggleShowIf();
    } else return;
    update();
  });
  buildForm();
  update();
}

const root = document.getElementById('calc');
if (root) init(root);
