import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const ROOT = join(import.meta.dirname, '..')

test('@archwayai/ui helpers provide pure clampQuantity, isSafeNavigationHref, and formatRatingAriaLabel', async () => {
  const helpers = (await import('../dist/helpers.js')) as Record<string, unknown>

  const clampQuantity = helpers.clampQuantity as (
    value: number,
    min?: number,
    max?: number
  ) => number
  assert.equal(typeof clampQuantity, 'function')
  assert.equal(clampQuantity(3), 3)
  assert.equal(clampQuantity(0), 1)
  assert.equal(clampQuantity(-5, 1, 10), 1)
  assert.equal(clampQuantity(42, 1, 10), 10)
  assert.equal(clampQuantity(Number.NaN, 2, 10), 2)
  assert.equal(clampQuantity(3.9, 1, 10), 3)

  const isSafeNavigationHref = helpers.isSafeNavigationHref as (raw: string | undefined) => boolean
  assert.equal(typeof isSafeNavigationHref, 'function')
  assert.equal(isSafeNavigationHref('/products/stoneware-mug'), true)
  assert.equal(isSafeNavigationHref('/account?tab=orders#recent'), true)
  assert.equal(isSafeNavigationHref('https://archwayai.com/docs'), true)
  assert.equal(isSafeNavigationHref('http://localhost:3000/preview'), true)
  assert.equal(isSafeNavigationHref('javascript:alert(1)'), false)
  assert.equal(isSafeNavigationHref('data:text/html,<script>alert(1)</script>'), false)
  assert.equal(isSafeNavigationHref('//evil.example/phish'), false)
  assert.equal(isSafeNavigationHref('https:evil.example'), false)
  assert.equal(isSafeNavigationHref('http:evil.example'), false)
  assert.equal(isSafeNavigationHref('https://\u0430rchwayai.com'), false)
  assert.equal(isSafeNavigationHref('https://xn--80ak6aa92e.com'), false)
  assert.equal(isSafeNavigationHref('/path\u0085'), false)
  assert.equal(isSafeNavigationHref('/path\u00A0x'), false)
  assert.equal(isSafeNavigationHref('/path\u202Eevil'), false)
  assert.equal(isSafeNavigationHref(`/${'a'.repeat(2048)}`), false)
  assert.equal(isSafeNavigationHref('#qa'), false)
  assert.equal(isSafeNavigationHref(''), false)
  assert.equal(isSafeNavigationHref(undefined), false)

  const formatRatingAriaLabel = helpers.formatRatingAriaLabel as (
    rating: number,
    max?: number,
    count?: number
  ) => string
  assert.equal(typeof formatRatingAriaLabel, 'function')
  assert.equal(formatRatingAriaLabel(4.9, 5, 142), '4.9 out of 5 stars based on 142 reviews')
  assert.equal(formatRatingAriaLabel(5, 5, 1), '5 out of 5 stars based on 1 review')
  assert.equal(formatRatingAriaLabel(4.5, 5), '4.5 out of 5 stars')
  assert.equal(formatRatingAriaLabel(9, 5), '5 out of 5 stars')
  assert.equal(formatRatingAriaLabel(-2, 5), '0 out of 5 stars')
})

test('@archwayai/ui Checkbox supports indeterminate state and SelectField renders ergonomic select wrapper', async () => {
  const ui = (await import('../dist/ui.js')) as Record<string, unknown>

  const Checkbox = ui.Checkbox as React.ComponentType<Record<string, unknown>>
  const indetHtml = renderToStaticMarkup(
    h(Checkbox, { checked: 'indeterminate', 'aria-label': 'Select partial rows' })
  )
  assert.match(indetHtml, /data-slot="checkbox"/)
  assert.match(indetHtml, /data-state="indeterminate"/)
  assert.match(indetHtml, /aria-checked="mixed"/)
  assert.match(indetHtml, /data-indicator="indeterminate"/)

  const uncontrolledIndetHtml = renderToStaticMarkup(
    h(Checkbox, { defaultChecked: 'indeterminate', 'aria-label': 'Uncontrolled mixed' })
  )
  assert.match(uncontrolledIndetHtml, /data-state="indeterminate"/)
  assert.match(uncontrolledIndetHtml, /data-indicator="indeterminate"/)
  assert.match(uncontrolledIndetHtml, /group-data-\[state=indeterminate\]:block/)

  const SelectField = ui.SelectField as React.ComponentType<Record<string, unknown>>
  assert.equal(typeof SelectField, 'function')
  const selectHtml = renderToStaticMarkup(
    h(SelectField, {
      value: 'paired',
      placeholder: 'Choose mode',
      'aria-label': 'Order confirmation mode',
      options: [
        { value: 'paired', label: 'Paired order confirmation' },
        { value: 'browser', label: 'Browser-only' },
      ],
    })
  )
  assert.match(selectHtml, /data-slot="select-field"/)
  assert.match(selectHtml, /aria-label="Order confirmation mode"/)
  assert.match(selectHtml, /Paired order confirmation/)
})

test('Primary buttons and switches keep their label, hover and focus colors', async () => {
  const { Button, Switch } = await import('../dist/ui.js')
  const button = renderToStaticMarkup(h(Button, { variant: 'primary' }, 'Save'))
  const toggle = renderToStaticMarkup(h(Switch, { checked: true, 'aria-label': 'Enabled' }))
  assert.match(button, /bg-ds-brand text-ds-on-brand/)
  assert.match(button, /hover:bg-ds-brand-hover/)
  for (const variant of ['ink', 'danger'] as const) {
    const html = renderToStaticMarkup(h(Button, { variant }, 'Confirm'))
    assert.match(html, /text-ds-on-ink/)
  }
  assert.match(toggle, /data-\[state=checked\]:bg-ds-on-brand/)
  for (const control of [button, toggle]) {
    assert.match(
      control,
      /focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground/
    )
  }
})

test('@archwayai/ui Toast renders ink/ok/warn/err tones with accessible live region semantics', async () => {
  const ui = (await import('../dist/ui.js')) as Record<string, unknown>
  const Toast = ui.Toast as React.ComponentType<Record<string, unknown>>
  assert.equal(typeof Toast, 'function')

  const inkHtml = renderToStaticMarkup(
    h(Toast, {
      tone: 'ink',
      title: 'Refund $24.00 approved',
      description: 'Replacement order #4812-R queued for Portland fulfillment.',
      actionLabel: 'Undo',
      onAction: () => {},
      onDismiss: () => {},
    })
  )
  assert.match(inkHtml, /data-slot="toast"/)
  assert.match(inkHtml, /data-tone="ink"/)
  assert.match(inkHtml, /role="status"/)
  assert.match(inkHtml, /aria-live="polite"/)
  assert.match(inkHtml, /Refund \$24\.00 approved/)
  assert.match(inkHtml, /Undo/)
  assert.match(inkHtml, /aria-label="Dismiss notification"/)
  assert.match(inkHtml, /focus-visible:outline-ds-card/)
  assert.match(inkHtml, /size-1\.5 shrink-0 rounded-full bg-ds-card/)

  const errHtml = renderToStaticMarkup(
    h(Toast, {
      tone: 'err',
      title: 'GA4 endpoint returned HTTP 502',
      description: 'Retry 2 of 5 scheduled in 30s.',
    })
  )
  assert.match(errHtml, /data-tone="err"/)
  assert.match(errHtml, /role="alert"/)
  assert.match(errHtml, /aria-live="assertive"/)
})

test('@archwayai/ui EmptyState renders actions and blocks unsafe hrefs fail-closed', async () => {
  const ui = (await import('../dist/ui.js')) as Record<string, unknown>
  const EmptyState = ui.EmptyState as React.ComponentType<Record<string, unknown>>
  assert.equal(typeof EmptyState, 'function')

  const safeHtml = renderToStaticMarkup(
    h(EmptyState, {
      eyebrow: 'No pending approvals',
      title: 'Everything is within policy.',
      description: 'Agents resolved 28 routine tickets under your $20 spend cap today.',
      primaryLabel: 'Review policy rules',
      primaryHref: '/settings/policies',
      secondaryLabel: 'View audit ledger',
      onSecondary: () => {},
    })
  )
  assert.match(safeHtml, /data-slot="empty-state"/)
  assert.match(safeHtml, /No pending approvals/)
  assert.match(safeHtml, /Everything is within policy\./)
  assert.match(safeHtml, /href="\/settings\/policies"/)
  assert.match(safeHtml, /View audit ledger/)
  assert.match(safeHtml, /<a[^>]*hover:bg-ds-brand-hover/)

  const unsafeHtml = renderToStaticMarkup(
    h(EmptyState, {
      title: 'Unsafe link check',
      primaryLabel: 'Do not follow',
      primaryHref: 'javascript:alert(1)',
    })
  )
  assert.doesNotMatch(unsafeHtml, /javascript:/)
  assert.doesNotMatch(unsafeHtml, /<a\b/)
})

test('@archwayai/ui KpiCard enforces tabular-nums sans figures and unavailable-is-not-zero (-)', async () => {
  const ui = (await import('../dist/ui.js')) as Record<string, unknown>
  const KpiCard = ui.KpiCard as React.ComponentType<Record<string, unknown>>
  assert.equal(typeof KpiCard, 'function')

  const liveHtml = renderToStaticMarkup(
    h(KpiCard, {
      label: 'Net revenue (30d)',
      value: '$284,920',
      delta: '+14.2%',
      deltaTone: 'ok',
      caption: '2,418 paired orders · 0 duplicates',
    })
  )
  assert.match(liveHtml, /data-slot="kpi-card"/)
  assert.match(liveHtml, /aui-num/)
  assert.doesNotMatch(liveHtml, /aui-mono|font-mono/)
  assert.match(liveHtml, /\$284,920/)
  assert.match(liveHtml, /\+14\.2%/)

  const unavailableHtml = renderToStaticMarkup(
    h(KpiCard, {
      label: 'Meta CAPI match quality',
      value: null,
      unavailable: true,
      delta: 'Unavailable',
      deltaTone: 'warn',
      caption: 'OAuth token expired 14m ago',
    })
  )
  assert.match(unavailableHtml, /data-unavailable="true"/)
  assert.match(unavailableHtml, /<span aria-hidden="true">-<\/span>/)
  assert.match(unavailableHtml, /<span class="sr-only">Unavailable<\/span>/)
  assert.doesNotMatch(unavailableHtml, />0%?</)
})

test('@archwayai/ui MetricStrip names the group and never shows a missing number as zero', async () => {
  const ui = (await import('../dist/ui.js')) as Record<string, unknown>
  const MetricStrip = ui.MetricStrip as React.ComponentType<Record<string, unknown>>
  const html = renderToStaticMarkup(
    h(MetricStrip, {
      label: 'Last 30 days',
      items: [
        { label: 'Orders', value: 0, caption: 'All stores' },
        { label: 'Refunds', value: null },
        { label: 'Sales', value: '$1,200', delta: '-4%', deltaTone: 'err' },
      ],
    })
  )
  assert.match(html, /role="group" aria-label="Last 30 days"/)
  assert.equal(html.match(/<dt /g)?.length, 3)
  assert.match(html, />0<\/span>/)
  assert.equal(html.match(/Unavailable/g)?.length, 1)
  assert.match(html, /text-ds-danger[^>]*>-4%/)
})

test('@archwayai/ui FilterChips marks one choice without a filled button', async () => {
  const ui = (await import('../dist/ui.js')) as Record<string, unknown>
  const FilterChips = ui.FilterChips as React.ComponentType<Record<string, unknown>>
  const html = renderToStaticMarkup(
    h(FilterChips, {
      label: 'Status',
      value: 'paused',
      onValueChange: () => {},
      options: [
        { value: 'all', label: 'All', count: 0 },
        { value: 'paused', label: 'Paused' },
      ],
    })
  )
  assert.match(html, /role="group" aria-label="Status"/)
  assert.equal(html.match(/aria-pressed="true"/g)?.length, 1)
  assert.match(html, /aria-pressed="true"[^>]*>Paused/)
  assert.match(html, />0<\/span>/)
  assert.doesNotMatch(html, /bg-ds-accent|bg-ds-brand/)
})

test('@archwayai/ui Badge shows a state as a dot and a word, and a tag without a dot', async () => {
  const ui = (await import('../dist/ui.js')) as Record<string, unknown>
  const Badge = ui.Badge as React.ComponentType<Record<string, unknown>>
  for (const tone of ['idle', 'ok', 'warn', 'err', 'info', 'bad']) {
    const state = renderToStaticMarkup(h(Badge, { tone }, 'State'))
    assert.match(state, /before:size-1\.5/)
    assert.match(state, /before:rounded-full/)
    assert.match(state, tone === 'err' ? /text-ds-danger/ : /text-ds-muted/)
    assert.doesNotMatch(state, /ds-info|\sbg-ds-|\sborder/)
  }
  const ready = renderToStaticMarkup(h(Badge, { tone: 'agent' }, 'Reply ready'))
  assert.match(ready, /class="aui-frame-agent" data-size="14" aria-hidden="true"/)
  assert.doesNotMatch(ready, /before:/)
  for (const tone of ['neutral', 'accent'])
    assert.doesNotMatch(renderToStaticMarkup(h(Badge, { tone }, 'Tag')), /before:/)
})

test('@archwayai/ui NavItem marks the active page and renders counts and safe links', async () => {
  const ui = (await import('../dist/ui.js')) as Record<string, unknown>
  const NavItem = ui.NavItem as React.ComponentType<Record<string, unknown>>
  assert.equal(typeof NavItem, 'function')

  const activeLinkHtml = renderToStaticMarkup(
    h(NavItem, {
      label: 'Orders & returns',
      href: '/account/orders',
      active: true,
      count: 4,
    })
  )
  assert.match(activeLinkHtml, /<a\b[^>]*href="\/account\/orders"/)
  assert.match(activeLinkHtml, /data-slot="nav-item"/)
  assert.match(activeLinkHtml, /aui-shell__nav-item/)
  assert.match(activeLinkHtml, /data-active="true"/)
  assert.match(activeLinkHtml, /aria-current="page"/)
  assert.match(activeLinkHtml, />4</)

  const zeroCountButtonHtml = renderToStaticMarkup(
    h(NavItem, {
      label: 'Pending approvals',
      count: 0,
      onClick: () => {},
    })
  )
  assert.match(zeroCountButtonHtml, /<button\b/)
  assert.match(zeroCountButtonHtml, />0</)

  const unsafeHrefHtml = renderToStaticMarkup(
    h(NavItem, {
      label: 'Blocked link',
      href: 'javascript:alert(1)',
    })
  )
  assert.doesNotMatch(unsafeHrefHtml, /javascript:/)
  assert.doesNotMatch(unsafeHrefHtml, /<a\b/)
})

test('@archwayai/ui/commerce exports client-only RatingStars, QuantityStepper, ProductCard, and CartLineItem', async () => {
  const commerceRaw = readFileSync(join(ROOT, 'dist/commerce.js'), 'utf8')
  assert.match(commerceRaw.split('\n')[0] ?? '', /^['"]use client['"];?$/)

  const commerce = (await import('../dist/commerce.js')) as Record<string, unknown>
  const rootIndex = (await import('../dist/index.js')) as Record<string, unknown>

  for (const name of ['RatingStars', 'QuantityStepper', 'ProductCard', 'CartLineItem']) {
    assert.equal(typeof commerce[name], 'function', `missing ${name} in @archwayai/ui/commerce`)
    assert.equal(typeof rootIndex[name], 'function', `missing ${name} in @archwayai/ui root`)
  }

  const RatingStars = commerce.RatingStars as React.ComponentType<Record<string, unknown>>
  const ratingHtml = renderToStaticMarkup(h(RatingStars, { rating: 4.9, count: 142 }))
  assert.match(ratingHtml, /data-slot="rating-stars"/)
  assert.match(ratingHtml, /role="img"/)
  assert.match(ratingHtml, /aria-label="4\.9 out of 5 stars based on 142 reviews"/)
  assert.match(ratingHtml, /4\.9 \(142\)/)

  const QuantityStepper = commerce.QuantityStepper as React.ComponentType<Record<string, unknown>>
  const minQtyHtml = renderToStaticMarkup(
    h(QuantityStepper, { quantity: 1, min: 1, max: 5, itemLabel: 'Stoneware Mug' })
  )
  assert.match(minQtyHtml, /data-slot="quantity-stepper"/)
  assert.match(
    minQtyHtml,
    /<button[^>]*disabled=""[^>]*aria-label="Decrease quantity for Stoneware Mug"/
  )
  assert.match(minQtyHtml, /aria-label="Increase quantity for Stoneware Mug"/)
  assert.match(minQtyHtml, /aui-num/)

  const maxQtyHtml = renderToStaticMarkup(
    h(QuantityStepper, { quantity: 5, min: 1, max: 5, compact: true, itemLabel: 'Stoneware Mug' })
  )
  assert.match(
    maxQtyHtml,
    /<button[^>]*disabled=""[^>]*aria-label="Increase quantity for Stoneware Mug"/
  )

  const fractionalMaxHtml = renderToStaticMarkup(
    h(QuantityStepper, { quantity: 2, min: 1, max: 2.5, itemLabel: 'Stoneware Mug' })
  )
  assert.match(
    fractionalMaxHtml,
    /<button[^>]*disabled=""[^>]*aria-label="Increase quantity for Stoneware Mug"/
  )

  const ProductCard = commerce.ProductCard as React.ComponentType<Record<string, unknown>>
  const productHtml = renderToStaticMarkup(
    h(ProductCard, {
      title: 'Stoneware Mug · 12 oz',
      subtitle: 'Matte Sage · Batch #15',
      price: '$24.00',
      compareAt: '$28.00',
      href: '/products/stoneware-mug',
      rating: 4.9,
      reviewCount: 142,
      badgeLabel: 'Bestseller',
      badgeTone: 'accent',
      showQuickAdd: true,
    })
  )
  assert.match(productHtml, /data-slot="product-card"/)
  assert.match(productHtml, /href="\/products\/stoneware-mug"/)
  assert.match(productHtml, /\$24\.00/)
  assert.match(productHtml, /\$28\.00/)
  assert.match(productHtml, /Bestseller/)
  assert.match(productHtml, /\+ Quick add/)

  const soldOutUnsafeHtml = renderToStaticMarkup(
    h(ProductCard, {
      title: 'Pour-Over Carafe',
      price: '$46.00',
      href: 'javascript:alert(1)',
      soldOut: true,
      showQuickAdd: true,
    })
  )
  assert.doesNotMatch(soldOutUnsafeHtml, /javascript:/)
  assert.match(soldOutUnsafeHtml, /Sold out/)
  assert.match(soldOutUnsafeHtml, /disabled=""/)

  const CartLineItem = commerce.CartLineItem as React.ComponentType<Record<string, unknown>>
  const cartHtml = renderToStaticMarkup(
    h(CartLineItem, {
      title: 'Stoneware Mug · 12 oz',
      variant: 'Matte Sage · One-time',
      price: '$48.00',
      unitNote: '$24.00 each',
      quantity: 2,
      onRemove: () => {},
    })
  )
  assert.match(cartHtml, /data-slot="cart-line-item"/)
  assert.match(cartHtml, /data-slot="quantity-stepper"/)
  assert.match(cartHtml, /\$48\.00/)
  assert.match(cartHtml, /\$24\.00 each/)
  assert.match(cartHtml, /Remove/)
})

test('A final decline uses caller wording and the danger button', async () => {
  const { DeclineReasonPicker } = await import('../dist/decision.js')
  assert.match(
    renderToStaticMarkup(h(DeclineReasonPicker, { selected: 'timing_only' })),
    /Why decline\?/
  )
  const html = renderToStaticMarkup(
    h(DeclineReasonPicker, {
      labels: { title: 'Reason', submit: 'Decline', hint: '' },
      submitVariant: 'danger',
      selected: 'timing_only',
      options: [{ code: 'timing_only', label: 'Too late', learningHint: 'Try earlier' }],
    })
  )
  for (const word of ['Reason', 'Decline', 'Too late', 'Try earlier', 'bg-ds-danger'])
    assert.ok(html.includes(word))
  assert.doesNotMatch(html, /Brain|teaches the agent|Wrong judgment/)
})
