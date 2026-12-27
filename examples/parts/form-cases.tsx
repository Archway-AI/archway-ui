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
  const [multi] = useState(() => new URLSearchParams(location.search).has('multi'))
  const [draft, setDraft] = useState('')
  const [second, setSecond] = useState('')
  const [tab, setTab] = useState('note')
  const guard = useRef<UnsavedChangesHandle>(null)
  const navigate = (href: string) => history.pushState(null, '', href)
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
      <a href="#section">Jump to details</a>
      <h2 id="section">Details</h2>
      <UnsavedChanges
        ref={guard}
        changes={draft ? [{ label: 'Note', before: '', after: draft }] : []}
        onSave={() => setDraft('')}
        onDiscard={() => setDraft('')}
        onNavigate={navigate}
        leaveDialog={{ description: 'Your note will be lost.' }}
      />
      {multi && (
        <>
          <Input aria-label="Details" value={second} onChange={(e) => setSecond(e.target.value)} />
          <UnsavedChanges
            changes={second ? [{ label: 'Details', before: '', after: second }] : []}
            onSave={() => setSecond('')}
            onDiscard={() => setSecond('')}
            onNavigate={navigate}
            leaveDialog={{ description: 'Your details will be lost.' }}
          />
        </>
      )}
    </main>
  )
}
