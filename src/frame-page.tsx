'use client'

import { createContext, useContext, useLayoutEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { FrameBackLink } from './frame.js'

export interface PageActionsProps {
  readonly title?: string
  /** Omit to inherit the frame's parent. Pass null for a top-level page. */
  readonly back?: FrameBackLink | null
  readonly children?: ReactNode
}

interface PageOverrides {
  title: string | undefined
  back: FrameBackLink | null | undefined
  hasActions: boolean
}

interface FrameSlots {
  frame: HTMLDivElement
  actions: HTMLDivElement
  setPage: (page: PageOverrides | null) => void
}

// Undefined outside a frame, null until its two DOM targets exist.
export const FrameContext = createContext<FrameSlots | null | undefined>(undefined)
export type { FrameSlots, PageOverrides }

/** A single route owns the heading until it leaves. Portaling preserves its providers and state. */
export function PageActions({ title, back, children }: PageActionsProps) {
  const slots = useContext(FrameContext)
  const hasActions = children != null
  const label = back?.label
  const href = back?.href
  const topLevel = back === null
  useLayoutEffect(() => {
    if (!slots) return
    slots.setPage({
      title,
      back: topLevel
        ? null
        : label !== undefined && href !== undefined
          ? { label, href }
          : undefined,
      hasActions,
    })
    return () => slots.setPage(null)
  }, [slots, title, label, href, topLevel, hasActions])

  if (!hasActions) return null
  if (slots === undefined) return <div className="aui-frame__actions">{children}</div>
  return slots && createPortal(children, slots.actions)
}
