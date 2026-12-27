import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  Chart,
  Facts,
  History,
  Input,
  Label,
  Steps,
  type ChartProps,
} from '@archwayai/ui/ui'

function Heading({ title, note }: { title: string; note?: string }) {
  return (
    <CardHeader className="gap-0.5 border-b border-ds-line px-4 py-3">
      <CardTitle className="text-sm font-medium tracking-normal">{title}</CardTitle>
      {note && <p className="text-[0.8125rem] leading-[1.125rem] text-ds-muted">{note}</p>}
    </CardHeader>
  )
}

export function FactsExample() {
  return (
    <div className="grid max-w-[22.5rem] gap-5">
      <Card>
        <Heading title="Customer" />
        <Facts
          aria-label="Customer"
          items={[
            { label: 'Name', value: 'Eve Hart' },
            { label: 'Email', value: 'eve@example.com' },
          ]}
        />
      </Card>
      <Card>
        <Heading title="Subscription" />
        <Facts
          aria-label="Subscription"
          items={[
            { label: 'Product', value: 'Studio box' },
            { label: 'Every', value: '1 month' },
            { label: 'Next order', value: '22 Jan' },
          ]}
        />
      </Card>
      <Card>
        <Heading title="Payment method" />
        <Facts
          aria-label="Payment method"
          items={[
            { label: 'Card ending in 4242', value: <Badge tone="ok">Active</Badge> },
            { label: 'Expires', value: '08/28' },
          ]}
        />
      </Card>
    </div>
  )
}

export function HistoryExample() {
  return (
    <Card className="max-w-[47.5rem]">
      <Heading title="What happened" />
      <History
        aria-label="What happened"
        items={[
          {
            event: 'Held 84 bowls from batch 118',
            who: 'Stock team',
            when: '21 Dec, 10:02',
            dateTime: '2026-12-21T10:02',
          },
          {
            event: 'Approved the hold',
            who: 'Maya Chen',
            when: '21 Dec, 10:01',
            dateTime: '2026-12-21T10:01',
          },
          {
            event: 'Asked to hold the batch',
            who: 'Assistant',
            when: '21 Dec, 9:58',
            dateTime: '2026-12-21T09:58',
          },
        ]}
      />
    </Card>
  )
}

const fields = ['Customer', 'Product', 'Delivery address']

export function StepsExample() {
  const [index, setIndex] = useState(1)
  const [values, setValues] = useState(['Eve Hart', 'Studio box', '90 Pearl Street'])
  const reviewing = index === fields.length

  return (
    <div className="grid max-w-[47.5rem] grid-cols-1 gap-5">
      <Steps aria-label="New order" items={[...fields, 'Review']} current={index + 1} />
      <Card>
        {reviewing ? (
          <Facts
            aria-label="Review order"
            items={fields.map((label, i) => ({ label, value: values[i] }))}
          />
        ) : (
          <Label className="grid grid-cols-1 gap-2 p-4">
            {fields[index]}
            <Input
              className="min-w-0"
              value={values[index]}
              onChange={(event) =>
                setValues(values.map((value, i) => (i === index ? event.target.value : value)))
              }
            />
          </Label>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-ds-line px-4 py-3">
          <Button size="sm" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            Back
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!values[index]?.trim() && !reviewing}
            onClick={() => setIndex(reviewing ? 0 : index + 1)}
          >
            {reviewing ? 'Edit order' : 'Continue'}
          </Button>
        </div>
      </Card>
    </div>
  )
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const revenue = [58100, 61600, 44200, 58700, 55200, 43400, 64100, 54800, 66600, 36800, 63200, 41800]
const delivery = [
  99, 98.9, 99.2, 99, 99.3, 98.7, 99, 99, 99.1, 99.2, 98.9, 99, 99, 99.3, 99.2, 99.1, 99, 98.8,
  99.2, 99.1, 99.1, 99, 62, 0,
]
const ratings = [330, 55, 16, 7, 4]

export function ChartCases() {
  if (new URLSearchParams(location.search).has('gap'))
    return (
      <Chart
        label="With gaps"
        kind="line"
        data={[null, 0, Infinity].map((value, i) => ({ label: String(i), value }))}
      />
    )
  const pair = [650, 450]
  return (
    // A composited layer exposes stroke smearing that can be absent on a plain page.
    <main className="mx-auto grid max-w-[1140px] gap-8 p-6" style={{ transform: 'translateZ(0)' }}>
      {[1, 2, 3, 14, 30, 365].map((length) => (
        <Chart
          key={length}
          kind="line"
          label={length + ' readings'}
          data={Array.from({ length }, (_, index) => ({
            label: String(index + 1),
            // Two days with a shallow decline, then longer series with flat ends at both limits.
            value:
              length <= 2
                ? pair[index]
                : 650 * Math.min(1, Math.max(0, 1.5 - (2 * index) / (length - 1))),
          }))}
        />
      ))}

      {(['bars', 'share'] as const).map((kind) => (
        <Chart
          key={kind}
          kind={kind}
          label={kind}
          data={pair.map((value, index) => ({ label: String(index + 1), value }))}
        />
      ))}
    </main>
  )
}

export function ChartExample({ kind }: Pick<ChartProps, 'kind'>) {
  if (kind === 'share') {
    return (
      <Card className="max-w-[22.5rem]">
        <Heading title="Ratings" note="Published reviews" />
        <Chart
          kind={kind}
          label="Published reviews by rating"
          className="px-4 py-2.5"
          data={ratings.map((value, index) => ({ label: 5 - index + ' ★', value }))}
          max={ratings.reduce((total, count) => total + count, 0)}
        />
      </Card>
    )
  }

  if (kind === 'line') {
    return (
      <Card>
        <CardHeader className="flex-row flex-wrap items-baseline justify-between px-5 py-3">
          <CardTitle className="text-sm tracking-normal">Delivered by hour</CardTitle>
          <span className="text-[0.8125rem] text-ds-muted">Target 99%</span>
        </CardHeader>
        <Chart
          kind={kind}
          label="Delivered by hour"
          className="px-4 pt-2.5 pb-3"
          data={delivery.map((value, index) => ({
            label: index === delivery.length - 1 ? 'Now' : ((index + 10) % 24) + ':00',
            value,
          }))}
          max={100}
          formatValue={(value) => value + '%'}
        />
      </Card>
    )
  }

  return (
    <Card className="max-w-[49rem]">
      <Heading title="Revenue each month" />
      <Chart
        kind={kind}
        label="Revenue each month"
        className="p-4"
        data={revenue.map((value, index) => ({ label: months[index], value }))}
        max={75000}
        formatValue={(value) => '$' + value.toLocaleString('en-US')}
      />
    </Card>
  )
}
