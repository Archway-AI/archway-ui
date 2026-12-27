import { useState } from 'react'
import { Disclosure, Input, Button, ToastProvider, useToast } from '@archwayai/ui/ui'

function UndoExample() {
  const show = useToast()
  const [archived, setArchived] = useState(false)
  return (
    <Button
      variant="primary"

      onClick={() => {
        setArchived(true)
        show({ title: 'Order archived', actionLabel: 'Undo', onAction: () => setArchived(false) })
      }}
    >
      {archived ? 'Archived' : 'Archive'}
    </Button>
  )
}

function AddressExample() {
  const [invalid, setInvalid] = useState(false)
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Disclosure summary="Delivery address" openOnError>
        <Input
          aria-label="Street"
          required
          aria-invalid={invalid}
          onChange={() => setInvalid(false)}
        />
        {invalid && <p>Check this street.</p>}
      </Disclosure>
      <Button type="submit">Save address</Button>
      <Button type="button" onClick={() => setInvalid(true)}>
        Check street
      </Button>
    </form>
  )
}

export function ExtraCases() {
  return (
    <ToastProvider>
      <main className="grid min-w-0 gap-5 p-4 pb-24">
        <AddressExample />
        <div className="fixed bottom-4 right-4">
          <UndoExample />
        </div>
      </main>
    </ToastProvider>
  )
}
