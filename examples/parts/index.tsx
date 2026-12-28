import { useRef, useState, type ReactNode, type ComponentProps } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AppFrame,
  PageActions,
  FrameSearchControl,
  type FrameActions,
  type FrameConsole,
  type FrameNav,
  type StoreChoice,
} from '@archwayai/ui/frame'
import {
  Badge,
  Button,
  Card,
  DataTable,
  Disclosure,
  ListControls,
  TablePagination,
  Facts,
  Input,
  Label,
  LonePage,
  SidePanel,
  Tabs,
  TabsList,
  TabsContent,
  TabsTrigger,
  Toast,
} from '@archwayai/ui/ui'
import { AppCases } from './app-cases'
import { ExtraCases } from './extra-cases'
import { FormCases, GuardCases } from './form-cases'
import { TableCases } from './table-cases'
import { PanelCases } from './panel-cases'
import { UiCases } from './ui-cases'
import { download } from './download'
import { sample } from '../frame/data.mjs'
import { appMenu } from '../frame/pages.mjs'
import { ChartCases, ChartExample, FactsExample, HistoryExample, StepsExample } from './display'
import {
  CodeExample,
  FieldsExample,
  RadioExample,
  ChangesExample,
  SettingsExample,
  SettingExample,
} from './forms'
import { TableExample } from './table'

const params = new URLSearchParams(location.search)
const route = location.pathname
const pages = {
  '/orders': 'Orders',
  '/orders?state=simple': 'Recent orders',
  '/orders?state=selected': 'Choose orders',
  '/orders?state=loading': 'Loading',
  '/orders?state=empty': 'First order',
  '/orders?state=nothing': 'No matches',
  '/orders?state=failed': 'Try again',
  '/states': 'Payment status',
  '/receipts': 'Receipts',
  '/receipts?open=1': 'Receipt details',
  '/tabs': 'Audience',
  '/facts': 'Customer details',
  '/settings': 'Customer account',
  '/controls': 'Customer controls',
  '/fields': 'Reply',
  '/radio': 'Return reason',
  '/changes': 'Reply times',
  '/changes?review=1': 'Review changes',
  '/changes?fail=1': 'Failed save',
  '/steps': 'New connection',
  '/history': 'Activity',
  '/code': 'API keys',
  '/code?open=1': 'Show a key once',
  '/bars': 'Revenue',
  '/line': 'Delivery',
  '/share': 'Ratings',
  '/sign-in': 'Sign in',
  '/question': 'Your organization',
}
const links = Object.entries(pages)
const demo = sample({}) as Omit<FrameConsole, 'links'>
function RouterLink({ href, ...props }: ComponentProps<'a'>) {
  return (
    <a
      {...props}
      href={href}
      data-router=""
      onClick={(event) => {
        event.preventDefault()
        history.pushState(null, '', href)
      }}
    />
  )
}

function Frame({
  title,
  app = 'commerce',
  current,
  editing = false,
  children,
  actions,
  panel,
}: {
  title: string
  app?: string
  current?: string
  editing?: boolean
  children: ReactNode
  actions?: FrameActions
  panel?: ReactNode
}) {
  const [store, choose] = useState<StoreChoice>(
    app === 'action-ledger' ? { kind: 'all' } : { kind: 'store', ...demo.stores[0] }
  )
  const name = demo.apps.find((entry: { slug: string }) => entry.slug === app)?.name ?? app
  const to = (path: string) => links.find(([href]) => path.endsWith(href))?.[0] ?? '/'
  return (
    <AppFrame
      keepPrimaryOnPanel={params.has('keepPrimary')}
      LinkComponent={route === '/table-cases' ? RouterLink : undefined}
      appSlug={app}
      appName={name}
      appHome="/"
      title={title}
      console={{
        ...demo,
        links: {
          home: '/',
          stores: '/',
          people: null,
          attention: '/',
          orgSettings: null,
          mySettings: '/settings',
        },
      }}
      store={{ kind: 'menu', chosen: store, all: {}, onChoose: choose }}
      nav={appMenu(app, name, to, current, editing) as FrameNav}
      actions={actions}
      panel={panel}
      search={{
        label: 'Search ' + name,
        onSearchApp: (query) =>
          links
            .filter(([, label]) => label.toLowerCase().includes(query.toLowerCase()))
            .map(([id, label]) => ({ id, label, onSelect: () => location.assign(id) })),
      }}
      account={{ name: 'Maya Chen', items: [{ label: 'Sign out', href: '/sign-in' }] }}
      assistant={{
        name: 'Assistant',
        context: title,
        content: <p>Ask about {title.toLowerCase()}.</p>,
      }}
    >
      {children}
    </AppFrame>
  )
}

const ledger = [
  ['Draft 5 replies', 'Completed', 'Today, 9:44'],
  ['Read sales by channel', 'Logged', 'Today, 9:40'],
  ['Change 3 steps in Win-back', 'Completed', 'Today, 9:32'],
  ['Publish Win-back', 'Proposed', 'Today, 9:27'],
  ['Change a price on the moss bowl', 'Blocked', 'Today, 9:20'],
  ['Send Winter glaze', 'Proposed', 'Today, 9:12'],
  ['Refund $184.00 to Jon Bell', 'Proposed', 'Today, 9:06'],
  ['Change 36 prices', 'Proposed', 'Today, 9:02'],
  ['Hold 84 moss bowls', 'Completed', '21 Dec, 10:02'],
  ['Hold 84 moss bowls', 'Approved', '21 Dec, 10:01'],
].map(([about, status, when], i) => ({ id: String(1284 - i), about, status, when }))

function Receipts() {
  const [record, open] = useState(params.has('open') ? ledger[8] : undefined)
  const panel = record && (
    <SidePanel
      recordKey={record.id}
      title={'Receipt ' + record.id}
      onClose={() => open(undefined)}
      footer={
        <>
          <Button variant="ghost" onClick={() => open(ledger[9])}>
            Open the request
          </Button>
          <Button onClick={() => download('receipt-' + record.id, record)}>Download</Button>
        </>
      }
    >
      <div>
        <Badge
          tone={record.status === 'Completed' ? 'ok' : record.status === 'Blocked' ? 'bad' : 'idle'}
        >
          {record.status}
        </Badge>
        <p className="text-lg font-semibold tracking-tight">{record.about}</p>
      </div>
      <Card>
        <Facts
          items={[
            { label: 'By', value: 'Assistant' },
            ...(record.id === '1276'
              ? [{ label: 'Approved by', value: 'Maya Chen, receipt 1275' }]
              : []),
            { label: 'Store', value: 'Fieldwork Goods' },
            { label: 'Result', value: record.id === '1276' ? '84 bowls held' : record.status },
            { label: 'When', value: record.when },
            { label: 'Checked', value: <Badge tone="ok">Unchanged</Badge> },
          ]}
        />
      </Card>
      <details>
        <summary className="cursor-pointer text-sm text-ds-muted">For developers</summary>
        <p className="aui-mono mt-2 text-xs">receipt_{record.id}</p>
      </details>
    </SidePanel>
  )
  return (
    <Frame
      app="action-ledger"
      title="Receipts"
      current="receipts"
      panel={panel}
      actions={{ secondary: [{ label: 'Export', onSelect: () => download('receipts', ledger) }] }}
    >
      <DataTable
        label="Receipts"
        rows={ledger}
        rowId={(row) => row.id}
        rowLabel={(row) => 'receipt ' + row.id}
        onOpen={open}
        currentId={record?.id}
        columns={[
          { id: 'id', label: 'Receipt', phone: 'primary', width: '20%', cell: (row) => row.id },
          {
            id: 'about',
            label: 'About',
            phone: 'secondary',
            cell: (row) => row.about,
            detail: (row) => row.status,
          },
          {
            id: 'when',
            label: 'When',
            phone: 'value',
            width: '25%',
            align: 'right',
            cell: (row) => row.when,
          },
        ]}
      />
    </Frame>
  )
}

function StateExample() {
  return (
    <div className="grid max-w-sm gap-5">
      <Card>
        <Facts
          items={[
            { label: 'Order 20461', value: <Badge tone="ok">Paid</Badge> },
            { label: 'Order 20460', value: <Badge tone="idle">Scheduled</Badge> },
            { label: 'Order 20459', value: <Badge tone="info">Processing</Badge> },
            { label: 'Order 20458', value: <Badge tone="warn">Needs review</Badge> },
            { label: 'Order 20457', value: <Badge tone="bad">Blocked</Badge> },
            { label: 'Order 20456', value: <Badge tone="err">Payment failed</Badge> },
          ]}
        />
      </Card>
      <Toast title="Payment recorded" tone="ink" />
    </div>
  )
}

function Audience() {
  const groups = [
    ['Profiles', 3241],
    ['Lists', 8],
    ['Segments', 2],
    ['Suppressed', 0],
  ] as const
  return (
    <Tabs defaultValue="Profiles">
      <TabsList variant="page" aria-label="Audience">
        {groups.map(([name, count]) => (
          <TabsTrigger key={name} value={name} count={count}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      {groups.map(([name, count]) => (
        <TabsContent className="pt-6" key={name} value={name}>
          {name} ({count})
        </TabsContent>
      ))}
    </Tabs>
  )
}

function SignIn({ question }: { question: boolean }) {
  const [done, setDone] = useState(false)
  return (
    <LonePage email={question ? 'maya@example.com' : undefined}>
      <h1>{question ? 'What’s your organization called?' : 'Sign in to Archway'}</h1>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          setDone(true)
        }}
      >
        <Label htmlFor="answer">{question ? 'Organization name' : 'Email'}</Label>
        <Input
          id="answer"
          type={question ? 'text' : 'email'}
          required
          defaultValue={question ? 'Fieldwork Group' : 'maya@example.com'}
        />
        <Button variant="primary" type="submit">
          Continue
        </Button>
        {done && (
          <p role="status">
            Example complete.{' '}
            <a className="underline" href="/">
              All examples
            </a>
          </p>
        )}
      </form>
    </LonePage>
  )
}

function RouteExample({ host = false }: { host?: boolean }) {
  const [detail, setDetail] = useState(false)
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const [filtered, setFiltered] = useState(true)
  const content = (
    <div>
      {detail && (
        <PageActions title="Order 12" back={{ label: 'Orders', href: '/orders' }}>
          <Button variant="primary" onClick={() => setDetail(false)}>
            Return
          </Button>
        </PageActions>
      )}
      <Button onClick={() => setDetail(true)}>Details</Button>
      <ListControls
        label="Find orders"
        query={query}
        onSearch={setQuery}
        filters={<Button onClick={() => setFiltered(true)}>Archived</Button>}
        appliedFilters={
          filtered
            ? [{ id: 'archived', label: 'Archived', onRemove: () => setFiltered(false) }]
            : []
        }
      />
      <TablePagination
        offset={offset}
        pageSize={10}
        rowCount={offset ? 2 : 10}
        total={12}
        onOffsetChange={setOffset}
      />
      <Disclosure summary="More details">Order history</Disclosure>
    </div>
  )
  if (host)
    return (
      <main>
        <h1>Orders</h1>
        <FrameSearchControl
          appName="Orders"
          search={{ label: 'Search orders', onSearchApp: () => [] }}
        />
        {content}
      </main>
    )
  return (
    <Frame title="Orders" actions={{ primary: { label: 'Create', href: '/orders' } }}>
      {content}
    </Frame>
  )
}

function SearchExamples() {
  const [selected, setSelected] = useState('')
  const shared = { id: 'one', label: 'Open order', onSelect: () => setSelected('Order') }
  const params = new URLSearchParams(location.search)
  const attempts = useRef(0)
  const empty = params.has('empty')
  if (params.has('recent')) {
    const order = { id: '7', label: 'Order 7', onSelect: () => setSelected('Order') }
    const person = { id: '7', label: 'Person 7', onSelect: () => setSelected('Person') }
    return (
      <FrameSearchControl
        appName="Orders"
        search={{
          label: 'Find',
          showScope: true,
          initialQuery: '7',
          groups: [
            { heading: 'Recent', onSearchApp: () => [order] },
            { heading: 'People', onSearchApp: (query) => (query === '7' ? [person] : []) },
            { heading: 'Orders', onSearchApp: (query) => (query === '7' ? [] : [{ ...order }]) },
          ],
        }}
      />
    )
  }
  const recent = async (query: string) => {
    if (empty) return []
    if (params.has('offline')) throw new Error()
    if (!params.has('late')) return new Promise<never>(() => {})
    if (query !== 'new') await new Promise((resolve) => setTimeout(resolve, 350))
    if (query === 'old') return [{ ...shared, label: 'Outdated' }]
    return [shared]
  }
  return (
    <>
      <FrameSearchControl
        appName="Orders"
        search={{
          label: 'Find',
          showScope: params.has('scope'),
          initialQuery: empty ? 'missing' : undefined,
          scopeCounts: params.has('capped') ? { query: 'order', app: 18 } : undefined,
          groups: [
            { heading: 'Recent', onSearchApp: recent },
            {
              heading: 'People',
              onSearchApp: () => {
                if (++attempts.current === 1) return Promise.reject()
                if (empty) return []
                return [
                  {
                    id: params.has('sharedIds') ? 'one' : 'people',
                    label: 'Customer',
                    onSelect: () => setSelected('Customer'),
                  },
                ]
              },
            },
            {
              heading: 'Orders',
              onSearchApp: () =>
                empty
                  ? []
                  : params.has('offline')
                    ? Promise.reject()
                    : [
                        shared,
                        { id: 'next', label: 'New order', onSelect: () => setSelected('Create') },
                      ],
            },
          ],
        }}
      />
      <p>{selected}</p>
    </>
  )
}

function Examples() {
  switch (route) {
    case '/group-search':
      return <SearchExamples />
    case '/chart-cases':
      return <ChartCases />
    case '/app-cases':
      return <AppCases />
    case '/button-rows':
      return (
        <main className="grid gap-2">
          {Array.from({ length: Math.min(500, Number(params.get('rows'))) }, (_, i) => (
            <div className="flex gap-2" key={i}>
              <Button>View {i}</Button>
              <Button>Edit {i}</Button>
            </div>
          ))}
        </main>
      )
    case '/ui-cases':
      return (
        <Frame title="Ui controls" actions={{ primary: { label: 'Create', href: '/orders' } }}>
          <UiCases />
        </Frame>
      )
    case '/panel-cases':
      return (
        <Frame title="Panel controls" actions={{ primary: { label: 'Create', href: '/orders' } }}>
          <PanelCases />
        </Frame>
      )
    case '/panel-host':
      return <PanelCases />
    case '/table-cases':
      return (
        <Frame title="Table controls" actions={{ primary: { label: 'Create', href: '/orders' } }}>
          <TableCases />
        </Frame>
      )
    case '/extra-cases':
      return <ExtraCases />
    case '/guard-cases':
      return <GuardCases />
    case '/form-cases':
      return (
        <Frame title="Form controls" actions={{ primary: { label: 'Create', href: '/orders' } }}>
          <FormCases />
        </Frame>
      )
    case '/route':
      return <RouteExample />
    case '/host':
      return <RouteExample host />
    case '/orders':
      return (
        <TableExample
          state={params.get('state') ?? 'ready'}
          render={(body, exportOrders, create) => (
            <Frame
              current="orders"
              title="Orders"
              actions={{
                primary: { label: 'Create order', onSelect: create },
                secondary: [{ label: 'Export', onSelect: exportOrders }],
              }}
            >
              {body}
            </Frame>
          )}
        />
      )
    case '/receipts':
      return <Receipts />
    case '/settings':
      return (
        <SettingsExample
          render={(body, actions) => (
            <Frame
              app="subscriptions"
              current="customer-account"
              editing
              title="Customer account"
              actions={{ content: actions }}
            >
              {body}
            </Frame>
          )}
        />
      )
    case '/changes':
      return (
        <ChangesExample
          review={params.has('review')}
          fail={params.has('fail')}
          render={(body, actions) => (
            <Frame
              app="helpdesk"
              current="reply-times"
              editing
              title="Reply times"
              actions={{ content: actions }}
            >
              {body}
            </Frame>
          )}
        />
      )
    case '/sign-in':
    case '/question':
      return <SignIn question={route === '/question'} />
  }
  const parts: Record<string, ReactNode> = {
    '/states': <StateExample />,
    '/tabs': <Audience />,
    '/facts': <FactsExample />,
    '/history': <HistoryExample />,
    '/controls': <SettingExample />,
    '/fields': <FieldsExample />,
    '/radio': <RadioExample />,
    '/steps': <StepsExample />,
    '/code': <CodeExample revealed={params.has('open')} />,
    '/line': <ChartExample kind="line" />,
    '/bars': <ChartExample kind="bars" />,
    '/share': <ChartExample kind="share" />,
  }
  const title = links.find(([href]) => href === route)?.[1]
  if (title) return <Frame title={title}>{parts[route]}</Frame>
  return (
    <Frame title={route === '/inbox' ? 'Inbox' : 'Page parts'}>
      <nav className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(([href, name]) => (
          <a className="underline" key={href} href={href}>
            {name}
          </a>
        ))}
      </nav>
    </Frame>
  )
}

createRoot(document.getElementById('root')!).render(<Examples />)
