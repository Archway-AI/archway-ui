'use client'

import { createContext, useContext } from 'react'
import { FocusScope } from 'radix-ui/internal'

export const ActiveToaster = createContext<{ node: HTMLDivElement | null; active: boolean }>({
  node: null,
  active: false,
})

/** Register the body portal with the modal and include it at the end of its Tab loop. */
export function ToastAccess() {
  const { node: toaster, active } = useContext(ActiveToaster)
  // Registration takes a render. Keep the branch ready before the first message arrives.
  FocusScope.useFocusScopeBranch(toaster)
  if (!toaster || !active) return null
  return (
    <span
      className="sr-only"
      tabIndex={0}
      onFocus={() => toaster.querySelector('button')?.focus({ preventScroll: true })}
    >
      Notification
    </span>
  )
}
