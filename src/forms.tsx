'use client'

import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react'
import { cn } from './tokens.js'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Label,
} from './ui.js'

export interface SettingRowProps {
  label: string
  htmlFor: string
  description?: ReactNode
  children: ReactNode
}

export function SettingRow({ label, htmlFor, description, children }: SettingRowProps) {
  return (
    <div data-slot="setting-row" className="aui-setting">
      <div>
        <Label htmlFor={htmlFor} className="block text-sm leading-5">
          {label}
        </Label>
        {description && (
          <div
            id={htmlFor + '-description'}
            className="mt-0.5 text-[0.8125rem] leading-[1.125rem] text-ds-muted"
          >
            {description}
          </div>
        )}
      </div>
      <div className="flex max-w-full items-center">{children}</div>
    </div>
  )
}

export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(
        'block min-h-9 w-full resize-y rounded-ds-sm border border-ds-line-strong bg-ds-card px-3 py-2 text-sm font-normal text-ds-foreground placeholder:text-ds-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50 aria-invalid:border-ds-danger',
        className
      )}
      {...props}
    />
  )
}

export interface RadioGroupProps {
  legend: ReactNode
  name: string
  options: readonly {
    value: string
    label: string
    description?: ReactNode
    disabled?: boolean
  }[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  required?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export function RadioGroup({
  legend,
  name,
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  required,
  'aria-invalid': invalid,
  'aria-describedby': description,
}: RadioGroupProps) {
  const groupId = useId()
  return (
    <fieldset
      data-slot="radio-group"
      className="aui-radio-group"
      disabled={disabled}
      aria-invalid={invalid}
      aria-describedby={description}
    >
      <legend className="mb-1.5 text-[0.8125rem] leading-[1.125rem] font-medium text-ds-foreground">
        {legend}
      </legend>
      {options.map((option, index) => {
        const id = groupId + '-' + index
        return (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              disabled={option.disabled}
              required={required}
              aria-labelledby={id}
              aria-describedby={option.description ? id + '-description' : undefined}
              {...(value === undefined
                ? { defaultChecked: option.value === defaultValue }
                : { checked: option.value === value })}
              onChange={() => onValueChange?.(option.value)}
            />
            <span>
              <span id={id}>{option.label}</span>
              {option.description && (
                <span
                  id={id + '-description'}
                  className="block text-[0.8125rem] leading-[1.125rem] text-ds-muted"
                >
                  {option.description}
                </span>
              )}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}

export interface UnsavedChangesHandle {
  /** Use for routes opened programmatically, including in-app back buttons. */
  requestLeave: (navigate: () => void) => void
}

export interface UnsavedChangesProps {
  /** Pass only changed fields. Clear these after a successful save or discard. */
  changes: readonly { label: string; before: string; after: string }[]
  onSave: () => void | Promise<void>
  onDiscard: () => void
  /** Resume same-origin links with the app router after the user confirms. */
  onNavigate?: (href: string) => void
  /** Supply the leave warning and optionally replace its controls. */
  leaveDialog?: { title?: string; description: string; stayLabel?: string; leaveLabel?: string }
  reviewLabel?: string
  defaultOpen?: boolean
  ref?: Ref<UnsavedChangesHandle>
}

function ChangeList({ changes }: Pick<UnsavedChangesProps, 'changes'>) {
  return (
    <table className="aui-change-list" aria-label="Changes">
      <thead>
        <tr>
          <th scope="col">Setting</th>
          <th scope="col">Before</th>
          <th scope="col">After</th>
        </tr>
      </thead>
      <tbody>
        {changes.map(({ label, before, after }) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>
              <span aria-hidden="true">Before</span>
              {before || '–'}
            </td>
            <td>
              <span aria-hidden="true">After</span>
              {after || '–'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

type LeaveRequest = { leave: () => void; multiple: boolean }
type EditedForm = {
  busy: boolean
  ask: (request: LeaveRequest) => void
  onDiscard: () => void
  onNavigate: UnsavedChangesProps['onNavigate']
}

// A route change affects every edited form, even when a clean form's handle requests it.
const editedForms = new Set<EditedForm>()

function requestLeave(leave: () => void) {
  const forms = [...editedForms]
  if (!forms.length) return leave()
  if (forms.some((form) => form.busy)) return
  forms[0].ask({ leave, multiple: forms.length > 1 })
}

function onLink(event: MouseEvent) {
  if (
    !editedForms.size ||
    !event.cancelable ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (
    !(link instanceof HTMLAnchorElement) ||
    link.hasAttribute('download') ||
    (link.target && link.target !== '_self')
  )
    return
  if (link.origin !== location.origin || !['http:', 'https:'].includes(link.protocol)) return
  if (
    link.pathname === location.pathname &&
    link.search === location.search &&
    link.href.includes('#')
  )
    return
  const href = link.href
  const route = link.pathname + link.search + link.hash
  const navigate = [...editedForms].find((form) => form.onNavigate)?.onNavigate
  event.preventDefault()
  event.stopPropagation()
  requestLeave(() => {
    if (navigate) navigate(route.startsWith('//') ? href : route)
    else location.assign(href)
  })
}

type HistoryNavigation = EventTarget & {
  traverseTo(key: string): { committed: Promise<unknown>; finished: Promise<unknown> }
}

function onTraverse(event: Event) {
  if (!editedForms.size || !event.cancelable || event.defaultPrevented) return
  const { navigationType, destination, hashChange } = event as Event & {
    navigationType: string
    destination: { sameDocument: boolean; key: string }
    hashChange: boolean
  }
  if (navigationType !== 'traverse' || !destination.sameDocument || !destination.key || hashChange)
    return
  const navigation = event.currentTarget as HistoryNavigation
  event.preventDefault()
  requestLeave(() => {
    const { committed, finished } = navigation.traverseTo(destination.key)
    // Another listener or a later traversal can cancel either stage.
    void Promise.all([committed, finished]).catch(() => {})
  })
}

function beforeUnload(event: BeforeUnloadEvent) {
  if (!editedForms.size) return
  event.preventDefault()
  event.returnValue = true
}

function registerForm(form: EditedForm) {
  const navigation = (window as Window & { navigation?: HistoryNavigation }).navigation
  if (!editedForms.size) {
    navigation?.addEventListener('navigate', onTraverse)
    window.addEventListener('beforeunload', beforeUnload)
    document.addEventListener('click', onLink, true)
  }
  editedForms.add(form)
  return () => {
    editedForms.delete(form)
    if (editedForms.size) return
    navigation?.removeEventListener('navigate', onTraverse)
    window.removeEventListener('beforeunload', beforeUnload)
    document.removeEventListener('click', onLink, true)
  }
}

export function UnsavedChanges({
  changes,
  onSave,
  onDiscard,
  onNavigate,
  leaveDialog,
  reviewLabel = 'Review changes',
  defaultOpen,
  ref,
}: UnsavedChangesProps) {
  const dirty = changes.length > 0
  const [dialog, setDialog] = useState<'review' | LeaveRequest | null>(
    defaultOpen && dirty ? 'review' : null
  )
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const leaveTitle = useRef<HTMLHeadingElement>(null)
  const leaveFrom = useRef<HTMLElement | null>(null)
  useImperativeHandle(ref, () => ({ requestLeave }), [])

  useLayoutEffect(() => {
    if (!dirty) return
    return registerForm({
      busy: dialog !== null,
      onDiscard,
      onNavigate,
      ask(request) {
        leaveFrom.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null
        setDialog(request)
      },
    })
  }, [dirty, dialog, onDiscard, onNavigate])

  function close() {
    setDialog(null)
    setFailed(false)
  }

  async function apply() {
    if (saving || !dirty) return
    setSaving(true)
    setFailed(false)
    try {
      await onSave()
      close()
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  function discardAndLeave() {
    if (!dialog || dialog === 'review') return
    // Disarm every guard before the router or browser resumes this single navigation.
    const leaving = [...editedForms]
    editedForms.clear()
    for (const form of leaving) form.onDiscard()
    close()
    dialog.leave()
  }

  const review = dialog === 'review'
  return (
    <div
      data-slot="unsaved-changes"
      className="aui-change-actions"
      role="group"
      aria-label="Changes"
      tabIndex={-1}
    >
      <Button
        size="sm"
        disabled={!dirty || saving}
        onClick={(event) => {
          event.currentTarget.parentElement?.focus()
          onDiscard()
        }}
      >
        Discard
      </Button>
      <Button
        ref={trigger}
        size="sm"
        variant={reviewLabel === 'Save' ? 'primary' : 'secondary'}
        disabled={!dirty || saving}
        onClick={() => setDialog('review')}
      >
        {reviewLabel}
      </Button>
      <Dialog
        open={dirty && dialog !== null}
        onOpenChange={(open) => {
          if (!open && !saving) close()
        }}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            // Enter on a manual tab can also click a newly focused button.
            if (!review && leaveDialog && leaveTitle.current) {
              event.preventDefault()
              leaveTitle.current.focus()
            }
          }}
          className={review ? 'aui-review max-w-[35rem]' : 'max-w-[30rem]'}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const button = trigger.current
            const origin = leaveFrom.current ?? (button?.disabled ? button.parentElement : button)
            if (origin?.isConnected) origin.focus()
            leaveFrom.current = null
          }}
        >
          <DialogHeader className="gap-2.5 pb-2.5">
            <DialogTitle
              ref={leaveTitle}
              tabIndex={!review && leaveDialog ? -1 : undefined}
              className="pr-5"
            >
              {review ? 'Apply these changes?' : (leaveDialog?.title ?? 'Leave without saving?')}
            </DialogTitle>
            <DialogDescription>
              {review
                ? 'Only the changes below are applied. If you edit again, review again.'
                : dialog?.multiple
                  ? 'All unsaved changes on this page will be discarded.'
                  : (leaveDialog?.description ?? 'Your changes on this page are not saved.')}
            </DialogDescription>
          </DialogHeader>
          {review && <ChangeList changes={changes} />}
          {failed && (
            <p role="alert" className="text-sm text-ds-danger">
              Could not apply changes. Try again.
            </p>
          )}
          <DialogFooter>
            <Button size="sm" disabled={saving} onClick={close}>
              {review ? 'Cancel' : (leaveDialog?.stayLabel ?? (leaveDialog ? 'Stay here' : 'Stay'))}
            </Button>
            {review ? (
              <Button size="sm" variant="primary" disabled={saving} onClick={apply}>
                {saving ? 'Applying…' : 'Apply changes'}
              </Button>
            ) : (
              <Button size="sm" variant="primary" onClick={discardAndLeave}>
                {leaveDialog?.leaveLabel ?? 'Leave'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const copyFailed = (
  <p role="alert" className="text-sm text-ds-danger">
    Copy failed. Select the text to copy it.
  </p>
)

function CopyButton({
  text,
  label,
  onCopied,
  onFailed,
}: {
  text: string
  label: string
  onCopied?: () => void
  /** Shows the failure elsewhere. Without it the message stands beside the button. */
  onFailed?: (failed: boolean) => void
}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (status !== 'copied') return
    const timer = window.setTimeout(() => setStatus('idle'), 2000)
    return () => window.clearTimeout(timer)
  }, [status])
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
      onCopied?.()
      onFailed?.(false)
    } catch {
      setStatus('failed')
      onFailed?.(true)
    }
  }
  return (
    <>
      {status === 'failed' && !onFailed && copyFailed}
      <Button size="sm" onClick={copy} aria-live="polite" autoFocus={!!onCopied}>
        {status === 'copied' ? 'Copied' : label}
      </Button>
    </>
  )
}

function Code({ code }: { code: string }) {
  return (
    <pre className="aui-code">
      <code>{code}</code>
    </pre>
  )
}

export function CodeBlock({ code, label }: { code: string; label?: ReactNode }) {
  return (
    <div data-slot="code-block" className="grid min-w-0 gap-3.5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {label && <span className="mr-auto text-[0.8125rem] text-ds-muted">{label}</span>}
        <CopyButton key={code} text={code} label="Copy" />
      </div>
      <Code code={code} />
    </div>
  )
}

export interface SecretOnceProps {
  /** Obtain the key on the client after opening the dialog. */
  reveal: () => string | Promise<string>
  label?: string
  defaultOpen?: boolean
  onDismiss?: () => void
}

export function SecretOnce({
  reveal,
  label = 'Show key',
  defaultOpen = false,
  onDismiss,
}: SecretOnceProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [dismissed, setDismissed] = useState(false)
  const [key, setKey] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const pending = useRef<Promise<string> | null>(null)

  useEffect(() => {
    if (!open || key !== null || pending.current) return
    const request = Promise.resolve()
      .then(reveal)
      .catch(() => '')
    pending.current = request
    request.then((value) => {
      if (pending.current !== request) return
      pending.current = null
      setKey(value)
    })
  }, [open, key, reveal])

  function dismiss() {
    pending.current = null
    setKey(null)
    setOpen(false)
    if (key) setDismissed(true)
    setConfirming(false)
    setFailed(false)
    onDismiss?.()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          if (!dismissed) setOpen(true)
        } else if (key && !copied) {
          setConfirming(!confirming)
          setFailed(false)
        } else {
          dismiss()
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" aria-disabled={dismissed}>
          {dismissed ? 'Key hidden' : label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[30rem]">
        <DialogHeader className="gap-2.5 pb-2.5">
          <DialogTitle className="pr-5">
            {confirming ? 'Close without copying?' : 'Copy the key now'}
          </DialogTitle>
          <DialogDescription>
            It is not shown again. If you lose it, revoke it and make a new one.
          </DialogDescription>
        </DialogHeader>
        {confirming ? (
          <DialogFooter>
            <Button size="sm" autoFocus onClick={() => setConfirming(false)}>
              Keep open
            </Button>
            <Button size="sm" variant="primary" onClick={dismiss}>
              Close without copying
            </Button>
          </DialogFooter>
        ) : (
          <>
            {key === null ? (
              <p role="status">Loading key…</p>
            ) : key ? (
              <Code code={key} />
            ) : (
              <p role="alert">Could not load the key.</p>
            )}
            {key && failed ? <div className="mt-2">{copyFailed}</div> : null}
            <DialogFooter>
              {key === '' && (
                <Button size="sm" autoFocus onClick={() => setKey(null)}>
                  Try again
                </Button>
              )}
              {key && (
                <CopyButton
                  text={key}
                  label="Copy key"
                  onCopied={() => setCopied(true)}
                  onFailed={setFailed}
                />
              )}
              <Button size="sm" variant="primary" onClick={dismiss}>
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
