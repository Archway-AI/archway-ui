/* Made-up sample data. */
export const LONG = ' and Export Trading Company of the Northern Regions'

const APPS = [
  ['commerce', 'Commerce', 'sell'],
  ['subscriptions', 'Subscriptions', 'sell'],
  ['reviews', 'Reviews', 'sell'],
  ['convert', 'Convert', 'sell'],
  ['campaigns', 'Campaigns', 'engage'],
  ['helpdesk', 'Help Desk', 'engage'],
  ['connections', 'Connections', 'data'],
  ['attribution', 'Analytics', 'data'],
  ['flows', 'Automations', 'run'],
  ['action-ledger', 'Action Ledger', 'run'],
]

/* The other apps with an icon, and one this package does not know. */
const MORE_APPS = [
  ['crm', 'CRM', 'sell'],
  ['links', 'Links', 'engage'],
  ['content', 'Content', 'engage'],
  ['pixel', 'Pixel', 'data'],
  ['notes', 'Notes', 'run'],
]

const STORES = [
  { id: 'goods', name: 'Fieldwork Goods', host: 'archway' },
  { id: 'eu', name: 'Fieldwork EU', host: 'archway' },
  { id: 'wholesale', name: 'Fieldwork Wholesale', host: 'shopify' },
  { id: 'outlet', name: 'Fieldwork Outlet', host: 'shopify' },
  { id: 'kiln', name: 'Kiln & Co', host: 'archway' },
]

export const TICKETS = [
  ['Clara Weiss', 'Parcel stuck in customs', '14 min'],
  ['Jon Bell', 'Glaze chipped on arrival', '1 h'],
  ['Ruth Osei', 'Bowl arrived chipped', '2 h'],
  ['Hana Ito', 'Swap the mug for the bowl', '3 h'],
  ['Dee Marsh', 'Chip on the rim, moss bowl', '3 h'],
  ['Studio North', 'Net 30 terms on PO 1182', '4 h'],
  ['Luca Ferri', 'Refund to a new card', '5 h'],
  ['Kai Lund', 'Change delivery address', '6 h'],
]

/* On for the whole organization, so Console lists every store. The other apps are off for one. */
const EVERY_STORE = ['campaigns', 'connections', 'attribution', 'flows', 'action-ledger']

export function sample(options) {
  const long = (name) => (options.long ? name + LONG : name)
  const stores = STORES.slice(
    0,
    options.stores === 'none' ? 0 : options.stores === 'one' ? 1 : 5
  ).map((store) => ({ ...store, name: long(store.name) }))
  const listed = options.allApps ? [...APPS, ...MORE_APPS] : APPS
  const apps = listed.map(([slug, name, group]) => ({
    slug,
    name: slug === 'helpdesk' ? long(name) : name,
    group,
    url: `/studio/${slug}`,
    storeIds: stores
      .filter((store) => EVERY_STORE.includes(slug) || store.id !== 'kiln')
      .map((store) => store.id),
  }))
  return {
    org: { id: 'org_fieldwork', name: long('Fieldwork Group'), role: 'owner' },
    otherOrgs: [
      { id: 'org_harbor', name: 'Harbor Supply', role: 'admin' },
      { id: 'org_linden', name: 'Linden Loom', role: 'member' },
    ],
    stores,
    apps,
    attention: options.uncounted
      ? { total: 0, byApp: {}, incomplete: apps.map((app) => app.slug) }
      : {
          ...(options.quiet
            ? { total: 0, byApp: {} }
            : { total: 7, byApp: { commerce: 2, campaigns: 2, helpdesk: 2, connections: 1 } }),
          incomplete: options.incomplete ? ['helpdesk', 'flows'] : [],
        },
  }
}

export const NOW = '2026-03-04T10:00:00Z'

const minutes = (count) => new Date(Date.parse(NOW) + count * 60_000).toISOString()
const assistant = { kind: 'agent', id: 'assistant', name: 'Assistant' }

const item = (id, app, storeId, waited, kind, title, detail, actionLabel, more = {}) => ({
  id,
  app,
  storeId,
  since: minutes(-waited),
  kind,
  title,
  detail,
  actionLabel,
  link: `/items/${id}`,
  ...more,
})

const request = (from) => ({ actionId: 'sample', from })

export const ATTENTION = [
  item(
    'parcel',
    'helpdesk',
    'eu',
    60,
    'due',
    'Parcel stuck in customs',
    'Clara Weiss: "It has been in customs since Friday. Do I have to pay a fee?"',
    'Open ticket',
    { due: minutes(14) }
  ),
  item(
    'chips',
    'helpdesk',
    null,
    120,
    'suggestion',
    'Moss bowls are arriving chipped',
    "3 tickets, 4 reviews, tomorrow's email and the January box",
    'Review 5 fixes',
    request(assistant)
  ),
  item(
    'meta',
    'connections',
    'wholesale',
    98,
    'problem',
    'Meta signed out',
    '201 events are waiting to send',
    'Sign in to Meta'
  ),
  item(
    'domain',
    'commerce',
    'kiln',
    2900,
    'problem',
    'Domain not connected',
    'The store cannot open until DNS is set',
    'Fix DNS'
  ),
  item(
    'refund',
    'helpdesk',
    'goods',
    160,
    'request',
    'Refund $184.00 for 2 moss bowls',
    'Jon Bell. Chips in both photos',
    'Review refund',
    request(assistant)
  ),
  item(
    'winter',
    'campaigns',
    'goods',
    120,
    'request',
    'Winter glaze, email to 12,480 people',
    'Leads with the moss bowl. 3 tickets report chips',
    'Review email',
    request({ kind: 'person', id: 'theo', name: 'Theo Park' })
  ),
  item(
    'prices',
    'commerce',
    'eu',
    180,
    'request',
    'Price change, 36 products',
    'Average €28 to €31, up 10.7%',
    'Review prices',
    request({ kind: 'agent', id: 'pricing', name: 'Pricing agent' })
  ),
  item(
    'winback',
    'campaigns',
    'goods',
    88,
    'request',
    'Publish Win-back',
    'Version 4, 3 changes. One email has no test send',
    'Review flow',
    request(assistant)
  ),
]
