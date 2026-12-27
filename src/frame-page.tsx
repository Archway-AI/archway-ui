'use client'

import { Children, createContext, useContext, useLayoutEffect, type ReactNode } from 'react'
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
  titleRow: HTMLDivElement
  setPage: (page: PageOverrides | null) => void
}

// Undefined outside a frame, null until its two DOM targets exist.
export const FrameContext = createContext<FrameSlots | null | undefined>(undefined)
export type { FrameSlots, PageOverrides }

export function hasActionContent(content: ReactNode) {
  return Children.toArray(content).some((child) => child !== '')
}

/** A single route owns the heading until it leaves. Portaling preserves its providers and state. */
export function PageActions({ title, back, children }: PageActionsProps) {
  const slots = useContext(FrameContext)
  const hasActions = hasActionContent(children)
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
  const actions = <div className="aui-frame__actions">{children}</div>
  if (slots === undefined) return actions
  return slots && createPortal(actions, slots.titleRow)
}
