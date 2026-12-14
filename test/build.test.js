import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

test('spreadsheet link shows only when payments are configured', () => {
  execFileSync('node', ['scripts/build.mjs']);
  const p = JSON.parse(fs.readFileSync('config/payment.json', 'utf8'));
  const home = fs.readFileSync('dist/index.html', 'utf8');
  const etsy = fs.readFileSync('dist/etsy-fee-calculator/index.html', 'utf8');
  assert.ok(home.includes('id="calc"'), 'free calculator still on the home page');
  if (p.enabled && /^https:\/\//.test(p.checkoutUrl)) {
    for (const h of [home, etsy]) assert.ok(h.includes(`href="${p.checkoutUrl}"`));
  } else {
    for (const h of [home, etsy]) assert.ok(!h.includes('sheet-cta'));
  }
});
