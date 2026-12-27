import { useState } from 'react'
import { Dialog as HostDialog } from 'radix-ui'
import { Pencil, Trash2 } from 'lucide-react'
import { StoreIcon } from '@archwayai/ui/frame'
import { ExecutiveAwarenessList, ReceiptAuditSection } from '@archwayai/ui/decision'
import { ConnectConnectorList } from '@archwayai/ui/connect'
import { CartLineItem, ProductCard } from '@archwayai/ui/commerce'
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  KpiCard,
  EmptyState,
  CardContent,
  Facts,
  History,
  Chart,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  FilterChips,
  ListControls,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SelectField,
} from '@archwayai/ui/ui'

const note = 'The next renewal has been rescheduled to allow the customer to review their plan.'

export function UiCases() {
  const [regions, setRegions] = useState(['North', 'East'])
  const [moved, setMoved] = useState(false)
  const [showField, setShowField] = useState(false)
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      {['Reload', 'Release switch'].map((label) => (
        <div key={label} className="flex w-[326px] max-w-full items-center gap-2">
          <span className="min-w-0">{note}</span>
          <Button size="sm">{label}</Button>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <Button>Move up</Button>
        {moved ? (
          <Button key="undo" onClick={() => setMoved(false)}>
            Undo move
          </Button>
        ) : (
          <Button key="move" onClick={() => setMoved(true)}>
            Move down
          </Button>
        )}
      </div>
      {new URLSearchParams(location.search).has('neighbors') && (
        <div className="grid gap-4">
          <div className="flex w-28 flex-wrap gap-2">
            <div>
              <Button>Earlier</Button>
            </div>
            <div>
              <Button>Later</Button>
            </div>
          </div>
          <div>
            <div className="flex gap-2">
              <Button className="w-7 p-0" onClick={() => setShowField(true)}>
                Go
              </Button>
              <Button className="w-10 p-0">
                <Pencil size={12} />
                OK
              </Button>
            </div>
            {showField && <input aria-label="Destination" className="mt-1 block" />}
          </div>
          <table>
            <tbody>
              <tr>
                <td>Yesterday</td>
              </tr>
              <tr>
                <td className="p-0">
                  <Button>Choose day</Button>
                  <Button className="size-7 p-0" aria-label="Edit day">
                    <Pencil size={16} />
                  </Button>
                </td>
              </tr>
              <tr>
                <td>Tomorrow</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <div className="py-2">
        <Button className="h-7">Refresh</Button>
      </div>
      <Dialog>
        <DialogTrigger>Inspect status</DialogTrigger>
        <DialogContent>
          <DialogTitle>Payment status</DialogTitle>
          <DialogDescription>Recent results</DialogDescription>
          <table>
            <thead>
              <tr>
                <th>Received</th>
                <th>Processing</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>12</td>
                <td>4</td>
                <td>{note}</td>
              </tr>
            </tbody>
          </table>
        </DialogContent>
      </Dialog>
      <div className="flex gap-1 p-2">
        <Button className="size-7 p-0" aria-label="Edit">
          <Pencil size={16} />
        </Button>
        <Button className="size-7 p-0" aria-label="Delete">
          <span>
            <Trash2 size={16} />
          </span>
        </Button>
      </div>
      <HostDialog.Root>
        <HostDialog.Trigger>Review order</HostDialog.Trigger>
        <HostDialog.Portal>
          <HostDialog.Overlay className="fixed inset-0" />
          <HostDialog.Content className="fixed top-1/2 left-1/2" aria-describedby={undefined}>
            <HostDialog.Title>Order details</HostDialog.Title>
            <HostDialog.Close>Close</HostDialog.Close>
          </HostDialog.Content>
        </HostDialog.Portal>
      </HostDialog.Root>
      <Popover>
        <PopoverTrigger>Options</PopoverTrigger>
        <PopoverContent aria-label="Options">New first</PopoverContent>
      </Popover>
      <SelectField
        aria-label="Region"
        aria-describedby="hint"
        options={[{ value: 'north', label: 'North' }]}
      />
      <p id="hint">Choose a region</p>
      <ListControls
        label="Filter results"
        query=""
        onSearch={() => {}}
        filters={<p>Region</p>}
        appliedFilters={regions.map((label) => ({
          id: label,
          label,
          onRemove: () => setRegions(regions.filter((item) => item !== label)),
        }))}
      >
        <FilterChips
          label="Status"
          options={[{ label: 'All', value: 'all', count: 2 }]}
          value="all"
          onValueChange={() => {}}
        />
      </ListControls>
      <Card>
        <CardHeader>
          <CardTitle>Payment</CardTitle>
          <CardDescription>Most recent charge</CardDescription>
        </CardHeader>
        <CardContent>
          <Facts items={[{ label: 'Amount', value: '$39' }]} />
          <History items={[{ event: 'Created', when: 'Today' }]} />
        </CardContent>
      </Card>
      {new URLSearchParams(location.search).has('typography') && (
        <>
          <EmptyState eyebrow="Invoices" title="No invoices yet" />
          <CartLineItem title="Mug" unitNote="$12 each" quantity={2} price="$24" />
        </>
      )}
      <ConnectConnectorList connectors={[]} />
      <ProductCard className="max-w-60" title="Cup" href="/cup" price="$18" subtitle="Stoneware" />
      <ReceiptAuditSection
        audit={{
          requestId: 'receipt-1',
          revision: 1,
          previewDigest: 'Sample',
          policyBundle: 'Base',
        }}
      />
      <KpiCard label="Orders" value="128" caption="Past month" />
      <ExecutiveAwarenessList
        rows={[
          {
            id: '1',
            timeLabel: '9 am',
            actorLabel: 'Store',
            summary: 'Opened',
            inspectHref: '/orders',
          },
        ]}
      />
      <Chart
        label="Receipts"
        kind="bars"
        data={[10, NaN, 20].map((value, index) => ({ label: String(index), value }))}
      />
      <div>
        <StoreIcon kind="shopify" name="Maple Grove" logoUrl="/store-logo.svg" />
        <StoreIcon kind="archway" name="East Bay" logoUrl="/absent.svg" />
      </div>
    </div>
  )
}
