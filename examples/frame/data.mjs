/* Made-up sample data. */
export const LONG = ' and Export Trading Company of the Northern Regions'

const APPS = [
  ['commerce', 'Commerce', 'sell'],
  ['subscriptions', 'Subscriptions', 'sell'],
  ['reviews', 'Reviews', 'sell'],
  ['convert', 'Convert', 'sell'],
  ['campaigns', 'Campaigns', 'engage'],
  ['helpdesk', 'Help Desk', 'engage'],
  ['crm', 'CRM', 'engage'],
  ['content', 'Content', 'engage'],
  ['connections', 'Connections', 'data'],
  ['links', 'Links', 'data'],
  ['attribution', 'Analytics', 'data'],
  ['flows', 'Automations', 'run'],
  ['action-ledger', 'Action Ledger', 'run'],
  ['knowledge', 'Knowledge', 'run'],
]

/* The other apps with an icon, and one this package does not know. */
const MORE_APPS = [
  ['pixel', 'Pixel', 'data'],
  ['notes', 'Notes', 'run'],
]

const STORES = [
  { id: 'goods', name: 'Fieldwork Goods', host: 'archway' },
  { id: 'eu', name: 'Fieldwork EU', host: 'archway' },
  { id: 'wholesale', name: 'Fieldwork Wholesale', host: 'shopify' },
  { id: 'kiln', name: 'Kiln & Co', host: 'archway' },
]

export const TICKETS = [
  ['Clara Weiss', 'Parcel stuck in customs', '14 min', 'eu', 'ready'],
  ['Jon Bell', 'Glaze chipped on arrival', '1 h', 'goods', 'approval'],
  ['Ruth Osei', 'Bowl arrived chipped', '2 h', 'goods', 'ready'],
  ['Hana Ito', 'Swap the mug for the bowl', '3 h', 'goods'],
  ['Dee Marsh', 'Chip on the rim, moss bowl', '3 h', 'goods', 'ready'],
  ['Studio North', 'Net terms on a purchase order', '4 h', 'wholesale'],
  ['Luca Ferri', 'Refund to a new card', '5 h', 'eu'],
  ['Kai Lund', 'Change delivery address', '6 h', 'eu'],
  ['Paul Giraud', 'Missing invoice for three orders', '7 h', 'eu'],
  ['Iris Hart', 'Skip my next box', '8 h', 'goods', 'ready'],
  ['Owen Pike', 'Where is my order?', '9 h', 'goods'],
  ['Mara Lindqvist', 'Gift note was missing', '10 h', 'goods'],
  ['Theo Banks', 'Change the name on my order', '11 h', 'goods'],
  ['Ivy Moss', 'Delivery to a collection point', '12 h', 'eu'],
]

const otherOrganizations = [
  ['Harbor Supply', 'admin'],
  ['Linden Loom', 'member'],
  ['Cedar House', 'owner'],
  ['Elm & Ash', 'member'],
  ['Moss & Oak', 'admin'],
  ['Northline Support', 'member'],
  ['Watershed', 'admin'],
]

/* On for the whole organization, so Console lists every store. The other apps are off for one. */
const EVERY_STORE = ['campaigns', 'connections', 'attribution', 'flows', 'action-ledger']

export function sample(options) {
  const long = (name) => (options.long ? name + LONG : name)
  const stores = STORES.slice(
    0,
    options.stores === 'none' ? 0 : options.stores === 'one' ? 1 : STORES.length
  ).map((store) => ({ ...store, name: long(store.name) }))
  const listed = options.allApps ? [...APPS, ...MORE_APPS] : APPS
  const apps = listed.map(([slug, name, group]) => ({
    slug,
    name: slug === 'helpdesk' ? long(name) : name,
    group,
    url: `/studio/${slug}`,
    storeIds:
      slug === 'links'
        ? []
        : stores
            .filter((store) => EVERY_STORE.includes(slug) || store.id !== 'kiln')
            .map((store) => store.id),
  }))
  return {
    org: { id: 'org_fieldwork', name: long('Fieldwork Group'), role: 'owner' },
    otherOrgs: otherOrganizations
      .slice(0, options.singleOrg ? 0 : options.manyOrgs ? 7 : 2)
      .map(([name, role], index) => ({ id: 'other-' + index, name, role })),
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
    'orders',
    'connections',
    'wholesale',
    98,
    'problem',
    'The orders connection signed out',
    '201 events are waiting to send',
    'Sign in again'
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
