import { useState } from 'react'
import {
  Button,
  Input,
  ListControls,
  SelectField,
  SidePanel,
  UnsavedChanges,
} from '@archwayai/ui/ui'

function StatusField() {
  return (
    <SelectField
      aria-label="Order status"
      defaultValue="draft"
      options={[
        { label: 'Draft', value: 'draft' },
        { label: 'Paid', value: 'paid' },
      ]}
    />
  )
}

export function PanelCases() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [title, setTitle] = useState('Loading')
  const [note, setNote] = useState('')
  return (
    <>
      <ListControls
        label="Find orders"
        query={query}
        onSearch={(value) => {
          setQuery(value)
          if (value === 'close') setOpen(false)
          // Resolve the pending title while the person is typing in the list.
          void Promise.resolve('Order 1284').then(setTitle)
        }}
        filters={<StatusField />}
      />
      <Button className="my-2" onClick={() => setOpen(true)}>
        Open order
      </Button>
      <a href="/orders/new">New order</a>
      {open && (
        <SidePanel title={title} subtitle="Purchased yesterday" onClose={() => setOpen(false)}>
          <StatusField />
          <Input type="file" aria-label="Attachment" />
          <Input aria-label="Note" value={note} onChange={(event) => setNote(event.target.value)} />
          <UnsavedChanges
            changes={note ? [{ label: 'Note', before: '', after: note }] : []}
            onSave={() => setNote('')}
            onDiscard={() => setNote('')}
          />
          <a href="/orders">All orders</a>
        </SidePanel>
      )}
    </>
  )
}
