const desktop = [1280, 800]
const phone = [390, 664]
const nextTurn = () => new Promise((resolve) => setTimeout(resolve, 0))

function visible(parent, selector) {
  const element = parent.querySelector(selector)
  if (!element?.getClientRects().length) throw new Error('Missing or hidden ' + selector)
  return element
}

export async function organizationLinks(load) {
  for (const query of ['orgs=one', 'switch=none&orgs=many']) {
    for (const size of [desktop, phone]) {
      const page = await load('/inbox?' + query, size, 100)
      if (size === phone) {
        visible(page, '.aui-frame__phone-menu').click()
        await nextTurn()
      }
      const parent = size === phone ? '[data-picker="menu"]' : 'header'
      visible(page, parent + ' [data-part="org"] button').click()
      await nextTurn()
      const panel = visible(page, '[data-picker="org"]')
      if (panel.querySelector('input') || panel.textContent.includes('Harbor Supply'))
        throw new Error('Offered an organization the app cannot switch to')
      const links = [...panel.querySelectorAll('a[href]')]
      for (const [name, path] of [
        ['Fieldwork Group home', '/home'],
        ['Attention', '/home'],
        ['Stores', '/studio/console/stores'],
        ['People', '/studio/console/people'],
        ['Organization settings', '/studio/console/settings'],
        ['Invite people', '/studio/console/people'],
        ['New organization', '/studio/console/settings'],
      ]) {
        const link = links.find((item) => item.textContent.trim().startsWith(name))
        if (!link?.getClientRects().length || link.pathname !== path)
          throw new Error(query + ' should offer ' + name + ' at ' + path)
        if (name === 'Attention' && visible(link, '.aui-frame-count').textContent !== '7')
          throw new Error('Missing attention total')
      }
    }
  }
}

export async function appState(load) {
  const page = await load('/inbox?open=apps', desktop, 100)
  // A listed app with no visible store IDs can still be in use.
  const link = visible(page, '[data-picker="apps"] a[href^="/studio/links"]')
  if (link.textContent.trim() !== 'Links')
    throw new Error('Unexpected state on a listed app: ' + link.textContent)
}

export async function pickerEnter(load) {
  for (const [kind, match] of [
    ['apps', 'Commerce'],
    ['store', 'Fieldwork EU'],
    ['org', 'Harbor Supply'],
  ]) {
    const page = await load('/inbox?orgs=many&open=' + kind, desktop, 100)
    const view = page.defaultView
    const panel = visible(page, '[data-picker="' + kind + '"]')
    const field = visible(panel, 'input')
    const clicks = []
    // Observe activation without following a link or dismissing the picker.
    panel.addEventListener(
      'click',
      (event) => {
        event.preventDefault()
        event.stopPropagation()
        clicks.push(event.target.closest('a,button').textContent)
      },
      true
    )
    const enter = (isComposing = false, keyCode = 13) =>
      field.dispatchEvent(
        new view.KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          cancelable: true,
          isComposing,
          keyCode,
        })
      )
    const type = async (value) => {
      Object.getOwnPropertyDescriptor(view.HTMLInputElement.prototype, 'value').set.call(
        field,
        value
      )
      field.dispatchEvent(new view.Event('input', { bubbles: true }))
      await nextTurn()
    }
    enter()
    await type('  ')
    enter()
    if (clicks.length) throw new Error(kind + ' chose a row on blank Enter')
    await type(match)
    enter(true)
    enter(false, 229)
    if (clicks.length) throw new Error(kind + ' chose a row during text composition')
    enter()
    if (clicks.length !== 1 || !clicks[0].includes(match))
      throw new Error(kind + ' should choose ' + match + ' after typing')
  }
}

export async function phoneAlignment(load) {
  const page = await load('/inbox?open=menu', phone, 100)
  const panel = visible(page, '[data-picker="menu"]')
  const starts = ['org', 'apps', 'store'].map(
    (part) =>
      visible(panel, '[data-part="' + part + '"] .aui-frame-menu__label').getBoundingClientRect()
        .left
  )
  const approvals = visible(panel, 'a[href^="/studio/action-ledger"]')
  const count = visible(approvals, '.aui-frame-count').getBoundingClientRect()
  const padding = parseFloat(page.defaultView.getComputedStyle(approvals).paddingRight)
  const gap = approvals.getBoundingClientRect().right - count.right - padding
  if (Math.max(...starts) - Math.min(...starts) > 1 || Math.abs(gap) > 1)
    throw new Error('Phone name positions ' + starts.join(', ') + ', Approvals count offset ' + gap)
}
