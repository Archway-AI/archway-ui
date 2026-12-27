import { Fragment, useState } from 'react'
import { AppFrame, PageActions, type FrameConsole } from '@archwayai/ui/frame'
import { Badge, Card, DataTable, SidePanel, type DataTableColumn } from '@archwayai/ui/ui'
import { sample } from '../frame/data.mjs'

const demo = sample({ manyOrgs: true }) as Omit<FrameConsole, 'links'>
const row = {
  rating: '5',
  review: 'Easy to use',
  product: 'Cup',
  customer: 'Mara',
  date: '18 Dec',
  state: 'New',
}
type Review = typeof row
const columns: DataTableColumn<Review>[] = [
  { id: 'rating', label: 'Rating', cell: (item) => item.rating, phone: 'value' },
  { id: 'review', label: 'Review', cell: (item) => item.review, phone: 'primary' },
  { id: 'product', label: 'Product', cell: (item) => item.product, width: '12rem' },
  { id: 'customer', label: 'Customer', cell: (item) => item.customer, phone: 'secondary' },
  { id: 'date', label: 'Date', cell: (item) => item.date, phone: 'state' },
  { id: 'state', label: 'State', cell: (item) => item.state },
]
const compact = ['rating', 'review', 'customer', 'date']

export function AppCases() {
  const params = new URLSearchParams(location.search)
  const arrows = params.get('arrows')
  const name = params.get('app') ?? 'Reviews'
  const slug = name === 'Reviews' ? 'reviews' : 'helpdesk'
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(true)
  const [route, setRoute] = useState(false)
  const [offline, setOffline] = useState(params.has('notices'))
  const [failed, setFailed] = useState(params.has('notices'))
  const count = params.has('partial')
    ? { count: 14, countLabel: '14 open items', countAtLeast: true }
    : {}
  const organization = params.get('org') ?? 'Example organization'
  const store = demo.stores[0]!
  const setup = params.has('setup')
  const disabledReason = setup
    ? 'Setting up'
    : params.has('paused')
      ? 'Paused'
      : (params.get('reason') ?? undefined)
  const settingUp = params.has('pending')
  const plain = params.has('plain')
  const Container = params.has('card') ? Card : Fragment
  return (
    <AppFrame
      appSlug={slug}
      appName={name}
      organizationName={organization}
      console={
        offline
          ? 'unavailable'
          : arrows === 'none'
            ? 'none'
            : {
                ...demo,
                stores:
                  disabledReason || settingUp
                    ? [
                        store,
                        { ...demo.stores[1]!, disabledReason, setup: settingUp ? true : undefined },
                      ]
                    : demo.stores,
                org: { ...demo.org, name: organization },
                apps: arrows === 'all' ? demo.apps : [],
                links: {
                  home: '/',
                  stores: '/stores',
                  addStore: setup ? '/stores/add' : undefined,
                  people: null,
                  attention: '/attention',
                  orgSettings: null,
                  mySettings: '/settings',
                },
              }
      }
      onSwitchOrg={setup ? () => {} : undefined}
      onRetryConsole={() => setOffline(false)}
      notice={
        failed
          ? {
              text: 'Reviews could not load.',
              action: { label: 'Retry reviews', onSelect: () => setFailed(false) },
            }
          : undefined
      }
      store={
        arrows === 'all'
          ? { kind: 'menu', chosen: { kind: 'store', ...store }, onChoose: () => {} }
          : { kind: 'fixed', name: store.name, host: store.host }
      }
      nav={{
        kind: 'menu',
        groups: [{ items: [{ id: 'list', label: 'All reviews', href: '/app-cases', ...count }] }],
      }}
      tabs={
        params.has('tabs')
          ? {
              currentId: 'all',
              pages: [
                { id: 'all', label: 'All', count: 2, href: '/app-cases' },
                { id: 'new', label: 'New', count: 1, href: '/app-cases?new' },
                ...(params.has('loading')
                  ? [{ id: 'waiting', label: 'Waiting', href: '/waiting', countLoading: true }]
                  : []),
              ],
            }
          : undefined
      }
      title="Reviews"
      titleBadge={<Badge>Sample data</Badge>}
      actions={{
        primary: { label: 'Import', onSelect: () => setRoute(true) },
        secondary: params.has('actions') ? [{ label: 'Export', href: '/export' }] : [],
      }}
      search={{ label: 'Search ' + name, shortcut: '⌘K', onOpen: () => {} }}
      account={{
        name: 'Maya Chen',
        status: ready ? { tone: 'ok', label: 'Ready for calls' } : { tone: 'idle', label: 'Away' },
        items: params.has('static')
          ? []
          : [
              { label: ready ? 'Set away' : 'Take calls', onSelect: () => setReady(!ready) },
              { label: 'Keyboard shortcuts', href: '/shortcuts', shortcut: '?' },
            ],
      }}
    >
      {route && (
        <PageActions title="Import" titleBadge={<Badge>Preview</Badge>}>
          <button type="button" onClick={() => setRoute(false)}>
            Cancel
          </button>
        </PageActions>
      )}
      <Container>
        <DataTable
          label="All reviews"
          rows={[row]}
          rowId={() => 'review-1'}
          columns={plain ? columns.filter((column) => compact.includes(column.id)) : columns}
          compactColumns={plain ? undefined : compact}
          onOpen={() => setOpen(true)}
        />
      </Container>
      {open && (
        <SidePanel title="Review" onClose={() => setOpen(false)}>
          <p>{row.review}</p>
        </SidePanel>
      )}
    </AppFrame>
  )
}
