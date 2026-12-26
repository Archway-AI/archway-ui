import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {
  Chart,
  DataTable,
  Facts,
  History,
  SecretOnce,
  Steps,
  Tabs,
  TabsList,
  TabsTrigger,
} from '../dist/ui.js'

test('The chart table preserves every label and formatted value, even at zero', () => {
  for (const kind of ['line', 'share', 'bars'] as const) {
    const html = render(
      h(Chart, {
        kind,
        label: 'Delivered',
        data: [
          { label: 'Today', value: 0 },
          { label: 'Yesterday', value: 1 },
        ],
        formatValue: (n) => n * 100 + '%',
      })
    )
    assert.match(html, /<caption>Delivered<\/caption>/)
    for (const [label, value] of [
      ['Today', '0%'],
      ['Yesterday', '100%'],
    ]) {
      assert.ok(html.includes('<th scope="row">' + label + '</th><td>' + value + '</td>'))
      assert.ok(html.includes('aria-label="' + label + ', ' + value + '"'))
    }
  }
})

test('A controlled table counts local rows and preserves the caller’s selection', () => {
  const rows = ['12', '13']
  const selection = {
    ids: ['11', '12'],
    onChange: () => assert.fail('Unexpected change during render'),
  }
  const html = render(
    h(DataTable<string>, {
      rows,
      rowId: (id) => id,
      label: 'Orders',
      columns: [{ id: 'order', label: 'Order', cell: (id) => id }],
      selection,
      selectionActions: (chosen) => 'Export ' + chosen.join(', '),
      total: 64,
      onShowMore: () => {},
    })
  )
  assert.match(html, /<table aria-label="Orders"/)
  assert.match(html, /Export 12/)
  assert.match(html, /aria-checked="mixed"/)
  assert.match(html, /2 of 64/)
  assert.deepEqual(selection.ids, ['11', '12'])
})

test('An empty list distinguishes first use, no results, failure and waiting', () => {
  for (const [state, message] of [
    ['empty', 'No orders yet'],
    ['nothing', 'No matching orders'],
    ['failed', 'Could not load orders'],
    ['loading', 'Loading Orders'],
  ] as const) {
    const html = render(
      h(DataTable<string>, { rows: [], rowId: (id) => id, label: 'Orders', columns: [], state })
    )
    assert.ok(html.includes(message), html)
    assert.doesNotMatch(html, /<table /)
  }
})

test('Facts, history and steps retain their meaning without visual decoration', () => {
  const facts = render(h(Facts, { items: [{ label: 'Customer', value: 'Eve Hart' }] }))
  assert.match(facts, /<dl.*<dt.*Customer.*<dd.*Eve Hart/)
  const history = render(
    h(History, {
      items: [
        { event: 'Sent', when: 'Today', dateTime: '2026-01-26' },
        { event: 'Drafted', when: 'Yesterday' },
      ],
    })
  )
  assert.match(history, /<ol.*Sent.*2026-01-26.*Drafted/)
  const steps = render(h(Steps, { current: 2, items: ['Store', 'Address', 'Review'] }))
  assert.match(steps, /Completed.*Store.*aria-current="step".*Address.*Review/)
})

test('Page tabs include zero, segmented tabs keep their original default', () => {
  for (const variant of ['page', undefined] as const) {
    const html = render(
      h(
        Tabs,
        { defaultValue: 'new' },
        h(TabsList, { variant }, h(TabsTrigger, { value: 'new', count: 0 }, 'New'))
      )
    )
    assert.ok(html.includes('data-variant="' + (variant ?? 'segmented') + '"'))
    assert.match(html, /New<span class="aui-tab-count">0<\/span>/)
  }
})

test('An initially open one-time key never calls reveal on the server', () => {
  const html = render(
    h(SecretOnce, { defaultOpen: true, reveal: () => assert.fail('Server requested a key') })
  )
  assert.match(html, /Show key/)
})
