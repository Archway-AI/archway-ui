const targets = ':scope > :is([data-slot="button"], .aui-frame-button)'

// Limit each vertical extension to half the gap to the next layout box.
// Include siblings of wrappers so a button cannot reach into a nearby field.
function splitGaps(group: HTMLElement) {
  const buttons = group.querySelectorAll<HTMLElement>(targets)
  if (!buttons.length) return
  const boxes = new Map<Element, DOMRect>()
  for (let parent: Element | null = group; parent; parent = parent.parentElement) {
    for (const child of parent.children) {
      if (!child.contains(group)) boxes.set(child, child.getBoundingClientRect())
    }
    if (parent.matches('main, dialog, [role="dialog"]')) break
  }
  buttons.forEach((button) => {
    const box = boxes.get(button)!
    let above = Infinity
    let below = Infinity
    for (const other of boxes.values()) {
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

function observeTargets(group: HTMLElement) {
  const measure = () => splitGaps(group)
  const resize = new ResizeObserver(measure)
  resize.observe(group)
  // A replacement can have exactly the same size as the old button.
  const children = new MutationObserver(measure)
  children.observe(group, { childList: true })
  return () => {
    resize.disconnect()
    children.disconnect()
    for (const button of group.querySelectorAll<HTMLElement>(targets)) {
      if (!button.style.getPropertyValue('--aui-hit-clip')) continue
      button.style.removeProperty('--aui-hit-clip')
      if (!button.style.length) button.removeAttribute('style')
    }
  }
}

const groups = new WeakMap<HTMLElement, { disconnect: () => void; users: number }>()

export function watchButtonGroup(group: HTMLElement | null) {
  if (!group || typeof ResizeObserver === 'undefined') return
  let entry = groups.get(group)
  if (!entry) {
    const touch = window.matchMedia('(max-width: 48rem), (pointer: coarse)')
    let stop = touch.matches ? observeTargets(group) : undefined
    const update = () => {
      stop?.()
      stop = touch.matches ? observeTargets(group) : undefined
    }
    touch.addEventListener('change', update)
    entry = {
      users: 0,
      disconnect() {
        touch.removeEventListener('change', update)
        stop?.()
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
  if (button?.closest('table, [role="table"], [role="grid"], [role="cell"], [role="gridcell"]'))
    return
  return watchButtonGroup(button?.parentElement ?? null)
}
