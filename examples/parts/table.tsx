import { useRef, useState, type ReactNode } from 'react'
import { download } from './download'
import { ListFilter, Search } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  DataTable,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  FilterChips,
  Input,
  MetricStrip,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type DataTableColumn,
} from '@archwayai/ui/ui'

const sample = [
  [20461, '9:58', 'Mara Lindqvist', 'Pack', 1, 'Standard', '', 92],
  [20460, '9:52', 'Theo Banks', 'Pack', 3, 'Standard', 'Gift', 146],
  [20459, '9:47', 'Ines Prado', 'Pack', 1, 'Express', '', 58],
  [20458, '9:31', 'Hana Ito', 'On its way', 1, 'Standard', '', 38],
  [20457, '9:20', 'Owen Pike', 'On its way', 3, 'Express', '', 210],
  [20455, '8:58', 'Ruth Osei', 'On its way', 2, 'Standard', '', 74],
  [20418, '12 Dec', 'Jon Bell', 'Decide on the refund', 4, 'Standard', 'Chipped', 368],
  [20411, '12 Dec', 'Eve Hart', 'Delivered', 2, 'Standard', '', 64],
  [20409, '11 Dec', 'Nia Cole', 'Delivered', 2, 'Pickup', '', 112],
  [20402, '11 Dec', 'Dee Marsh', 'Delivered', 1, 'Standard', '', 88],
] as const

const orders = Array.from({ length: 2418 }, (_, i) => {
  const [number, date, customer, step, items, delivery, tag, total] = sample[i % sample.length]
  const older = i >= sample.length
  return {
    id: String(older ? 20401 - i : number),
    date: older ? '10 Dec' : date,
    customer,
    step: older ? 'Delivered' : step,
    items,
    delivery,
    tag: older ? '' : tag,
    total,
  }
})
type Order = (typeof orders)[number]

const price = (row: Order) => '$' + row.total.toFixed(2)
const columns: DataTableColumn<Order>[] = [
  {
    id: 'order',
    label: 'Order',
    cell: (row) => row.id,
    width: 86,
    phone: 'primary',
    sort: (a, b) => Number(a.id) - Number(b.id),
  },
  {
    id: 'date',
    label: 'Date',
    width: 80,
    cell: (row) => <span className="text-[0.8125rem] text-ds-muted">{row.date}</span>,
  },
  {
    id: 'customer',
    label: 'Customer',
    cell: (row) => row.customer,
    phone: 'secondary',
    sort: (a, b) => a.customer.localeCompare(b.customer),
  },
  {
    id: 'next',
    label: 'Next step',
    width: 206,
    phone: 'state',
    cell: ({ step }) =>
      step === 'Pack' || step === 'Decide on the refund' ? (
        <Badge tone="warn">{step}</Badge>
      ) : (
        <span className="text-[0.8125rem] text-ds-muted">{step}</span>
      ),
  },
  {
    id: 'items',
    label: 'Items',
    width: 80,
    cell: (row) => (row.items === 1 ? '1 item' : row.items + ' items'),
  },
  { id: 'delivery', label: 'Delivery', width: 106, cell: (row) => row.delivery },
  { id: 'tags', label: 'Tags', width: 96, cell: (row) => row.tag },
  {
    id: 'total',
    label: 'Total',
    width: 114,
    align: 'right',
    phone: 'value',
    cell: price,
    sort: (a, b) => a.total - b.total,
  },
]
const filters = [
  { value: 'all', label: 'All' },
  { value: 'Pack', label: 'To pack' },
  { value: 'On its way', label: 'On its way' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Decide on the refund', label: 'Needs a decision' },
]
const pages = ['Orders', 'Drafts', 'Abandoned checkouts', 'Returns', 'Payments check']

export function TableExample({
  state,
  render,
}: {
  state: string
  render: (body: ReactNode, exportOrders: () => void, create: () => void) => ReactNode
}) {
  const [tab, setTab] = useState('Orders')
  const [step, setStep] = useState('all')
  const [query, setQuery] = useState(state === 'nothing' ? 'Orchard' : '')
  const [delivery, setDelivery] = useState('Any delivery')
  const [period, setPeriod] = useState('Last 30 days')
  const [failed, setFailed] = useState(state === 'failed')
  const [limit, setLimit] = useState(10)
  const [records, setRecords] = useState(orders)
  const [order, setOrder] = useState<Order>()
  const [start, setStart] = useState(0)
  const [chosenIds, setChosenIds] = useState<readonly string[]>([])
  const opener = useRef<HTMLElement | null>(null)
  const open = (row: Order) => {
    opener.current = document.activeElement as HTMLElement
    setOrder(row)
  }
  const clearFilters = () => {
    setQuery('')
    setStep('all')
    setPeriod('Last 30 days')
    setDelivery('Any delivery')
  }
  const page = records.filter((row) => {
    if (tab === 'Returns') return row.id === '20418'
    if (tab === 'Payments check') return row.id === '20458' || row.id === '20455'
    if (tab !== 'Orders' || state === 'empty') return false
    return (
      (step === 'all' || row.step === step) &&
      (delivery === 'Any delivery' || delivery === row.delivery) &&
      (period === 'Last 30 days' || row.date.includes(':')) &&
      (row.id + ' ' + row.customer + ' ' + row.tag)
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
  })
  const shared = {
    rowId: (row: Order) => row.id,
    rowLabel: (row: Order) => 'order ' + row.id,
    onOpen: open,
  }

  return render(
    <>
      {state === 'simple' ? (
        <Card>
          <CardHeader>
            <CardTitle>Recent orders</CardTitle>
          </CardHeader>
          <DataTable
            {...shared}
            rowLabel={(row) => row.customer + ', order ' + row.id}
            label="Recent orders"
            rows={records.slice(start, start + 5)}
            selection={{ ids: chosenIds, onChange: setChosenIds }}
            columns={[
              {
                id: 'order',
                label: 'Customer',
                cell: (row) => row.customer,
                detail: (row) => 'Order ' + row.id,
                phone: 'primary',
              },
              { id: 'total', label: 'Total', cell: price, align: 'right', phone: 'value' },
            ]}
            rowActions={(row) => (
              <Button
                variant="ghost"
                size="sm"
                aria-label={'View order ' + row.id}
                onClick={() => open(row)}
              >
                View
              </Button>
            )}
          />
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ds-line p-3 text-sm">
            <span className="mr-auto" role="status">
              {chosenIds.length} selected
            </span>
            {chosenIds.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setChosenIds([])}>
                Clear
              </Button>
            )}
            <Button size="sm" disabled={!start} onClick={() => setStart(start - 5)}>
              Previous
            </Button>
            <Button
              size="sm"
              disabled={start + 5 >= records.length}
              onClick={() => setStart(start + 5)}
            >
              Next
            </Button>
          </div>
        </Card>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList variant="page" aria-label="Order pages">
            {pages.map((name, index) => (
              <TabsTrigger key={name} value={name} count={index > 2 ? index - 2 : undefined}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value={tab} className="mt-5 flex min-w-0 flex-col gap-5">
            {tab === 'Orders' && state !== 'empty' && state !== 'loading' && !failed ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <FilterChips
                    label="Next step"
                    options={filters}
                    value={step}
                    onValueChange={setStep}
                    className="mr-auto"
                  />
                  <Select value={period} onValueChange={setPeriod}>
                    <SelectTrigger className="h-8 text-[0.8125rem]" aria-label="Order date">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['Last 30 days', 'Today'].map((period) => (
                        <SelectItem key={period} value={period}>
                          {period}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <label className="relative min-w-0 max-w-full">
                    <Search
                      size={14}
                      aria-hidden="true"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ds-dim"
                    />
                    <Input
                      type="search"
                      className="h-8 w-[16.25rem] max-w-full pl-8 text-[0.8125rem]"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search orders"
                      aria-label="Search orders"
                    />
                  </label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button size="sm">
                        <ListFilter size={14} aria-hidden="true" />
                        {delivery === 'Any delivery' ? 'Filter' : delivery}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      aria-label="Delivery"
                      align="end"
                      className="max-w-[calc(100vw-2rem)]"
                    >
                      <FilterChips
                        label="Delivery"
                        options={['Any delivery', 'Standard', 'Express', 'Pickup'].map((value) => ({
                          value,
                          label: value,
                        }))}
                        value={delivery}
                        onValueChange={setDelivery}
                        className="max-w-56"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <MetricStrip
                  label="Orders needing attention"
                  items={[
                    { label: 'To pack', value: 3, caption: 'Oldest came in at 9:47' },
                    { label: 'Refund waiting', value: 1, caption: '$184.00 for 2 moss bowls' },
                    { label: 'Payments to check', value: 2, caption: 'Held until you decide' },
                  ]}
                />
              </>
            ) : null}
            <DataTable
              {...shared}
              label={tab}
              columns={columns}
              rows={page.slice(0, limit)}
              total={page.length}
              pageKey={JSON.stringify([tab, step, period, query, delivery])}
              state={
                failed
                  ? 'failed'
                  : state === 'loading'
                    ? 'loading'
                    : !page.length && tab === 'Orders' && state !== 'empty'
                      ? 'nothing'
                      : 'ready'
              }
              onRetry={failed ? () => setFailed(false) : clearFilters}
              onShowMore={() => setLimit((count) => count + 10)}
              defaultSelectedIds={state === 'selected' ? ['20461', '20460', '20459'] : []}
              selectionActions={(chosen, clear) => (
                <Button
                  size="sm"
                  onClick={() => {
                    const ids = new Set(chosen.map((row) => row.id))
                    setRecords(
                      records.map((row) => (ids.has(row.id) ? { ...row, tag: 'Gift' } : row))
                    )
                    clear()
                  }}
                >
                  Mark as gift
                </Button>
              )}
            />
          </TabsContent>
        </Tabs>
      )}
      <Dialog
        open={Boolean(order)}
        onOpenChange={(value) => {
          if (!value) setOrder(undefined)
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            opener.current?.focus()
          }}
        >
          <DialogTitle>Order {order?.id}</DialogTitle>
          {order && (
            <DialogDescription>
              {order.customer} · {order.step} · {price(order)}
            </DialogDescription>
          )}
        </DialogContent>
      </Dialog>
    </>,
    () => download('orders', page),
    () => {
      const next: Order = {
        ...orders[0],
        id: String(Number(records[0].id) + 1),
        customer: 'Eve Hart',
      }
      setRecords([next, ...records])
      clearFilters()
      setTab('Orders')
      open(next)
    }
  )
}
