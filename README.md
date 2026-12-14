# Seller Fee Calculators

Free, private, fast profit and fee calculators for marketplace sellers: **Etsy, eBay (US), Amazon (US, FBA/FBM) and Gumroad**. Enter price, cost and shipping; get fees, profit, margin, break-even price, and a reverse "what should I charge?" mode.

Live: https://gerardd95.github.io/seller-fee-calculators/

## Principles
- Only fee rates verified on the platform's official page are used. Each page cites its source and the date read (currently 2026-12-14). Shopify, Stripe, PayPal and others are listed as *unverified, not shown*.
- Everything runs in the browser. No accounts, no cookies, no stored input.
- See `AUDIENCE.md` for the audience and design direction, `MONETIZATION.md` for the plan.

## Develop
```
npm test         # unit tests for the fee maths (node:test, no dependencies)
npm run build    # writes static site to dist/
```
`src/fees.js` holds every rate (with sources). When a platform changes a fee: edit `src/fees.js`, update the tables in `scripts/build.mjs`, add a test, bump `VERIFIED`.

Deploy: GitHub Pages via `.github/workflows/pages.yml`. The site is static and Cloudflare Pages-portable (set the build command to `npm run build`, output `dist`; change `BASE` in `scripts/build.mjs` to `/` for a root domain).

Not affiliated with Etsy, eBay, Amazon or Gumroad. Estimates only, not tax advice.
