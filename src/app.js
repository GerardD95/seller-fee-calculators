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
    goal: '30',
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
    const compact = matchMedia('(max-width:819px)').matches;
    document.documentElement.dataset.p = s.platform;
    const tags = ORDER.map((id) => `<button type="button" class="tag" data-platform="${id}" aria-pressed="${id === s.platform}">${PLATFORMS[id].name}</button>`).join('');
    const modes = [['keep', 'What I keep'], ['charge', 'What to charge']].map(([m, l]) => `<button type="button" class="seg" data-mode="${m}" aria-pressed="${s.mode === m}">${l}</button>`).join('');
    const optHtml = (f) => {
      const hidden = f.showIf && !Object.entries(f.showIf).every(([k, v]) => (s.opts[s.platform + k] ?? p.fields.find((x) => x.id === k).default) === v);
      const wrap = hidden ? ' hidden' : '';
      const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '';
      if (f.type === 'select') return `<div class="f"${wrap} data-show="${esc(JSON.stringify(f.showIf || {}))}"><label for="o-${f.id}">${esc(f.label)}</label><select id="o-${f.id}" data-opt="${f.id}">${f.options.map((o) => `<option value="${esc(o.value)}"${o.value === optFor(f) ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>${hint}</div>`;
      return `<div class="f"${wrap} data-show="${esc(JSON.stringify(f.showIf || {}))}"><label for="o-${f.id}">${esc(f.label)}</label><input id="o-${f.id}" data-opt="${f.id}" inputmode="decimal" value="${esc(optFor(f))}">${hint}</div>`;
    };
    const primaryOpts = p.fields.filter((f) => f.primary).map(optHtml).join('');
    const shipRow = p.hasShipping ? `<div class="row2">${field('shipCharged', `Shipping you charge the buyer ${cur}`, s.shipCharged)}${field('shipCost', `Shipping you pay ${cur}`, s.shipCost)}</div>` : '';
    const platOpts = p.fields.filter((f) => !f.primary).map(optHtml).join('');
    const taxField = p.id === 'etsy' || p.id === 'ebay' ? field('taxPct', 'Sales tax the buyer pays (%)', s.taxPct, 'placeholder="0"') + '<small class="hint">Both platforms charge fees on the tax too. Leave 0 if you are unsure.</small>' : '';
    el.innerHTML = `
      <div class="tags" role="group" aria-label="Platform">${tags}</div>
      <div class="segs" role="group" aria-label="Calculator mode">${modes}</div>
      <div class="grid">
        <form class="card form" novalidate onsubmit="return false">
          <div class="row2">
            ${s.mode === 'keep' ? field('price', `Selling price ${cur}`, s.price) : `<div class="f"><label for="target">${s.targetType === 'margin' ? 'I want to keep this margin (%)' : 'I want to keep this much per item'}</label><input id="target" data-k="target" inputmode="decimal" value="${esc(s.target)}"></div>`}
            ${s.mode === 'keep' ? field('cost', `What the item cost you ${cur}`, s.cost) : field('cost', `What the item cost you ${cur}`, s.cost)}
          </div>
          ${s.mode === 'charge' ? sel('targetType', 'I want to set my…', [{ value: 'margin', label: 'profit margin (%)' }, { value: 'profit', label: 'profit per item' }], s.targetType, 'data-k="targetType"') : ''}
          ${s.mode === 'charge' ? '<p class="hint">The price you get already includes every fee below, so the profit you ask for is what stays with you.</p>' : ''}
          ${p.hasShipping && !compact ? shipRow : ''}
          ${p.hasShipping && compact ? '<p class="hint assume" id="assume"></p>' : ''}
          ${primaryOpts}
          <details class="more"${s.open ? ' open' : ''}>
            <summary>${compact && p.hasShipping ? 'More details (shipping, fees, ads, tax)' : 'More details (fees, ads, tax)'}</summary>
            ${compact ? shipRow : ''}
            ${field('quantity', 'How many do you sell?', s.quantity)}
            ${sel('variant', p.variantLabel, p.variants, s.opts[s.platform + 'variant'] ?? p.defaultVariant, 'data-opt="variant"')}
            ${platOpts}
            ${field('otherCost', `Other costs per item (packaging, labels) ${cur}`, s.otherCost, 'placeholder="0"')}
            ${field('goal', 'Margin goal for the “price for” figure (%)', s.goal, 'placeholder="30"')}
            ${field('adPct', 'Ad spend (% of price)', s.adPct, 'placeholder="0"')}
            ${taxField}
            ${field('incomeTaxPct', 'Income tax to set aside (% of profit)', s.incomeTaxPct, 'placeholder="0"')}
            <small class="hint">Shows what is left after you put that share of profit aside. We do not know your tax situation; ask an accountant.</small>
          </details>
        </form>
        <div id="bar" class="bar" aria-hidden="true"></div>
        <section class="result" aria-labelledby="rt"><h2 id="rt" class="sr">Result</h2><div id="out"></div></section>
        <section class="compare card" aria-labelledby="cmp"><h2 id="cmp">Same item on every platform</h2><div id="cmpout"></div></section>
      </div>`;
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
    const goal = Math.min(90, Math.max(1, parseFloat(String(s.goal).replace(',', '.')) || 30));
    const p30 = solvePrice(input, { margin: goal });
    const row = (l, v, cls = '') => `<li class="${cls}"><span>${esc(l)}</span><i></i><b>${v}</b></li>`;
    const heroLine = s.mode === 'charge'
      ? `<p class="kicker">Charge</p><p class="hero" role="status">${price === null ? 'n/a' : money(c, price)}</p><p class="sub">${price === null ? esc(note) : `→ you keep ${money(c, r.profit)} per item (${pct(r.margin)} margin)`}</p>`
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
        <div><dt>Price for ${goal}% margin</dt><dd>${p30 === null ? 'n/a' : money(c, p30)}</dd></div>
        ${r.roi !== null ? `<div><dt>Return on cost</dt><dd>${pct(r.roi)}</dd></div>` : ''}
      </dl>
      <p class="src">Rates checked ${esc(el.dataset.verified)} · <a href="${esc(p.sources[0].url)}" rel="noopener">${esc(p.sources[0].label)}</a> · <a href="${esc(el.dataset.sources)}">all sources</a> · <a href="https://github.com/GerardD95/seller-fee-calculators/issues/new?title=Wrong%20rate%3A%20${esc(p.name)}" rel="noopener">Report a wrong rate</a></p>
      <p class="src">Excludes VAT and income tax unless you add them under More details.</p>
      ${s.platform === 'etsy' ? '<p class="tip">Sales from Etsy Offsite Ads add 12–15%. Switch it on under More details.</p>' : ''}
      <div class="tools"><button type="button" class="linkbtn" id="copy">Copy result</button><span id="copied" class="hint" role="status"></span></div>
    </div>`;

    const bar = document.getElementById('bar');
    bar.innerHTML = s.mode === 'charge' ? `<span>Charge</span><b>${price === null ? 'n/a' : money(c, price)}</b><span>${pct(r.margin)} margin</span>` : `<span>${lose ? 'You lose' : 'You keep'}</span><b class="${lose ? 'neg' : 'pos'}">${money(c, Math.abs(r.profit))}</b><span>${pct(r.margin)} margin</span>`;
    const cmpPrice = s.mode === 'charge' && price !== null ? String(price) : s.price;
    const rows = ORDER.map((id) => {
      const x = calculate(inputFor(id, cmpPrice));
      return { id, x };
    }).sort((a, b) => b.x.profit - a.x.profit);
    const phys = rows.filter((q) => PLATFORMS[q.id].hasShipping);
    const dig = rows.find((q) => !PLATFORMS[q.id].hasShipping);
    const bestId = phys[0]?.id;
    watch();
    const as = document.getElementById('assume');
    if (as) {
      const sc = parseFloat(s.shipCharged) || 0; const sp = parseFloat(s.shipCost) || 0;
      as.innerHTML = sc || sp ? `Assumes ${money(c, sc)} shipping charged and ${money(c, sp)} shipping paid · <button type="button" class="lnk" id="editship">edit</button>` : 'Assumes no shipping.';
    }
    document.getElementById('cmpout').innerHTML = `<table><thead><tr><th scope="col">Platform</th><th scope="col">Fees</th><th scope="col">You keep</th><th scope="col">Margin</th></tr></thead><tbody>${phys.map(({ id, x }) => `<tr${id === s.platform ? ' class="cur-row"' : ''}><th scope="row">${PLATFORMS[id].name}${id === bestId ? ' <span class="best">best</span>' : ''}</th><td>${money(x.currency, x.fees)}</td><td class="${x.profit < 0 ? 'neg' : 'pos'}">${money(x.currency, x.profit)}</td><td>${pct(x.margin)}</td></tr>`).join('')}</tbody></table><p class="hint">Uses each platform's default category and your price, cost and shipping. Currencies differ if you picked a non-US Etsy country. Ranked by what you keep.</p>${dig ? `<p class="digital"><strong>Digital product?</strong> On Gumroad the same price keeps you ${money(dig.x.currency, dig.x.profit)} (${pct(dig.x.margin)}). Not ranked: digital goods have no shipping.</p>` : ''}`;
  }

  let io = null;
  let inView = false;
  function watch() {
    const b = document.getElementById('bar');
    if (b) b.hidden = inView || !('IntersectionObserver' in window);
    if (!('IntersectionObserver' in window)) return;
    io ??= new IntersectionObserver((en) => { inView = en[0].isIntersecting; const x = document.getElementById('bar'); if (x) x.hidden = inView; });
    io.disconnect();
    const o = document.querySelector('.slip');
    if (o) io.observe(o);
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
  el.addEventListener('click', (e) => {
    if (e.target.id === 'editship') { const d = el.querySelector('.more'); d.open = true; s.open = true; d.querySelector('input')?.focus(); return; }
    if (e.target.id !== 'copy') return;
    const txt = `${PLATFORMS[s.platform].name}: ${document.querySelector('.hero').textContent.trim()} ${document.querySelector('.sub').textContent.trim()} (${location.href.split('#')[0]})`;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { document.getElementById('copied').textContent = 'Copied'; }, () => { document.getElementById('copied').textContent = 'Copy not available'; });
  });
  buildForm();
  update();
}

const root = document.getElementById('calc');
if (root) init(root);
