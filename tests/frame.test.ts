import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('AppIcon and StoreIcon are decorative beside a name and labelled on their own', async () => {
  const frame = await import('../dist/frame.js')

  assert.match(renderToStaticMarkup(h(frame.AppIcon, { slug: 'reviews' })), /aria-hidden="true"/)
  assert.match(
    renderToStaticMarkup(h(frame.AppIcon, { slug: 'reviews', label: 'Reviews' })),
    /role="img" aria-label="Reviews"/
  )
  assert.match(renderToStaticMarkup(h(frame.AppIcon, { slug: 'links', label: 'Links' })), />L</)

  const org = renderToStaticMarkup(
    h(frame.StoreIcon, { kind: 'organization', name: 'Fieldwork Group' })
  )
  assert.match(org, />FG</)
  assert.match(
    renderToStaticMarkup(h(frame.StoreIcon, { kind: 'shopify', label: 'Shopify store' })),
    /aria-label="Shopify store"/
  )
})
