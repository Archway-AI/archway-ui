'use client'

import { useContext, useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import { ArrowLeft, ChevronDown, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { FrameContext } from './frame-page.js'
import { ArchwayMark } from './brand.js'

export interface SidePanelProps {
  readonly title: string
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

function PanelDialog({ title, onClose, children, footer }: SidePanelProps) {
  const id = useId()
  const panel = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const node = panel.current!
    const active = document.activeElement
    if (active instanceof HTMLElement && !node.contains(active)) {
      opener.current = active
      if (node.open) node.querySelector('button')?.focus({ preventScroll: true })
    }
  }, [title])
  useEffect(() => {
    const node = panel.current!
    const parent = node.parentElement!
    const fit = () => {
      const narrow =
        !parent.classList.contains('aui-frame') ||
        parent.clientWidth < 48 * parseFloat(getComputedStyle(document.documentElement).fontSize)
      if (node.open && node.matches(':modal') === narrow) return
      const active = document.activeElement
      if (node.open) node.close()
      if (narrow) node.showModal()
      else node.show()
      if (active instanceof HTMLElement && node.contains(active)) active.focus()
      else node.querySelector('button')?.focus({ preventScroll: true })
    }
    fit()
    const resize = new ResizeObserver(fit)
    resize.observe(parent)
    resize.observe(document.documentElement)
    return () => {
      resize.disconnect()
      node.close()
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
    }
  }, [])

  return (
    <dialog
      ref={panel}
      className="aui-side-panel"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (
          event.key === 'Escape' &&
          !event.defaultPrevented &&
          !event.nativeEvent.isComposing &&
          !event.currentTarget.matches(':modal')
        ) {
          event.preventDefault()
          onClose()
        }
      }}
    >
      <div className="aui-side-panel__heading">
        <h2 id={id}>{title}</h2>
        <button type="button" onClick={onClose}>
          <X aria-hidden="true" />
          <span>
            <ArrowLeft aria-hidden="true" />
            Back
          </span>
          <span>Close</span>
        </button>
      </div>
      <div className="aui-side-panel__body">{children}</div>
      {footer != null && <div className="aui-side-panel__footer">{footer}</div>}
    </dialog>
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
}

export function Disclosure({ summary, children, ...props }: DisclosureProps) {
  return (
    <details {...props} data-slot="disclosure">
      <summary>
        <span>{summary}</span>
        <ChevronDown aria-hidden="true" />
      </summary>
      {children}
    </details>
  )
}
