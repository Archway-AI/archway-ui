import { useState } from 'react'
import { Button, DataTable } from '@archwayai/ui/ui'

const records = ['Maya', 'Ruth', 'Eve']
const compare = (a: string, b: string) => a.localeCompare(b)

export function TableCases() {
  const [loading, setLoading] = useState(false)
  const [limit, setLimit] = useState(2)
  const [rows, setRows] = useState(records)
  return (
    <>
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
    </>
  )
}
