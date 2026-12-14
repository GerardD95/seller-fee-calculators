# Audience: who this is for

## Who they are
Side-hustle and small-shop marketplace sellers: Etsy makers, eBay and Amazon resellers (thrift flips, retail arbitrage, print-on-demand), and creators selling digital goods on Gumroad. Often a first business, run at the kitchen table, in the evening, **on a phone**. Not accountants. Many are not sure whether they actually make money after the fees.

## Their moment of need
They are about to list something, or just got a sale, and think "is this actually worth it?" or "what do I have to charge so I don't lose money?" They have a price, a purchase cost and a postage cost in their head. They want one number: **what I keep**.

## What they want in 10 seconds
1. "What do I keep?" in big type, before any scrolling.
2. "What should I charge?" for a profit or margin they pick.
3. Every fee shown line by line, so they can see where the money went and trust it.
4. Proof the rates are current: the source and the date next to every rate.

## What they fear
Surprise fees (payment processing, per-order fees, ads), shipping eating the profit, outdated rates from an old blog post, a "free" calculator that wants an email or sells their data.

## Principles
- **Outcome first.** The result is the hero; settings sit underneath and are optional.
- **Honest rates.** Only rates verified on the platform's official page, with source and date. Anything we cannot verify is listed as "unverified, not shown", never guessed.
- **Private by default.** All maths runs in the browser. No sign-up, no cookies, nothing sent anywhere except an anonymous page-view counter.
- **Mobile first.** Thumb-sized controls, numeric keypad, no horizontal scroll at 360px.
- **Plain words.** "You keep", "what to charge", not "net contribution margin".

## Design direction
A **distinct, warm "packing slip" identity**, deliberately unlike the cool, dark, developer-style GitHub look of the other portfolio sites (https://gerardd95.github.io/):

- **Palette:** kraft-paper cream background (#f4ead8), ink-navy text (#1d2433), a tomato "stamp" red (#c8321f) for the main action and warnings, leaf green (#1f7a4d) for profit, soft kraft brown rules. Light only, high contrast (AA or better).
- **Typography:** rounded, friendly system stack (ui-rounded, "SF Pro Rounded", Nunito, "Avenir Next", system-ui) with a heavy display weight for the result; tabular numbers for money. No web fonts, no external requests.
- **Shape language:** the result is a **receipt / packing slip**: dashed tear-line borders, itemised dotted leaders between label and amount, a rubber-stamp "YOU KEEP" figure. Platforms are **shipping-label-style tags**, not tabs.
- **Tone:** encouraging, practical, slightly playful, never corporate. Warns kindly ("this sale loses money") with the stamp colour instead of alarmist red banners.
- **Layout:** single column on phones; on desktop the form and the receipt sit side by side with the receipt sticky.
- **Accessibility:** real labels, `aria-live` result, visible focus rings, 44px touch targets, `prefers-reduced-motion` respected, colour never the only signal.

## Distribution (where they already are)
Search ("etsy fee calculator", "ebay fees calculator", "amazon fba profit calculator"), r/EtsySellers, r/Flipping, r/FulfillmentByAmazon, seller Facebook groups, YouTube seller tutorials. See `distribution/`.
