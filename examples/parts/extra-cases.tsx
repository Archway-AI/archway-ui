import { useState } from 'react'
import { Button, ToastProvider, useToast } from '@archwayai/ui/ui'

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

export function ExtraCases() {
  return (
    <ToastProvider>
      <main className="grid min-w-0 gap-5 p-4 pb-24">
        <div className="fixed bottom-4 right-4">
          <UndoExample />
        </div>
      </main>
    </ToastProvider>
  )
}
