import { useState, type ReactNode } from 'react'
import { Package } from 'lucide-react'
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CodeBlock,
  Input,
  Label,
  RadioGroup,
  SecretOnce,
  SelectField,
  SettingRow,
  Switch,
  Textarea,
  UnsavedChanges,
} from '@archwayai/ui/ui'

type RenderPage = (body: ReactNode, actions: ReactNode) => ReactNode

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="min-w-0">
      <CardHeader className="border-b border-ds-line px-4 py-3">
        <CardTitle className="text-sm font-medium tracking-normal">{title}</CardTitle>
      </CardHeader>
      {children}
    </Card>
  )
}

export function SettingExample() {
  return (
    <Card className="max-w-[48.25rem]">
      <SettingRow
        label="Order now"
        htmlFor="order"
        description="Customers can bring the next order forward"
      >
        <Switch id="order" aria-describedby="order-description" defaultChecked />
      </SettingRow>
      <SettingRow label="Change how often" htmlFor="frequency" description="Weeks and months">
        <Switch id="frequency" aria-describedby="frequency-description" defaultChecked />
      </SettingRow>
      <SettingRow label="Change the address" htmlFor="address">
        <Switch id="address" />
      </SettingRow>
    </Card>
  )
}

interface Setting {
  id: string
  label: string
  description?: string
  options?: string[]
  initial?: string
}

const groups: { title: string; rows: Setting[] }[] = [
  {
    title: 'Deliveries',
    rows: [
      {
        id: 'order',
        label: 'Order now',
        description: 'Customers can bring the next order forward',
      },
      { id: 'skip', label: 'Skip the next delivery', description: 'No limit on skips in a row' },
      {
        id: 'date',
        label: 'Change the date',
        options: ['1 month', '2 months', '3 months'],
        initial: '2 months',
      },
      { id: 'frequency', label: 'Change how often', description: 'Weeks and months' },
      {
        id: 'lock',
        label: 'Lock changes before a charge',
        options: ['12 hours', '24 hours', '48 hours'],
        initial: '24 hours',
      },
    ],
  },
  {
    title: 'Items and address',
    rows: [
      { id: 'swap', label: 'Swap products' },
      { id: 'quantity', label: 'Change quantity', description: 'Up to 6 of each item' },
      { id: 'discount', label: 'Enter a discount code' },
      { id: 'address', label: 'Change the address' },
    ],
  },
  {
    title: 'Pause and cancel',
    rows: [
      { id: 'pause', label: 'Pause', description: '1, 2 or 3 months' },
      { id: 'cancel', label: 'Cancel online', description: 'After your cancel offers' },
      {
        id: 'regions',
        label: 'One-click cancel where the law asks for it',
        initial: 'California, United Kingdom, Germany, France',
      },
      { id: 'restart', label: 'Restart a canceled plan' },
      {
        id: 'expires',
        label: 'Sign-in links work for',
        options: ['15 minutes', '30 minutes', '1 hour'],
        initial: '15 minutes',
      },
    ],
  },
]
const settings = groups.flatMap((group) => group.rows)
const initialSettings = Object.fromEntries(settings.map((row) => [row.id, row.initial ?? 'On']))

function AccountSetting({
  row,
  value,
  change,
}: {
  row: Setting
  value: string
  change: (next: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const { id, label, options } = row
  if (id === 'regions') {
    return (
      <SettingRow label={label} htmlFor={id} description={editing ? undefined : value}>
        {editing ? (
          <div className="grid gap-2">
            <Textarea id={id} value={value} onChange={(event) => change(event.target.value)} />
            <Button size="sm" onClick={() => setEditing(false)}>
              Done
            </Button>
          </div>
        ) : (
          <Button id={id} size="sm" onClick={() => setEditing(true)}>
            Edit
          </Button>
        )}
      </SettingRow>
    )
  }
  const description = id === 'date' ? 'Up to ' + value + ' ahead' : row.description
  return (
    <SettingRow label={label} htmlFor={id} description={description}>
      {options ? (
        <SelectField
          id={id}
          options={options.map((text) => ({ value: text, label: text }))}
          value={value}
          onValueChange={change}
          triggerClassName="h-auto min-h-8 border-ds-edge text-[0.8125rem] font-medium"
        />
      ) : (
        <Switch
          id={id}
          aria-describedby={description ? id + '-description' : undefined}
          checked={value === 'On'}
          onCheckedChange={(on) => change(on ? 'On' : 'Off')}
        />
      )}
    </SettingRow>
  )
}

function PhonePreview({ settings }: { settings: Record<string, string> }) {
  const [message, setMessage] = useState('')
  return (
    <Section title="On a phone">
      <div className="grid gap-3.5 p-4 text-sm">
        <p className="font-medium">Next box, 22 January</p>
        <div className="flex items-center gap-2.5">
          <Package
            aria-hidden
            size={32}
            className="rounded-ds-sm bg-ds-subtle p-1.5 text-ds-muted"
          />
          <div>
            <p className="font-medium">Studio box</p>
            <p className="text-[0.8125rem] text-ds-muted">Monthly, $48.00</p>
          </div>
        </div>
        {settings.order === 'On' && (
          <Button
            variant="primary"
            className="h-10"
            onClick={() => setMessage('Order the next box today?')}
          >
            Order now
          </Button>
        )}
        <div className="flex flex-wrap gap-3">
          {settings.skip === 'On' && (
            <Button size="sm" onClick={() => setMessage('Skip the January box?')}>
              Skip
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => setMessage('Choose a date up to ' + settings.date + ' ahead.')}
          >
            Change date
          </Button>
          {settings.pause === 'On' && (
            <Button size="sm" onClick={() => setMessage('Pause for 1, 2 or 3 months?')}>
              Pause
            </Button>
          )}
        </div>
        {settings.cancel === 'On' && (
          <Button
            size="sm"
            variant="ghost"
            className="h-auto justify-self-start px-0 font-normal"
            onClick={() => setMessage('Cancel this subscription?')}
          >
            Cancel subscription
          </Button>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </Section>
  )
}

export function SettingsExample({ render }: { render: RenderPage }) {
  const [saved, setSaved] = useState<Record<string, string>>({
    ...initialSettings,
    lock: '12 hours',
  })
  const [draft, setDraft] = useState(initialSettings)
  const changes = settings
    .filter(({ id }) => saved[id] !== draft[id])
    .map(({ id, label }) => ({ label, before: saved[id], after: draft[id] }))
  return render(
    <div className="grid min-w-0 items-start gap-5 [overflow-wrap:anywhere] xl:grid-cols-[minmax(0,1fr)_22.5rem]">
      <div className="grid min-w-0 gap-5">
        {groups.map((group) => (
          <Section key={group.title} title={group.title}>
            {group.rows.map((row) => (
              <AccountSetting
                key={row.id}
                row={row}
                value={draft[row.id]}
                change={(value) => setDraft({ ...draft, [row.id]: value })}
              />
            ))}
          </Section>
        ))}
      </div>
      <PhonePreview settings={draft} />
    </div>,
    <UnsavedChanges
      reviewLabel="Save"
      changes={changes}
      onDiscard={() => setDraft(saved)}
      onSave={() => setSaved(draft)}
    />
  )
}

export function ChangesExample({
  render,
  review,
  fail,
}: {
  render: RenderPage
  review?: boolean
  fail?: boolean
}) {
  const [saved, setSaved] = useState({ first: '8 h', solved: '5 days', holiday: '' })
  const [draft, setDraft] = useState({ first: '4 h', solved: '4 days', holiday: '28 Dec' })
  const changes = [
    { label: 'Europe, first reply', before: saved.first, after: draft.first },
    { label: 'Europe, solved', before: saved.solved, after: draft.solved },
    { label: 'Holiday added', before: saved.holiday, after: draft.holiday },
  ].filter(({ before, after }) => before !== after)

  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 150))
    if (fail) throw new Error('Save failed')
    setSaved(draft)
  }

  return render(
    <>
      <Section title="Targets">
        <SettingRow label="Europe, first reply" htmlFor="first-reply">
          <Input
            id="first-reply"
            className="max-w-40"
            value={draft.first}
            onChange={(event) => setDraft({ ...draft, first: event.target.value })}
          />
        </SettingRow>
        <SettingRow label="Europe, solved" htmlFor="solved">
          <Input
            id="solved"
            className="max-w-40"
            value={draft.solved}
            onChange={(event) => setDraft({ ...draft, solved: event.target.value })}
          />
        </SettingRow>
        <SettingRow label="Holiday added" htmlFor="holiday">
          <Textarea
            id="holiday"
            rows={2}
            className="max-w-40"
            value={draft.holiday}
            onChange={(event) => setDraft({ ...draft, holiday: event.target.value })}
          />
        </SettingRow>
      </Section>
      <a href="/inbox" className="mt-4 inline-block text-sm underline">
        Back to inbox
      </a>
    </>,
    <UnsavedChanges
      changes={changes}
      defaultOpen={review}
      onSave={save}
      onDiscard={() => setDraft(saved)}
    />
  )
}

export function FieldsExample() {
  return (
    <Card className="grid max-w-[37.5rem] gap-2.5 p-6 [overflow-wrap:anywhere]">
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="recipient">To</Label>
          <Input type="email" id="recipient" defaultValue="eve@example.com" />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" defaultValue="Eve Hart" />
        </div>
      </div>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor="subject">Subject</Label>
        <Input id="subject" defaultValue="Your mug swap" />
      </div>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor="message">Message</Label>
        <Textarea
          id="message"
          rows={4}
          defaultValue="Hi Eve, the moss bowl is in stock. Shall we send it today?"
        />
      </div>
    </Card>
  )
}

export function RadioExample() {
  return (
    <div className="grid max-w-[40rem] gap-5">
      <Card className="p-4">
        <RadioGroup
          legend="What happened?"
          name="reason"
          defaultValue="damaged"
          options={[
            { label: 'Arrived damaged', value: 'damaged' },
            { label: 'Missing parts or pieces', value: 'missing' },
            { label: 'Received wrong item', value: 'wrong' },
            { label: 'Something else', value: 'other' },
          ]}
        />
      </Card>
      <RadioGroup
        legend="How should we fix it?"
        name="solution"
        defaultValue="credit"
        options={[
          {
            label: 'Store credit, $184.00',
            value: 'credit',
            description: 'Added at once. Keep the bowls.',
          },
          { label: 'Free exchange', value: 'exchange', description: 'No restocking fee' },
          {
            label: 'Refund to your card, $184.00',
            value: 'refund',
            description: 'Our team checks it first',
          },
        ]}
      />
    </div>
  )
}

export function CodeExample({ revealed = false }: { revealed?: boolean }) {
  return (
    <div className="grid max-w-[47.5rem] gap-5">
      <CodeBlock
        label="Add to your project settings"
        code={JSON.stringify(
          { sources: { catalog: { command: 'catalog', args: ['--read-only'] } } },
          null,
          2
        )}
      />
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <CardTitle className="text-sm">Warehouse key</CardTitle>
        <SecretOnce reveal={() => 'example_8F3d6a9c42b7'} defaultOpen={revealed} />
      </Card>
    </div>
  )
}
