'use client'

import {
  useCallback,
  useContext,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Dialog } from 'radix-ui'
import { ArrowLeft, ChevronDown, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { ToastAccess } from './toast-focus.js'
import { FrameContext } from './frame-page.js'
import { ArchwayMark } from './brand.js'

export interface SidePanelProps {
  readonly title: string
  /** A second line that describes the record without changing the panel's name. */
  readonly subtitle?: string
  /** Change this when opening a different record in the same panel. */
  readonly recordKey?: string | number
  readonly onClose: () => void
  readonly children: ReactNode
  readonly footer?: ReactNode
}

/** A route may mount this at any depth. Outside a frame it opens as a modal. */
export function SidePanel(props: SidePanelProps) {
  const slots = useContext(FrameContext)
  if (slots === undefined) return <PanelDialog {...props} />
  if (slots === null) return <></>
  return createPortal(<PanelDialog {...props} />, slots.frame)
}

// Multiple panels may share one app root. Leave body portals (including a
// select opened from the panel) to the dialog's own focus and aria handling.
const coveredRoots = new WeakMap<HTMLElement, number>()

function coverRoot(root: HTMLElement) {
  if (root.inert && !coveredRoots.has(root)) return
  coveredRoots.set(root, (coveredRoots.get(root) ?? 0) + 1)
  root.inert = true
  return () => {
    const remaining = (coveredRoots.get(root) ?? 1) - 1
    if (remaining) coveredRoots.set(root, remaining)
    else {
      coveredRoots.delete(root)
      root.inert = false
    }
  }
}

function PanelDialog({ title, subtitle, recordKey, onClose, children, footer }: SidePanelProps) {
  const id = useId()
  const panel = useRef<HTMLElement | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const [modal, setModal] = useState(false)
  // Keep the same fields (including file selections) across a change of layout.
  const [fields] = useState(() => {
    if (typeof document === 'undefined') return null
    const node = document.createElement('div')
    node.style.display = 'contents'
    return node
  })
  const background = useRef<HTMLElement | null>(null)
  const uncover = useRef<(() => void) | undefined>(undefined)
  const focusedField = useRef<HTMLElement | null>(null)
  const attach = useCallback(
    (node: HTMLElement | null) => {
      uncover.current?.()
      uncover.current = undefined
      if (node?.tagName === 'DIALOG') {
        background.current = node.parentElement?.closest<HTMLElement>('body > *') ?? null
      } else if (node && background.current && !background.current.contains(node)) {
        uncover.current = coverRoot(background.current)
      }
      panel.current = node
      if (!fields) return
      if (!node) {
        const active = document.activeElement
        focusedField.current =
          active instanceof HTMLElement && fields.contains(active) ? active : null
        return
      }
      if (fields.parentNode !== node) node.append(fields)
      // Reparenting detaches the input. Restore it before the dialog chooses its first button.
      focusedField.current?.focus({ preventScroll: true })
      focusedField.current = null
    },
    [fields]
  )

  useLayoutEffect(() => {
    const node = panel.current
    const active = document.activeElement
    if (node && active instanceof HTMLElement && !node.contains(active)) {
      opener.current = active
      node.querySelector('button')?.focus({ preventScroll: true })
    }
  }, [recordKey])

  useLayoutEffect(() => {
    const parent = panel.current!.parentElement!
    const fit = () => {
      const narrow =
        !parent.classList.contains('aui-frame') ||
        parent.clientWidth < 48 * parseFloat(getComputedStyle(document.documentElement).fontSize)
      setModal(narrow)
    }
    fit()
    const resize = new ResizeObserver(fit)
    resize.observe(parent)
    resize.observe(document.documentElement)
    return () => {
      resize.disconnect()
      if (!panel.current?.contains(document.activeElement)) return
      // Wait for the modal focus trap to release its controls.
      queueMicrotask(() => {
        if (
          !panel.current &&
          document.activeElement === document.body &&
          opener.current?.isConnected
        )
          opener.current.focus({ preventScroll: true })
      })
    }
  }, [])

  function escape(event: KeyboardEvent) {
    if (
      !modal &&
      event.key === 'Escape' &&
      !event.defaultPrevented &&
      !event.nativeEvent.isComposing &&
      event.keyCode !== 229
    ) {
      event.preventDefault()
      onClose()
    }
  }

  const titleLine = modal ? <Dialog.Title>{title}</Dialog.Title> : <h2 id={id}>{title}</h2>
  const subtitleId = subtitle ? id + '-subtitle' : undefined
  const heading = (
    <div className="aui-side-panel__heading">
      {subtitle ? (
        <div className="aui-side-panel__title">
          {titleLine}
          <p id={subtitleId}>{subtitle}</p>
        </div>
      ) : (
        titleLine
      )}
      <button type="button" onClick={onClose}>
        <X aria-hidden="true" />
        <span>
          <ArrowLeft aria-hidden="true" />
          Back
        </span>
        <span>Close</span>
      </button>
    </div>
  )

  return (
    <>
      {modal ? (
        <Dialog.Root
          open
          onOpenChange={(open) => {
            if (!open) onClose()
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content
              className="aui-side-panel"
              aria-modal="true"
              aria-describedby={subtitleId}
              ref={attach}
              onEscapeKeyDown={(event) => {
                // Bring focus back from the toast before the panel restores its opener.
                if (event.target instanceof Element && event.target.closest('.aui-toaster'))
                  panel.current?.focus({ preventScroll: true })
              }}
              onPointerDownOutside={(event) => event.preventDefault()}
            >
              {heading}
              <ToastAccess />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : (
        <dialog
          open
          className="aui-side-panel"
          aria-labelledby={id}
          aria-describedby={subtitleId}
          ref={attach}
          onKeyDown={escape}
        >
          {heading}
        </dialog>
      )}
      {fields &&
        createPortal(
          <>
            <div className="aui-side-panel__body" onKeyDown={escape}>
              {children}
            </div>
            {footer != null && (
              <div className="aui-side-panel__footer" onKeyDown={escape}>
                {footer}
              </div>
            )}
          </>,
          fields
        )}
    </>
  )
}

export interface LonePageProps {
  readonly email?: string
  readonly children: ReactNode
}

/** A single question or sign-in form without application navigation. */
export function LonePage({ email, children }: LonePageProps) {
  return (
    <div className="aui-lone">
      <header>
        <ArchwayMark size={28} />
        {email && <span>{email}</span>}
      </header>
      <main>{children}</main>
    </div>
  )
}

export interface DisclosureProps extends ComponentProps<'details'> {
  readonly summary: ReactNode
  /** Reveal fields marked aria-invalid or rejected by native validation. */
  readonly openOnError?: boolean
}

export function Disclosure({
  summary,
  children,
  openOnError,
  onInvalidCapture,
  ref,
  ...props
}: DisclosureProps) {
  const details = useRef<HTMLDetailsElement>(null)
  useImperativeHandle(ref, () => details.current!, [])
  useLayoutEffect(() => {
    if (!openOnError) return
    const node = details.current!
    const reveal = () => {
      if (!node.open && node.querySelector('[aria-invalid="true"]')) node.open = true
    }
    reveal()
    const observer = new MutationObserver(reveal)
    observer.observe(node, { subtree: true, childList: true, attributeFilter: ['aria-invalid'] })
    return () => observer.disconnect()
  }, [openOnError])

  return (
    <details
      {...props}
      ref={details}
      data-slot="disclosure"
      onInvalidCapture={(event) => {
        if (openOnError) event.currentTarget.open = true
        onInvalidCapture?.(event)
      }}
    >
      <summary>
        <span>{summary}</span>
        <ChevronDown aria-hidden="true" />
      </summary>
      {children}
    </details>
  )
}
