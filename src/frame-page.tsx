'use client'

import { Children, createContext, useContext, useLayoutEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { watchButtonGroup } from './button-target.js'
import type { FrameBackLink } from './frame.js'

export interface PageActionsProps {
  readonly title?: string
  readonly titleBadge?: ReactNode
  /** Omit to inherit the frame's parent. Pass null for a top-level page. */
  readonly back?: FrameBackLink | null
  readonly children?: ReactNode
}

interface PageOverrides {
  title: string | undefined
  back: FrameBackLink | null | undefined
  hasActions: boolean
  hasTitleBadge: boolean
}

interface FrameSlots {
  frame: HTMLDivElement
  titleRow: HTMLDivElement
  titleGroup: HTMLDivElement
  setPage: (page: PageOverrides | null) => void
}

// Undefined outside a frame, null until its DOM targets exist.
export const FrameContext = createContext<FrameSlots | null | undefined>(undefined)
export type { FrameSlots, PageOverrides }

export function hasActionContent(content: ReactNode) {
  return Children.toArray(content).some((child) => child !== '')
}

/** A single route owns the heading until it leaves. Portaling preserves its providers and state. */
export function PageActions({ title, titleBadge, back, children }: PageActionsProps) {
  const slots = useContext(FrameContext)
  const hasActions = hasActionContent(children)
  const hasTitleBadge = hasActionContent(titleBadge)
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
      hasTitleBadge,
    })
    return () => slots.setPage(null)
  }, [slots, title, label, href, topLevel, hasActions, hasTitleBadge])

  const actions = hasActions ? (
    <div className="aui-frame__actions" ref={watchButtonGroup}>
      {children}
    </div>
  ) : null
  if (slots === undefined) return actions
  if (!slots) return null
  return (
    <>
      {hasTitleBadge && createPortal(titleBadge, slots.titleGroup)}
      {actions && createPortal(actions, slots.titleRow)}
    </>
  )
}
