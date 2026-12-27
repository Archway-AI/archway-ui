import { useState } from 'react'
import {
  ReorderableList,
  RangePlot,
  DevicePreview,
  Disclosure,
  Input,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  SidePanel,
  ToastProvider,
  useToast,
} from '@archwayai/ui/ui'

function UndoExample() {
  const show = useToast()
  const [archived, setArchived] = useState(false)
  const [undos, setUndos] = useState(0)
  return (
    <>
      <Button
        variant="primary"
        onClick={() => {
          setArchived(true)
          show({
            title: 'Order archived',
            actionLabel: 'Undo',
            onAction: () => {
              setArchived(false)
              setUndos((n) => n + 1)
            },
          })
        }}
      >
        {archived ? 'Archived' : 'Archive'}
      </Button>
      {undos > 0 && <span>Restored {undos}</span>}
    </>
  )
}

function RemovedRowExample() {
  const show = useToast()
  const [removed, setRemoved] = useState(false)
  return (
    <main>
      {!removed && (
        <Button
          onClick={() => {
            setRemoved(true)
            show({
              title: 'Order archived',
              actionLabel: 'Undo',
              onAction: () => show({ title: 'Order restored' }),
            })
          }}
        >
          Archive row
        </Button>
      )}
    </main>
  )
}

function ModalExample() {
  const [open, setOpen] = useState(false)
  return (
    <main>
      <Button onClick={() => setOpen(true)}>Open panel</Button>
      {open && (
        <SidePanel title="Orders" onClose={() => setOpen(false)}>
          <UndoExample />
        </SidePanel>
      )}
      <Dialog>
        <DialogTrigger asChild>
          <Button>Open dialog</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Orders</DialogTitle>
          <DialogDescription>Archive an order or close this window.</DialogDescription>
          <UndoExample />
        </DialogContent>
      </Dialog>
    </main>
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
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="submit">Save address</Button>
        <Button type="button" onClick={() => setInvalid(true)}>
          Check street
        </Button>
      </div>
    </form>
  )
}

function MenuExample() {
  const [items, setItems] = useState(['Home', 'Products', 'Contact'])
  return (
    <ReorderableList
      label="Menu"
      items={items}
      getId={(item) => item}
      getLabel={(item) => item}
      onReorder={setItems}
    />
  )
}

export function ExtraCases() {
  if (new URLSearchParams(location.search).has('removed-row'))
    return (
      <ToastProvider>
        <RemovedRowExample />
      </ToastProvider>
    )
  if (new URLSearchParams(location.search).has('modal'))
    return (
      <ToastProvider>
        <ModalExample />
      </ToastProvider>
    )
  return (
    <ToastProvider>
      <main className="grid min-w-0 gap-5 p-4 pb-24">
        <AddressExample />
        <MenuExample />
        <div className="flex flex-wrap gap-4">
          <RangePlot low={-2} middle={1} high={4} formatValue={(n) => n + '%'} />
          <RangePlot low={0} middle={0} high={0} />
        </div>
        <DevicePreview
          title="Shop preview"
          srcDoc={`<!doctype html><html lang="en">
          <style>
            body { color-scheme: light dark; font: menu; margin: 2rem }
            main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem }
            @media (max-width: 600px) { main { grid-template-columns: 1fr } }
          </style>
          <h1>New arrivals</h1><main><article>Notebook</article><article>Sketchbook</article><article>Pen</article></main></html>`}
        />
        <div className="fixed bottom-4 right-4">
          <UndoExample />
        </div>
      </main>
    </ToastProvider>
  )
}
