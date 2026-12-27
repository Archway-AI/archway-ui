// Only the vertical extensions can meet. Use the rendered gap so wrapping,
// different button heights and a change of column count all follow the layout.
function splitGaps(group: HTMLElement) {
  const buttons = Array.from(
    group.querySelectorAll<HTMLElement>(':scope > :is([data-slot="button"], .aui-frame-button)')
  )
  if (buttons.length < 2) {
    buttons[0]?.style.removeProperty('--aui-hit-clip')
    return
  }
  const boxes = buttons.map((button) => button.getBoundingClientRect())
  buttons.forEach((button, i) => {
    const box = boxes[i]
    let above = Infinity
    let below = Infinity
    for (const other of boxes) {
      if (other === box || !other.height || other.right <= box.left || other.left >= box.right)
        continue
      if (other.bottom <= box.top) above = Math.min(above, box.top - other.bottom)
      if (other.top >= box.bottom) below = Math.min(below, other.top - box.bottom)
    }
    // 50% is half the pseudo-element, which can be taller than the button.
    const clip = (gap: number) =>
      Number.isFinite(gap) ? `max(0px, 50% - ${(box.height + gap) / 2}px)` : '0'
    button.style.setProperty(
      '--aui-hit-clip',
      above === Infinity && below === Infinity ? '' : `${clip(above)} 0 ${clip(below)}`
    )
  })
}

const groups = new WeakMap<HTMLElement, { disconnect: () => void; users: number }>()

export function watchButtonGroup(group: HTMLElement | null) {
  if (!group || typeof ResizeObserver === 'undefined') return
  let entry = groups.get(group)
  if (!entry) {
    const measure = () => splitGaps(group)
    const resize = new ResizeObserver(measure)
    resize.observe(group)
    // A replacement can have exactly the same size as the old button.
    const children = new MutationObserver(measure)
    children.observe(group, { childList: true })
    entry = {
      users: 0,
      disconnect() {
        resize.disconnect()
        children.disconnect()
      },
    }
    groups.set(group, entry)
  }
  const active = entry
  active.users++
  return () => {
    if (--active.users === 0) {
      active.disconnect()
      groups.delete(group)
    }
  }
}

export function watchButton(button: HTMLButtonElement | null) {
  return watchButtonGroup(button?.parentElement ?? null)
}
