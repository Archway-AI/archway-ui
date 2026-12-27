import { useRef, useState } from 'react'
import {
  SecretOnce,
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  UnsavedChanges,
  type UnsavedChangesHandle,
} from '@archwayai/ui/ui'

export function FormCases() {
  const attempts = useRef(0)
  return (
    <SecretOnce
      reveal={async () => {
        if (++attempts.current === 1) throw new Error('Example load failed')
        return 'example-key'
      }}
    />
  )
}

export function GuardCases() {
  const [draft, setDraft] = useState('')
  const [tab, setTab] = useState('note')
  const guard = useRef<UnsavedChangesHandle>(null)
  return (
    <main className="grid gap-4 p-4">
      <Tabs
        value={tab}
        activationMode="manual"
        onValueChange={(value) => guard.current?.requestLeave(() => setTab(value))}
      >
        <TabsList aria-label="View">
          <TabsTrigger value="note">Note</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
      </Tabs>
      <Input aria-label="Draft" value={draft} onChange={(e) => setDraft(e.target.value)} />
      <a href="/records?view=list#latest">All records</a>
      <UnsavedChanges
        ref={guard}
        changes={draft ? [{ label: 'Note', before: '', after: draft }] : []}
        onSave={() => setDraft('')}
        onDiscard={() => setDraft('')}
        onNavigate={(href) => history.pushState(null, '', href)}
        leaveDialog={{ description: 'Your note will be lost.' }}
      />
    </main>
  )
}
