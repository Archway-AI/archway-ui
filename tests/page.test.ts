import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {
  Chart,
  DataTable,
  ListControls,
  TablePagination,
  Disclosure,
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
  assert.match(html, /<tr role="row"/)
  assert.match(html, /<td role="cell"/)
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

test('list controls name the filter removal and report the server page', () => {
  const html = render(
    h(ListControls, {
      label: 'Find purchases',
      query: '',
      onSearch: () => assert.fail(),
      filters: 'Region',
      appliedFilters: [{ id: 'region', label: 'North', onRemove: () => assert.fail() }],
    })
  )
  assert.match(html, /aria-label="Find purchases"/)
  assert.match(html, /aria-label="Remove North"/)
  assert.match(html, /aria-haspopup="dialog"/)
  const last = render(
    h(TablePagination, {
      offset: 1300,
      pageSize: 50,
      rowCount: 12,
      total: 1312,
      onOffsetChange: () => assert.fail(),
    })
  )
  assert.match(last, /Showing 1,301–1,312 of 1,312/)
  assert.match(last, /<button[^>]*disabled=""[^>]*>Next</)
  assert.doesNotMatch(last, /<button[^>]*disabled=""[^>]*>Previous</)
})

test('a disclosure keeps native details semantics and its expanded content', () => {
  const html = render(h(Disclosure, { summary: 'For developers', open: true }, 'Record number'))
  assert.match(
    html,
    /<details[^>]*open=""[^>]*><summary>.*For developers.*<svg.*<\/summary>Record number<\/details>/
  )
})

test('Missing points break the line and retain keyboard and table readings', () => {
  const data = [0, 1, null, 2, 0, NaN].map((value, i) => ({ label: String(i), value }))
  const html = render(h(Chart, { kind: 'line', label: 'Totals', data }))
  assert.deepEqual(
    [...html.matchAll(/<polyline points="([^"]+)"/g)].map((m) => m[1]),
    ['0,100 200,50', '600,0 800,100']
  )
  assert.equal(html.match(/aui-chart__dot/g)?.length, 4)
  assert.match(html, /aria-label="2, No data"/)
  assert.equal(html.match(/<td>No data<\/td>/g)?.length, 2)
})

test('The public point stays numeric and chart data can contain gaps', () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(import.meta.resolve('typescript/bin/tsc')),
      '--strict',
      '--skipLibCheck',
      '--noEmit',
      '--target',
      'es2022',
      '--module',
      'nodenext',
      'tests/chart-types.ts',
    ],
    { stdio: 'inherit' }
  )
})
