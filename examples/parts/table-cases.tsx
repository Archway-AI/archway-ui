import { useState } from 'react'
import { DecisionCard } from '@archwayai/ui/decision'
import { Button, DataTable, EditableCell, EmptyState } from '@archwayai/ui/ui'

const records = ['Maya', 'Ruth', 'Eve']
const compare = (a: string, b: string) => a.localeCompare(b)

export function TableCases() {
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
      <Button onClick={() => setLoading(!loading)}>
        {loading ? 'Finish reload' : 'Start reload'}
      </Button>
      <DataTable
        label="Customers"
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
