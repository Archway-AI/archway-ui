/* Made-up sample data. */
const LONG = ' and Export Trading Company of the Northern Regions'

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

export function sample(options) {
  const long = (name) => (options.long ? name + LONG : name)
  const stores = STORES.slice(
    0,
    options.stores === 'none' ? 0 : options.stores === 'one' ? 1 : 5
  ).map((store) => ({ ...store, name: long(store.name) }))
  const listed = options.elevenApps ? [...APPS, ['links', 'Links', 'engage']] : APPS
  const apps = listed.map(([slug, name, group]) => ({
    slug,
    name: slug === 'helpdesk' ? long(name) : name,
    group,
    url: `/inbox${options.keep}`,
    storeIds: stores.filter((store) => store.id !== 'kiln').map((store) => store.id),
  }))
  return {
    org: { id: 'org_fieldwork', name: long('Fieldwork Group'), role: 'owner' },
    otherOrgs: [
      { id: 'org_harbor', name: 'Harbor Supply', role: 'admin' },
      { id: 'org_linden', name: 'Linden Loom', role: 'member' },
    ],
    stores,
    apps,
    attention: options.quiet
      ? { total: 0, byApp: {} }
      : { total: 7, byApp: { commerce: 2, campaigns: 2, helpdesk: 2, connections: 1 } },
  }
}
