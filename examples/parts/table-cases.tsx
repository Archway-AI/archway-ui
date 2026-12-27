import { useRef, useState } from 'react'
import { DecisionCard } from '@archwayai/ui/decision'
import { Button, DataTable, EditableCell, EmptyState, ReorderableList } from '@archwayai/ui/ui'

const records = ['Maya', 'Ruth', 'Eve']
const compare = (a: string, b: string) => a.localeCompare(b)

const groups = [
  { name: 'Online', units: 12 },
  { name: 'In store', units: 8 },
]

function EditExample() {
  const [items, setItems] = useState(['Print', 'Pack'])
  const [saves, setSaves] = useState(0)
  const finish = useRef<() => void>(null)
  return (
    <>
      <DataTable
        label="Tasks"
        rows={items}
        rowId={String}
        columns={[
          { id: 'task', label: 'Task', cell: String },
          {
            id: 'detail',
            label: 'Instruction',
            phone: 'extra',
            cell: (name) => (
              <EditableCell
                label="Note"
                value={name}
                onSave={async () => {
                  setSaves((count) => count + 1)
                  await new Promise<void>((resolve) => {
                    finish.current = resolve
                  })
                  setItems(items.filter((item) => item !== name))
                }}
              />
            ),
          },
          {
            id: 'alias',
            label: 'Alias',
            phone: 'extra',
            cell: () => (
              <EditableCell
                label="Alias"
                value=""
                labels={{
                  edit: 'Change',
                  save: 'Apply',
                  cancel: 'Keep',
                  error: 'Try another name.',
                }}
                onSave={() => Promise.reject()}
              />
            ),
          },
        ]}
      />
      <p>Save requests {saves}</p>
      <Button onClick={() => finish.current?.()}>Finish saving</Button>
    </>
  )
}

function SlowSaveExample() {
  const [items, setItems] = useState(['Print', 'Pack'])
  const [pending, setPending] = useState<string[] | null>(null)
  return (
    <>
      <ReorderableList
        label="Tasks"
        items={items}
        getId={(item) => item}
        getLabel={(item) => item}
        onReorder={setPending}
      />
      <Button
        aria-disabled={!pending}
        onClick={() => {
          if (!pending) return
          setItems(pending)
          setPending(null)
        }}
      >
        Finish saving
      </Button>
    </>
  )
}

export function TableCases() {
  const params = new URLSearchParams(location.search)
  if (params.has('slow')) return <SlowSaveExample />
  return params.has('editing') ? <EditExample /> : <OrdersExample />
}

function OrdersExample() {
  const keys = new URLSearchParams(location.search).has('keys')
  const [note, setNote] = useState('Draft')
  const [loading, setLoading] = useState(false)
  const [limit, setLimit] = useState(2)
  const [rows, setRows] = useState(records)
  return (
    <>
      <DataTable
        label="Notes"
        rows={['Today']}
        rowId={String}
        initialSort={{ id: 'date', direction: 'descending' }}
        onSort={() => {}}
        columns={[
          { id: 'date', label: 'Date', cell: String, sort: compare },
          {
            id: 'note',
            label: 'Note',
            phone: 'extra',
            cell: () => (
              <EditableCell
                label="Note"
                value={note}
                onSave={(value) => {
                  if (!value) throw new Error('Enter a note')
                  setNote(value)
                }}
              />
            ),
          },
        ]}
      />
      <Button className="my-2" onClick={() => setLoading(!loading)}>
        {loading ? 'Finish reload' : 'Start reload'}
      </Button>
      {keys && (
        <Button className="mb-2" onClick={() => setRows(rows.slice(1))} disabled={!rows.length}>
          Remove first customer
        </Button>
      )}
      <DataTable
        label="Customers"
        keyboardNavigation={keys}
        onOpen={keys ? setNote : undefined}
        loadingRows={limit}
        rowId={(name) => name}
        rows={loading ? [] : rows.slice(0, limit)}
        state={loading ? 'loading' : 'ready'}
        columns={[{ id: 'customer', label: 'Customer', cell: (name) => name, sort: compare }]}
        selectionActions={(chosen) => chosen.join(', ')}
        total={records.length}
        onShowMore={() => setLimit(records.length)}
        onSort={({ id, direction }) => {
          if (id !== 'customer') return
          const sorted = [...records].sort(compare)
          setRows(direction === 'ascending' ? sorted : sorted.reverse())
        }}
      />
      <DataTable
        label="Destinations"
        rows={[{ key: '83', name: 'Library' }]}
        rowId={(item) => item.key}
        rowHref={(item) => '/library/' + item.key}
        columns={[{ id: 'name', label: 'Name', cell: (item) => <strong>{item.name}</strong> }]}
      />
      <DataTable
        label="Sales"
        rowActions={(row) => (
          <>
            <Button size="sm" variant="ghost" onClick={() => setNote(row.name)}>
              Edit item
            </Button>
            <Button size="sm" onClick={() => setNote('Saved')}>
              Save copy
            </Button>
          </>
        )}
        rows={groups}
        rowId={(row) => row.name}
        columns={[
          { id: 'name', label: 'Channel', cell: (row) => row.name },
          { id: 'units', label: 'Units', align: 'right', phone: 'value', cell: (row) => row.units },
        ]}
        rowExpansion={(row) =>
          row.name === 'Online'
            ? { rows: [{ name: 'Search', units: 12 }] }
            : { content: <p>All items collected</p> }
        }
        totals={{ scope: 'page', cells: { units: 20 } }}
      />
      <EmptyState title="Nothing here" primaryLabel="Browse items" primaryHref="/items" />
      <DecisionCard
        headline="Review item"
        primaryLabel="Approve"
        trustLine="One update"
        detailsHref="/item"
      />
    </>
  )
}
