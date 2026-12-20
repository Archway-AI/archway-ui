export type ConnectTrustClass = 'external_oauth' | 'external_api_key' | 'internal_service'
export type ConnectAuthMode =
  'oauth21_cimd' | 'oauth21_dcr' | 'oauth21_static' | 'api_key_bearer' | 'service_hmac'
export type ConnectServerStatus = 'active' | 'disabled' | 'revoked'
export type ConnectConnectionStatus = 'verified' | 'reauth_required' | 'revoked' | 'not_connected'

export type ConnectDomainCategory =
  | 'commerce_payments'
  | 'marketing_crm'
  | 'analytics_data'
  | 'support_cx'
  | 'engineering_cloud'
  | 'knowledge_docs'
  | 'design_content'
  | 'automation_research'
  | 'internal'
  | 'other'

export type ConnectDomainCategoryFilter = 'all' | ConnectDomainCategory

export interface ConnectDomainCategoryMeta {
  readonly id: ConnectDomainCategory
  readonly label: string
  readonly shortLabel: string
}

export interface ConnectDomainCategoryCount {
  readonly category: ConnectDomainCategory
  readonly label: string
  readonly shortLabel: string
  readonly count: number
}

export interface ConnectCanaryPreset {
  readonly id: string
  readonly slug: string
  readonly displayName: string
  readonly description: string
  readonly endpointUrl: string
  readonly trustClass: ConnectTrustClass
  readonly authMode: ConnectAuthMode
  readonly staticOAuthProvider?: string
  readonly staticOAuthConfigured?: boolean
  readonly requiresCustomEndpoint?: boolean
  readonly endpointPlaceholder?: string
  readonly domainCategory?: ConnectDomainCategory
  readonly tags?: readonly string[]
  readonly scopes?: readonly string[]
  readonly allowedReadTools: readonly string[]
  readonly allowedWriteTools: readonly string[]
  readonly timeoutMs: number
  readonly maxResponseBytes: number
}

export interface ConnectServerRecord {
  readonly serverId: string
  readonly slug: string
  readonly displayName: string
  readonly endpointUrl: string
  readonly trustClass: ConnectTrustClass
  readonly authMode: ConnectAuthMode
  readonly status: ConnectServerStatus
  readonly domainCategory?: ConnectDomainCategory
  readonly tags?: readonly string[]
  readonly allowedReadTools: readonly string[]
  readonly allowedWriteTools: readonly string[]
  readonly revision: number
  readonly timeoutMs?: number
  readonly maxResponseBytes?: number
  readonly scopes?: readonly string[]
  readonly oauthIssuerUrl?: string | null
  readonly oauthClientId?: string | null
  readonly oauthStaticProvider?: string | null
}

export interface ConnectConnectionRecord {
  readonly connectionId: string
  readonly serverId: string
  readonly subject: string
  readonly accountLabel?: string
  readonly accountSlug?: string
  readonly upstreamAccountId?: string | null
  readonly connectedBy?: string
  readonly revision: number
  readonly status: 'verified' | 'reauth_required' | 'revoked'
}

export type ConnectProfilePrincipalType = 'bot_instance' | 'org_user' | 'org_role'
export type ConnectProfileAccessMode = 'read_only_all' | 'explicit'
export type ConnectProfileStatus = 'active' | 'disabled' | 'revoked'

export interface ConnectProfileBindingRecord {
  readonly bindingId: string
  readonly connectionId: string
  readonly serverId: string
  readonly serverSlug: string
  readonly accountSlug: string
  readonly accountLabel: string
  readonly connectionRevision?: number
  readonly connectionStatus?: 'verified' | 'reauth_required' | 'revoked'
  readonly serverStatus?: ConnectServerStatus
  readonly pinnedConnectionRevision: number | null
  readonly accessMode: ConnectProfileAccessMode
  readonly allowedTools: readonly string[]
  readonly toolAliasPrefix: string | null
}

export interface ConnectProfileAssignmentRecord {
  readonly assignmentId: string
  readonly connectorProfileId: string
  readonly principalType: ConnectProfilePrincipalType
  readonly principalId: string
  readonly revision: number
  readonly revoked: boolean
  readonly expiresAt: string | null
}

export interface ConnectProfileRecord {
  readonly connectorProfileId: string
  readonly slug: string
  readonly displayName: string
  readonly description: string
  readonly revision: number
  readonly status: ConnectProfileStatus
  readonly bindings: readonly ConnectProfileBindingRecord[]
  readonly assignments: readonly ConnectProfileAssignmentRecord[]
}

export interface ConnectProfileBindingInput {
  readonly connectionId: string
  readonly accessMode: ConnectProfileAccessMode
  readonly allowedTools?: readonly string[]
  readonly toolAliasPrefix?: string | null
  readonly pinConnectionRevision?: boolean
  readonly expectedConnectionRevision?: number
}

export interface ConnectProfileUpsertInput {
  readonly connectorProfileId?: string
  readonly expectedRevision?: number
  readonly slug: string
  readonly displayName: string
  readonly description?: string
  readonly status?: 'active' | 'disabled'
  readonly bindings: readonly ConnectProfileBindingInput[]
}

export interface ConnectProfileAssignInput {
  readonly connectorProfileId: string
  readonly principalType: ConnectProfilePrincipalType
  readonly principalId: string
  readonly expiresAt?: string | null
}

export interface ConnectProfilesConfigBinding {
  readonly serverSlug: string
  readonly accountSlug: string
  readonly accessMode: ConnectProfileAccessMode
  readonly allowedTools?: readonly string[]
  readonly toolAliasPrefix?: string
  readonly pinConnectionRevision?: boolean
}

export interface ConnectProfilesConfigAssignment {
  readonly principalType: ConnectProfilePrincipalType
  readonly principalId: string
  readonly expiresAt?: string | null
}

export interface ConnectProfilesConfigProfile {
  readonly slug: string
  readonly displayName: string
  readonly description?: string
  readonly status?: 'active' | 'disabled'
  readonly bindings: readonly ConnectProfilesConfigBinding[]
  readonly assignments?: readonly ConnectProfilesConfigAssignment[]
}

export interface ConnectProfilesConfig {
  readonly schemaVersion: 'archway.connect.profiles/v1'
  readonly profiles: readonly ConnectProfilesConfigProfile[]
}

export interface ConnectProfileDiffUpdate {
  readonly slug: string
  readonly changes: readonly string[]
}

export interface ConnectProfilesDiff {
  readonly hasChanges: boolean
  readonly toCreate: readonly string[]
  readonly toUpdate: readonly ConnectProfileDiffUpdate[]
  readonly toRevoke: readonly string[]
  readonly unmanaged: readonly string[]
}

export interface ConnectGrantRecord {
  readonly grantId: string
  readonly botInstanceId: string
  readonly connectionId: string
  readonly connectionRevision: number
  readonly allowedTools: readonly string[]
  readonly revision: number
  readonly revoked: boolean
  readonly expiresAt: string
}

export interface ConnectCatalogInput {
  readonly servers: readonly ConnectServerRecord[]
  readonly connections: readonly ConnectConnectionRecord[]
  readonly grants: readonly ConnectGrantRecord[]
  readonly presets: readonly ConnectCanaryPreset[]
}

export interface ConnectFederationOverview extends ConnectCatalogInput {
  readonly available: boolean
  readonly profileId: string
  readonly authorizedProfiles: readonly string[]
  readonly botInstances: readonly string[]
  readonly profiles?: readonly ConnectProfileRecord[]
  readonly grantsNextCursor?: string | null
  readonly grantCounts?: { readonly active: number; readonly total: number }
}

export type ConnectCatalogState =
  'available' | 'needs_auth' | 'connected' | 'reauth_required' | 'disabled'

export type ConnectCatalogCategory = 'external_mcp' | 'internal_service'

export type ConnectCatalogFilter = 'all' | 'connected' | 'available'

export interface ConnectCatalogCounts {
  readonly all: number
  readonly connected: number
  readonly available: number
}

export interface ConnectCatalogItem {
  readonly key: string
  readonly slug: string
  readonly displayName: string
  readonly shortDescription: string
  readonly category: ConnectCatalogCategory
  readonly domainCategory: ConnectDomainCategory
  readonly searchKeywords: readonly string[]
  readonly state: ConnectCatalogState
  readonly preset: ConnectCanaryPreset | null
  readonly server: ConnectServerRecord | null
  readonly connection: ConnectConnectionRecord | null
  readonly connections: readonly ConnectConnectionRecord[]
  readonly grants: readonly ConnectGrantRecord[]
  readonly activeGrantCount: number
  readonly allowedReadTools: readonly string[]
  readonly allowedWriteTools: readonly string[]
  readonly endpointUrl: string
  readonly authMode: ConnectAuthMode
  readonly trustClass: ConnectTrustClass
  readonly staticOAuthProvider?: string | null
  readonly staticOAuthConfigured?: boolean
  readonly requiresCustomEndpoint: boolean
  readonly endpointPlaceholder?: string
  readonly timeoutMs: number
  readonly maxResponseBytes: number
}

export interface ConnectDiscoveredTool {
  readonly name: string
  readonly description: string
  readonly readOnlyHint: boolean
  readonly destructiveHint: boolean
  readonly idempotentHint: boolean
  readonly suggestedAccess: 'read' | 'write'
}

export interface ConnectDiscoveredCatalog {
  readonly connectionId: string
  readonly connectionRevision: number
  readonly serverId: string
  readonly serverSlug: string
  readonly tools: readonly ConnectDiscoveredTool[]
  readonly suggestedReadTools: readonly string[]
  readonly suggestedWriteTools: readonly string[]
}

const DEFAULT_TIMEOUT_MS = 15_000
const DEFAULT_MAX_RESPONSE_BYTES = 1_048_576
const CONNECT_TOOL_NAME_RE = /^[A-Za-z0-9_.:-]{1,128}$/
export const UPSTREAM_TOOL_NAME_RE = /^[A-Za-z0-9._-]{1,95}$/
const MAX_TOOL_DESCRIPTION_CHARS = 512
const CONNECT_ACCOUNT_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/
const CONNECT_PROFILE_SLUG_RE = /^[a-z][a-z0-9-]{1,63}$/
const CONNECT_ALIAS_PREFIX_RE = /^[a-z][a-z0-9-]{1,31}$/
const CONNECT_PRINCIPAL_ID_RE = /^[A-Za-z0-9._:@|-]{1,128}$/
const RESERVED_ALIAS_PREFIXES = new Set([
  'connect',
  'mcp',
  'system',
  'admin',
  'merlin',
  'base',
  'action-ledger',
  'federation',
  'github',
  'linear',
  'google',
  'slack',
  'slackgateway',
  'bigquery',
  'postgres',
  'shopify',
  'klaviyo',
  'keystone',
  'segment',
  'meta',
  'gtm',
  'neon',
  'ghost',
  'gorgias',
  'okendo',
  'inngest',
  'instagram',
  'cloudinary',
  'openai',
  'data-context',
  'gdpr',
  'cache',
])

export const CONNECT_DOMAIN_CATEGORIES: readonly ConnectDomainCategoryMeta[] = Object.freeze([
  { id: 'commerce_payments', label: 'Commerce & Payments', shortLabel: 'Commerce' },
  { id: 'marketing_crm', label: 'Marketing & CRM', shortLabel: 'Marketing' },
  { id: 'analytics_data', label: 'Analytics & Data', shortLabel: 'Analytics' },
  { id: 'support_cx', label: 'Support & CX', shortLabel: 'Support' },
  { id: 'engineering_cloud', label: 'Engineering & Cloud', shortLabel: 'Engineering' },
  { id: 'knowledge_docs', label: 'Knowledge & Docs', shortLabel: 'Docs' },
  { id: 'design_content', label: 'Design & Content', shortLabel: 'Design' },
  { id: 'automation_research', label: 'Automation & Research', shortLabel: 'Automation' },
  { id: 'internal', label: 'Internal Services', shortLabel: 'Internal' },
  { id: 'other', label: 'Other Connectors', shortLabel: 'Other' },
])

const DOMAIN_CATEGORY_META_BY_ID: ReadonlyMap<ConnectDomainCategory, ConnectDomainCategoryMeta> =
  new Map(CONNECT_DOMAIN_CATEGORIES.map((meta) => [meta.id, meta]))

const KNOWN_SLUG_DOMAIN_CATEGORIES: ReadonlyMap<string, ConnectDomainCategory> = new Map([
  ['stripe', 'commerce_payments'],
  ['stripelink', 'commerce_payments'],
  ['paypal', 'commerce_payments'],
  ['square', 'commerce_payments'],
  ['ramp', 'commerce_payments'],
  ['shopify', 'commerce_payments'],
  ['shopifyadmin', 'commerce_payments'],
  ['shopifyadminoauth', 'commerce_payments'],
  ['shopifystorefront', 'commerce_payments'],
  ['shop', 'commerce_payments'],
  ['tapcart', 'commerce_payments'],
  ['shipbob', 'commerce_payments'],
  ['shiphero', 'commerce_payments'],
  ['shippo', 'commerce_payments'],
  ['aftership', 'commerce_payments'],
  ['shipstation', 'commerce_payments'],
  ['recharge', 'commerce_payments'],
  ['skio', 'commerce_payments'],
  ['loopreturns', 'commerce_payments'],
  ['loopsubscriptions', 'commerce_payments'],
  ['rebuy', 'commerce_payments'],
  ['xero', 'commerce_payments'],
  ['quickbooks', 'commerce_payments'],
  ['avalaraavatax', 'commerce_payments'],
  ['avalarareturns', 'commerce_payments'],
  ['cin7core', 'commerce_payments'],
  ['robinhood', 'commerce_payments'],
  ['googlemerchant', 'commerce_payments'],
  ['klaviyo', 'marketing_crm'],
  ['braze', 'marketing_crm'],
  ['omnisend', 'marketing_crm'],
  ['attio', 'marketing_crm'],
  ['resend', 'marketing_crm'],
  ['hubspot', 'marketing_crm'],
  ['mailchimp', 'marketing_crm'],
  ['salesforce', 'marketing_crm'],
  ['tiktokads', 'marketing_crm'],
  ['metaads', 'marketing_crm'],
  ['attentive', 'marketing_crm'],
  ['postscript', 'marketing_crm'],
  ['yotpo', 'marketing_crm'],
  ['okendo', 'marketing_crm'],
  ['junip', 'marketing_crm'],
  ['judgeme', 'marketing_crm'],
  ['loyaltylion', 'marketing_crm'],
  ['smile', 'marketing_crm'],
  ['grin', 'marketing_crm'],
  ['superfiliate', 'marketing_crm'],
  ['impact', 'marketing_crm'],
  ['dataforseo', 'marketing_crm'],
  ['ahrefs', 'marketing_crm'],
  ['googleads', 'marketing_crm'],
  ['googlesearchconsole', 'marketing_crm'],
  ['youtube', 'marketing_crm'],
  ['pinterestads', 'marketing_crm'],
  ['twilio', 'marketing_crm'],
  ['posthog', 'analytics_data'],
  ['amplitude', 'analytics_data'],
  ['mixpanel', 'analytics_data'],
  ['triplewhale', 'analytics_data'],
  ['northbeam', 'analytics_data'],
  ['polaranalytics', 'analytics_data'],
  ['sourcemedium', 'analytics_data'],
  ['fairing', 'analytics_data'],
  ['knocommerce', 'analytics_data'],
  ['intelligems', 'analytics_data'],
  ['fullstory', 'analytics_data'],
  ['clickhouse', 'analytics_data'],
  ['tinybird', 'analytics_data'],
  ['bigquery', 'analytics_data'],
  ['googlebigquery', 'analytics_data'],
  ['googleanalytics', 'analytics_data'],
  ['snowflake', 'analytics_data'],
  ['databricks', 'analytics_data'],
  ['gorgias', 'support_cx'],
  ['zendesk', 'support_cx'],
  ['intercom', 'support_cx'],
  ['richpanel', 'support_cx'],
  ['kustomer', 'support_cx'],
  ['front', 'support_cx'],
  ['helpscout', 'support_cx'],
  ['sentry', 'engineering_cloud'],
  ['vercel', 'engineering_cloud'],
  ['linear', 'engineering_cloud'],
  ['neon', 'engineering_cloud'],
  ['supabase', 'engineering_cloud'],
  ['cloudflare', 'engineering_cloud'],
  ['cloudflareworkers', 'engineering_cloud'],
  ['datadog', 'engineering_cloud'],
  ['github', 'engineering_cloud'],
  ['gitlab', 'engineering_cloud'],
  ['railway', 'engineering_cloud'],
  ['clerk', 'engineering_cloud'],
  ['digitalocean', 'engineering_cloud'],
  ['upstash', 'engineering_cloud'],
  ['grafana', 'engineering_cloud'],
  ['pagerduty', 'engineering_cloud'],
  ['honeycomb', 'engineering_cloud'],
  ['launchdarkly', 'engineering_cloud'],
  ['semgrep', 'engineering_cloud'],
  ['algolia', 'engineering_cloud'],
  ['newrelic', 'engineering_cloud'],
  ['jira', 'engineering_cloud'],
  ['googlecompute', 'engineering_cloud'],
  ['googlegke', 'engineering_cloud'],
  ['googlecloudrun', 'engineering_cloud'],
  ['googlecloudstorage', 'engineering_cloud'],
  ['googlecloudlogging', 'engineering_cloud'],
  ['googlecloudmonitoring', 'engineering_cloud'],
  ['notion', 'knowledge_docs'],
  ['granola', 'knowledge_docs'],
  ['airtable', 'knowledge_docs'],
  ['context7', 'knowledge_docs'],
  ['atlassian', 'knowledge_docs'],
  ['asana', 'knowledge_docs'],
  ['clickup', 'knowledge_docs'],
  ['monday', 'knowledge_docs'],
  ['box', 'knowledge_docs'],
  ['confluence', 'knowledge_docs'],
  ['slack', 'knowledge_docs'],
  ['google', 'knowledge_docs'],
  ['gmail', 'knowledge_docs'],
  ['googlecalendar', 'knowledge_docs'],
  ['googledrive', 'knowledge_docs'],
  ['googledocs', 'knowledge_docs'],
  ['googlesheets', 'knowledge_docs'],
  ['googlechat', 'knowledge_docs'],
  ['googletasks', 'knowledge_docs'],
  ['googleworkspace', 'knowledge_docs'],
  ['docusign', 'knowledge_docs'],
  ['figma', 'design_content'],
  ['canva', 'design_content'],
  ['miro', 'design_content'],
  ['webflow', 'design_content'],
  ['framer', 'design_content'],
  ['buildercms', 'design_content'],
  ['buildercode', 'design_content'],
  ['replo', 'design_content'],
  ['pagefly', 'design_content'],
  ['elevenlabs', 'design_content'],
  ['higgsfield', 'design_content'],
  ['sanity', 'design_content'],
  ['googleslides', 'design_content'],
  ['zapier', 'automation_research'],
  ['exa', 'automation_research'],
  ['firecrawl', 'automation_research'],
  ['cloudflarebrowser', 'automation_research'],
  ['browseruse', 'automation_research'],
  ['browserbase', 'automation_research'],
  ['make', 'automation_research'],
  ['n8n', 'automation_research'],
  ['gusto', 'other'],
  ['googlemaps', 'other'],
])

const KNOWN_SLUG_KEYWORDS: ReadonlyMap<string, readonly string[]> = new Map([
  ['stripe', ['payments', 'billing', 'invoices', 'subscriptions', 'checkout', 'finance']],
  ['paypal', ['payments', 'orders', 'invoices', 'disputes', 'checkout', 'finance']],
  ['square', ['payments', 'pos', 'orders', 'catalog', 'retail', 'commerce']],
  ['ramp', ['spend', 'expenses', 'bills', 'corporate cards', 'finance', 'budgets']],
  ['shopify', ['ecommerce', 'store', 'orders', 'products', 'customers', 'catalog']],
  ['klaviyo', ['email', 'sms', 'campaigns', 'flows', 'segments', 'lifecycle', 'ecommerce']],
  ['attio', ['crm', 'deals', 'pipeline', 'contacts', 'companies', 'sales']],
  ['resend', ['email', 'transactional', 'domains', 'deliverability', 'notifications']],
  ['hubspot', ['crm', 'contacts', 'deals', 'marketing', 'sales', 'pipeline']],
  ['posthog', ['analytics', 'product', 'funnels', 'feature flags', 'cohorts', 'events']],
  ['amplitude', ['analytics', 'product', 'retention', 'funnels', 'charts', 'cohorts']],
  ['mixpanel', ['analytics', 'events', 'retention', 'funnels', 'insights']],
  ['neon', ['postgres', 'postgresql', 'database', 'sql', 'branches']],
  ['supabase', ['postgres', 'postgresql', 'database', 'sql', 'storage', 'edge functions']],
  ['gorgias', ['helpdesk', 'support', 'tickets', 'ecommerce', 'cx', 'macros']],
  ['zendesk', ['helpdesk', 'support', 'tickets', 'cx', 'help center']],
  ['intercom', ['support', 'chat', 'conversations', 'cx', 'help center']],
  ['sentry', ['errors', 'exceptions', 'stack traces', 'observability', 'releases', 'monitoring']],
  ['vercel', ['deployments', 'hosting', 'domains', 'logs', 'nextjs', 'cloud']],
  ['linear', ['issues', 'tickets', 'sprints', 'roadmap', 'engineering', 'project management']],
  ['cloudflare', ['workers', 'edge', 'logs', 'observability', 'dns', 'cloud']],
  ['datadog', ['apm', 'metrics', 'traces', 'logs', 'monitors', 'observability']],
  ['context7', ['docs', 'documentation', 'libraries', 'frameworks', 'sdk']],
  ['github', ['git', 'code', 'pull requests', 'issues', 'repositories', 'ci']],
  ['atlassian', ['jira', 'confluence', 'issues', 'wiki', 'sprints']],
  ['jira', ['issues', 'tickets', 'sprints', 'project management']],
  ['notion', ['wiki', 'docs', 'notes', 'databases', 'knowledge base']],
  ['granola', ['meetings', 'notes', 'transcripts', 'summaries', 'action items']],
  ['airtable', ['spreadsheets', 'tables', 'bases', 'databases', 'records']],
  ['asana', ['tasks', 'projects', 'workflows', 'work management']],
  ['clickup', ['tasks', 'projects', 'docs', 'sprints', 'work management']],
  ['monday', ['boards', 'projects', 'tasks', 'work management']],
  ['box', ['files', 'documents', 'storage', 'content']],
  ['figma', ['ui', 'ux', 'design', 'frames', 'components', 'prototypes']],
  ['canva', ['graphics', 'brand', 'templates', 'creative', 'assets']],
  ['miro', ['whiteboard', 'diagrams', 'boards', 'collaboration']],
  ['webflow', ['cms', 'website', 'landing pages', 'publishing']],
  ['zapier', ['workflows', 'automation', 'webhooks', 'zaps', 'triggers']],
  ['exa', ['web search', 'research', 'crawl', 'citations', 'intelligence']],
  ['firecrawl', ['scrape', 'crawl', 'web', 'research', 'extraction']],
  ['tiktokads', ['ads', 'tiktok', 'paid social', 'ecommerce', 'shopify', 'marketing']],
  ['metaads', ['ads', 'facebook', 'instagram', 'roas', 'paid social', 'ecommerce', 'shopify']],
  ['triplewhale', ['attribution', 'roas', 'mer', 'ecommerce', 'shopify', 'analytics']],
  ['northbeam', ['attribution', 'mta', 'roas', 'ltv', 'ecommerce', 'shopify']],
  ['shipbob', ['3pl', 'fulfillment', 'inventory', 'shipping', 'logistics', 'shopify']],
  ['recharge', ['subscriptions', 'recurring', 'churn', 'cohorts', 'ecommerce', 'shopify']],
  ['skio', ['subscriptions', 'retention', 'ecommerce', 'shopify']],
  ['loopreturns', ['returns', 'exchanges', 'rma', 'ecommerce', 'shopify']],
  ['attentive', ['sms', 'messaging', 'campaigns', 'lifecycle', 'ecommerce', 'shopify']],
  ['postscript', ['sms', 'marketing', 'ecommerce', 'shopify']],
  ['yotpo', ['reviews', 'ugc', 'loyalty', 'ecommerce', 'shopify']],
  ['railway', ['cloud', 'deployments', 'hosting', 'containers', 'devex']],
  ['clerk', ['auth', 'identity', 'users', 'organizations', 'devex']],
  ['elevenlabs', ['voice', 'audio', 'tts', 'media', 'ai']],
  ['higgsfield', ['video', 'image', 'generative', 'creative', 'media']],
  ['stripelink', ['link', 'stripe', 'payments', 'balances', 'financial']],
  ['shop', ['shop', 'shopify', 'catalog', 'shopping', 'ecommerce']],
  ['dataforseo', ['seo', 'serp', 'keywords', 'backlinks', 'search marketing']],
  ['fullstory', ['session replay', 'ux', 'behavior', 'conversion', 'analytics']],
  ['digitalocean', ['cloud', 'droplets', 'kubernetes', 'databases', 'infra']],
  ['gusto', ['payroll', 'hr', 'people', 'finance', 'operations']],
  ['upstash', ['redis', 'cache', 'qstash', 'vector', 'serverless']],
  ['clickhouse', ['clickhouse', 'olap', 'warehouse', 'sql', 'analytics']],
  ['robinhood', ['finance', 'investing', 'portfolio', 'quotes', 'brokerage']],
  ['cloudflarebrowser', ['browser', 'headless', 'screenshots', 'cloudflare', 'scraping']],
  ['cloudflareworkers', ['cloudflare', 'workers', 'r2', 'kv', 'd1', 'edge']],
  ['grafana', ['observability', 'metrics', 'dashboards', 'prometheus', 'loki']],
  ['pagerduty', ['incidents', 'on-call', 'alerts', 'sre']],
  ['honeycomb', ['observability', 'tracing', 'opentelemetry', 'slo']],
  ['launchdarkly', ['feature flags', 'experiments', 'releases', 'rollouts']],
  ['gitlab', ['git', 'repositories', 'merge requests', 'ci', 'devex']],
  ['semgrep', ['security', 'sast', 'appsec', 'code scanning']],
  ['sanity', ['cms', 'headless', 'content', 'documents', 'groq']],
  ['algolia', ['search', 'indexing', 'catalog search', 'ecommerce']],
  ['twilio', ['sms', 'voice', 'messaging', 'communications']],
  ['newrelic', ['observability', 'apm', 'nrql', 'metrics', 'alerts']],
  ['ahrefs', ['seo', 'backlinks', 'keywords', 'organic', 'search', 'marketing']],
  ['gmail', ['google', 'google workspace', 'email', 'inbox', 'messages']],
  ['googledrive', ['google', 'google workspace', 'drive', 'files', 'storage']],
  ['googlecalendar', ['google', 'google workspace', 'calendar', 'events', 'meetings']],
  ['googledocs', ['google', 'google workspace', 'documents', 'docs', 'writing']],
  ['googlesheets', ['google', 'google workspace', 'spreadsheets', 'sheets', 'tables']],
  ['googleslides', ['google', 'google workspace', 'slides', 'presentations', 'decks']],
  ['googlechat', ['google', 'google workspace', 'chat', 'messaging', 'spaces']],
  ['googletasks', ['google', 'google workspace', 'tasks', 'todos', 'productivity']],
  ['googleworkspace', ['google', 'google workspace', 'gmail', 'drive', 'calendar']],
  ['googleads', ['google', 'ads', 'paid search', 'ppc', 'roas', 'campaigns']],
  ['googleanalytics', ['google', 'ga4', 'analytics', 'traffic', 'attribution']],
  ['googlebigquery', ['google', 'bigquery', 'warehouse', 'sql', 'bi', 'gcp']],
  ['googlesearchconsole', ['google', 'seo', 'search console', 'organic', 'indexing']],
  ['googlemerchant', ['google', 'merchant center', 'shopping', 'product feeds', 'ecommerce']],
  ['googlemaps', ['google', 'maps', 'places', 'geo', 'routing', 'location']],
  ['googlecompute', ['google', 'gcp', 'compute', 'vms', 'cloud', 'infrastructure']],
  ['googlegke', ['google', 'gcp', 'gke', 'kubernetes', 'containers', 'cloud']],
  ['googlecloudrun', ['google', 'gcp', 'cloud run', 'serverless', 'deployments']],
  ['googlecloudstorage', ['google', 'gcp', 'gcs', 'buckets', 'object storage']],
  ['googlecloudlogging', ['google', 'gcp', 'logging', 'observability', 'logs']],
  ['googlecloudmonitoring', ['google', 'gcp', 'monitoring', 'metrics', 'alerts']],
  ['slack', ['slack', 'chat', 'channels', 'messages', 'team', 'collaboration']],
  ['browseruse', ['browser', 'automation', 'web', 'agents', 'scraping', 'research']],
  ['browserbase', ['browser', 'stagehand', 'headless', 'automation', 'web']],
  ['tinybird', ['tinybird', 'clickhouse', 'realtime', 'sql', 'analytics', 'pipes']],
  ['shopifystorefront', ['shopify', 'ecommerce', 'storefront', 'ucp', 'catalog', 'products']],
  [
    'shopifyadmin',
    ['shopify', 'admin', 'orders', 'products', 'inventory', 'customers', 'ecommerce'],
  ],
  ['youtube', ['youtube', 'google', 'video', 'creator', 'analytics', 'channel', 'social']],
  [
    'pinterestads',
    ['pinterest', 'ads', 'paid social', 'campaigns', 'roas', 'ecommerce', 'shopify'],
  ],
  ['okendo', ['okendo', 'reviews', 'ugc', 'loyalty', 'ecommerce', 'shopify']],
  ['databricks', ['databricks', 'lakehouse', 'sql', 'unity catalog', 'warehouse']],
  ['tapcart', ['tapcart', 'mobile-app', 'push', 'storefront', 'ecommerce', 'shopify']],
  ['buildercms', ['builder', 'cms', 'landing-pages', 'headless', 'ecommerce', 'shopify']],
  ['buildercode', ['builder', 'design-system', 'components', 'code', 'ecommerce', 'shopify']],
  ['loyaltylion', ['loyaltylion', 'loyalty', 'rewards', 'retention', 'ecommerce', 'shopify']],
  ['shiphero', ['shiphero', 'wms', 'fulfillment', 'inventory', '3pl', 'logistics', 'shopify']],
  ['fairing', ['fairing', 'surveys', 'post-purchase', 'attribution', 'ecommerce', 'shopify']],
  ['sourcemedium', ['sourcemedium', 'warehouse', 'bi', 'analytics', 'ecommerce', 'shopify']],
  ['grin', ['grin', 'creator', 'influencer', 'affiliate', 'ecommerce', 'shopify']],
  ['xero', ['xero', 'accounting', 'finance', 'invoices', 'pnl', 'ecommerce', 'shopify']],
  ['braze', ['braze', 'lifecycle', 'email', 'sms', 'push', 'crm', 'ecommerce']],
  ['richpanel', ['richpanel', 'support', 'helpdesk', 'tickets', 'cx', 'ecommerce', 'shopify']],
  ['replo', ['replo', 'landing-pages', 'cro', 'storefront', 'ecommerce', 'shopify']],
  ['pagefly', ['pagefly', 'landing-pages', 'cro', 'storefront', 'ecommerce', 'shopify']],
  ['kustomer', ['kustomer', 'support', 'crm', 'helpdesk', 'cx', 'ecommerce', 'shopify']],
  ['junip', ['junip', 'reviews', 'ugc', 'ratings', 'ecommerce', 'shopify']],
  ['shippo', ['shippo', 'shipping', 'carriers', 'labels', 'tracking', 'ecommerce', 'shopify']],
  [
    'aftership',
    ['aftership', 'tracking', 'returns', 'post-purchase', 'shipping', 'ecommerce', 'shopify'],
  ],
  ['omnisend', ['omnisend', 'email', 'sms', 'campaigns', 'automations', 'ecommerce', 'shopify']],
  [
    'polaranalytics',
    ['polar-analytics', 'bi', 'attribution', 'mer', 'cac', 'ecommerce', 'shopify'],
  ],
  [
    'knocommerce',
    ['knocommerce', 'surveys', 'post-purchase', 'attribution', 'ecommerce', 'shopify'],
  ],
  ['avalaraavatax', ['avalara', 'avatax', 'tax', 'compliance', 'finance', 'ecommerce', 'shopify']],
  [
    'avalarareturns',
    ['avalara', 'tax-returns', 'filings', 'compliance', 'finance', 'ecommerce', 'shopify'],
  ],
  [
    'superfiliate',
    ['superfiliate', 'affiliate', 'creator', 'influencer', 'referrals', 'ecommerce', 'shopify'],
  ],
  [
    'intelligems',
    ['intelligems', 'ab-testing', 'cro', 'pricing', 'experiments', 'ecommerce', 'shopify'],
  ],
  [
    'rebuy',
    ['rebuy', 'personalization', 'recommendations', 'smart-cart', 'upsell', 'ecommerce', 'shopify'],
  ],
  [
    'shipstation',
    ['shipstation', 'shipping', 'fulfillment', 'labels', 'carriers', '3pl', 'ecommerce', 'shopify'],
  ],
  ['smile', ['smile', 'loyalty', 'rewards', 'vip', 'points', 'retention', 'ecommerce', 'shopify']],
  ['judgeme', ['judgeme', 'reviews', 'ugc', 'ratings', 'social-proof', 'ecommerce', 'shopify']],
  [
    'loopsubscriptions',
    ['loop', 'subscriptions', 'recurring', 'retention', 'churn', 'ecommerce', 'shopify'],
  ],
  [
    'shopifyadminoauth',
    ['shopify', 'admin', 'oauth', 'orders', 'products', 'customers', 'inventory', 'ecommerce'],
  ],
  [
    'quickbooks',
    [
      'quickbooks',
      'intuit',
      'accounting',
      'finance',
      'pnl',
      'balance-sheet',
      'invoices',
      'ecommerce',
    ],
  ],
  [
    'impact',
    [
      'impact',
      'affiliate',
      'partnerships',
      'creators',
      'attribution',
      'promo-codes',
      'ecommerce',
      'shopify',
    ],
  ],
  [
    'cin7core',
    [
      'cin7',
      'dear',
      'erp',
      'inventory',
      'wms',
      'purchase-orders',
      'wholesale',
      'ecommerce',
      'shopify',
    ],
  ],
  ['archwayrustservice', ['rust', 'rmcp', 'internal', 'compute', 'commerce', 'analytics']],
])

function normalizeCatalogLookupSlug(slug: string): string {
  const lower = slug.trim().toLowerCase()
  const stripped = lower.replace(/-mcp$/, '')
  return stripped || lower
}

/** Returns display metadata for a connector domain category (prototype-safe). */
export function getConnectDomainCategoryMeta(
  category: ConnectDomainCategory
): ConnectDomainCategoryMeta {
  return (
    DOMAIN_CATEGORY_META_BY_ID.get(category) ?? {
      id: 'other',
      label: 'Other Connectors',
      shortLabel: 'Other',
    }
  )
}

/** Resolves a connector's domain category from trust class, explicit metadata, or canonical slug map. */
export function resolveConnectDomainCategory(
  slug: string,
  trustClass: ConnectTrustClass,
  explicit?: ConnectDomainCategory
): ConnectDomainCategory {
  if (trustClass === 'internal_service') return 'internal'
  if (explicit && DOMAIN_CATEGORY_META_BY_ID.has(explicit)) return explicit
  const normalized = normalizeCatalogLookupSlug(slug)
  const exact = KNOWN_SLUG_DOMAIN_CATEGORIES.get(normalized)
  if (exact) return exact
  const compact = normalized.replace(/[-_]/g, '')
  return KNOWN_SLUG_DOMAIN_CATEGORIES.get(compact) ?? 'other'
}

function resolveSearchKeywords(
  slug: string,
  domainCategory: ConnectDomainCategory,
  explicitTags?: readonly string[]
): readonly string[] {
  const normalized = normalizeCatalogLookupSlug(slug)
  const compact = normalized.replace(/[-_]/g, '')
  const known = KNOWN_SLUG_KEYWORDS.get(normalized) ?? KNOWN_SLUG_KEYWORDS.get(compact) ?? []
  const meta = getConnectDomainCategoryMeta(domainCategory)
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of [meta.label, meta.shortLabel, ...(explicitTags ?? []), ...known]) {
    const clean = raw.trim().toLowerCase()
    if (clean && !seen.has(clean)) {
      seen.add(clean)
      out.push(clean)
    }
  }
  return out
}

const KNOWN_SHORT_DESCRIPTIONS: ReadonlyMap<string, string> = new Map([
  ['notion', 'Search pages, databases, and workspace documentation'],
  ['sentry', 'Inspect issues, stack traces, and release health'],
  ['figma', 'Read design files, frames, and component specs'],
  ['stripe', 'Inspect customers, invoices, and payment activity'],
  ['archway-rust-service', 'Signed internal Rust MCP service endpoint'],
])

const CONNECTION_PRIORITY: Readonly<Record<ConnectConnectionRecord['status'], number>> = {
  verified: 3,
  reauth_required: 2,
  revoked: 1,
}

const SERVER_STATUS_PRIORITY: Readonly<Record<Exclude<ConnectServerStatus, 'revoked'>, number>> = {
  active: 2,
  disabled: 1,
}

const STATE_SORT_RANK: Readonly<Record<ConnectCatalogState, number>> = {
  connected: 0,
  reauth_required: 1,
  needs_auth: 2,
  available: 3,
  disabled: 4,
}

type NonRevokedServer = ConnectServerRecord & { readonly status: 'active' | 'disabled' }

function parseHostname(raw: string): string | null {
  try {
    return new URL(raw).hostname || null
  } catch {
    return null
  }
}

function resolveShortDescription(
  slug: string,
  preset: ConnectCanaryPreset | null,
  server: ConnectServerRecord | null
): string {
  const known = KNOWN_SHORT_DESCRIPTIONS.get(slug)
  if (known) return known

  const rawPresetDesc = preset?.description?.trim()
  if (rawPresetDesc) {
    const firstSentence = (rawPresetDesc.split(/\.\s+/)[0] ?? rawPresetDesc)
      .replace(/\.+$/, '')
      .trim()
    if (firstSentence) {
      return firstSentence.length > 96 ? `${firstSentence.slice(0, 93).trimEnd()}…` : firstSentence
    }
  }

  const trustClass = server?.trustClass ?? preset?.trustClass
  const endpoint = server?.endpointUrl ?? preset?.endpointUrl
  const host = endpoint ? parseHostname(endpoint) : null
  if (host) {
    return trustClass === 'internal_service'
      ? `Internal service at ${host}`
      : `MCP server at ${host}`
  }

  return trustClass === 'internal_service' ? 'Internal MCP service' : 'External MCP connector'
}

function resolveLifecycleState(
  server: ConnectServerRecord | null,
  connection: ConnectConnectionRecord | null
): ConnectCatalogState {
  if (!server) return 'available'
  if (server.status === 'disabled') return 'disabled'
  if (connection?.status === 'verified') return 'connected'
  if (connection?.status === 'reauth_required') return 'reauth_required'
  return 'needs_auth'
}

function indexActiveConnections(connections: readonly ConnectConnectionRecord[]): {
  readonly byServerId: ReadonlyMap<string, readonly ConnectConnectionRecord[]>
  readonly byConnectionId: ReadonlyMap<string, ConnectConnectionRecord>
} {
  const byServerId = new Map<string, ConnectConnectionRecord[]>()
  const byConnectionId = new Map<string, ConnectConnectionRecord>()
  for (const conn of connections) {
    if (conn.status === 'revoked') continue
    byConnectionId.set(conn.connectionId, conn)
    const list = byServerId.get(conn.serverId)
    if (list) {
      list.push(conn)
    } else {
      byServerId.set(conn.serverId, [conn])
    }
  }
  for (const list of byServerId.values()) {
    list.sort((a, b) => {
      const priorityDiff = CONNECTION_PRIORITY[b.status] - CONNECTION_PRIORITY[a.status]
      return priorityDiff !== 0 ? priorityDiff : b.revision - a.revision
    })
  }
  return { byServerId, byConnectionId }
}

function indexGrantsByServer(
  grants: readonly ConnectGrantRecord[],
  activeConnById: ReadonlyMap<string, ConnectConnectionRecord>,
  referenceNowMs: number
): {
  readonly grantsByServerId: ReadonlyMap<string, readonly ConnectGrantRecord[]>
  readonly activeGrantCountByServerId: ReadonlyMap<string, number>
} {
  const grantsByServerId = new Map<string, ConnectGrantRecord[]>()
  const activeGrantCountByServerId = new Map<string, number>()

  for (const grant of grants) {
    if (grant.revoked) continue
    const conn = activeConnById.get(grant.connectionId)
    if (!conn) continue
    const list = grantsByServerId.get(conn.serverId)
    if (list) {
      list.push(grant)
    } else {
      grantsByServerId.set(conn.serverId, [grant])
    }
    if (
      grant.connectionRevision === conn.revision &&
      !isConnectGrantExpired(grant, referenceNowMs)
    ) {
      activeGrantCountByServerId.set(
        conn.serverId,
        (activeGrantCountByServerId.get(conn.serverId) ?? 0) + 1
      )
    }
  }

  return { grantsByServerId, activeGrantCountByServerId }
}

function indexActiveServersBySlug(
  servers: readonly ConnectServerRecord[]
): ReadonlyMap<string, NonRevokedServer> {
  const map = new Map<string, NonRevokedServer>()
  for (const server of servers) {
    if (server.status === 'revoked') continue
    const activeServer: NonRevokedServer = { ...server, status: server.status }
    const existing = map.get(activeServer.slug)
    if (
      !existing ||
      SERVER_STATUS_PRIORITY[activeServer.status] > SERVER_STATUS_PRIORITY[existing.status] ||
      (existing.status === activeServer.status && activeServer.revision > existing.revision)
    ) {
      map.set(activeServer.slug, activeServer)
    }
  }
  return map
}

export interface ConnectCatalogOptions {
  readonly now?: Date | string | number
}

function resolveReferenceTimestampMs(now?: Date | string | number): number {
  if (now === undefined) return Date.now()
  if (now instanceof Date) return now.getTime()
  if (typeof now === 'string') return Date.parse(now)
  return now
}

/**
 * Returns true when a grant's `expiresAt` timestamp is at or before `now` (defaults to
 * `Date.now()`). Unparseable timestamps return `false`.
 */
export function isConnectGrantExpired(
  grant: Pick<ConnectGrantRecord, 'expiresAt'>,
  now?: Date | string | number
): boolean {
  const expiresMs = Date.parse(grant.expiresAt)
  const nowMs = resolveReferenceTimestampMs(now)
  if (!Number.isFinite(expiresMs) || !Number.isFinite(nowMs)) return false
  return expiresMs <= nowMs
}

function buildCatalogItem(
  slug: string,
  preset: ConnectCanaryPreset | null,
  server: ConnectServerRecord | null,
  connectionsByServerId: ReadonlyMap<string, readonly ConnectConnectionRecord[]>,
  grantsByServerId: ReadonlyMap<string, readonly ConnectGrantRecord[]>,
  activeGrantCountByServerId: ReadonlyMap<string, number>
): ConnectCatalogItem {
  const serverConnections = server ? (connectionsByServerId.get(server.serverId) ?? []) : []
  const connection = serverConnections[0] ?? null
  const grants =
    server && serverConnections.length ? (grantsByServerId.get(server.serverId) ?? []) : []
  const activeGrantCount =
    server && serverConnections.length ? (activeGrantCountByServerId.get(server.serverId) ?? 0) : 0
  const trustClass = server?.trustClass ?? preset?.trustClass ?? 'external_oauth'
  const authMode = server?.authMode ?? preset?.authMode ?? 'oauth21_cimd'
  const category: ConnectCatalogCategory =
    trustClass === 'internal_service' ? 'internal_service' : 'external_mcp'
  const domainCategory = resolveConnectDomainCategory(
    slug,
    trustClass,
    server?.domainCategory ?? preset?.domainCategory
  )
  const searchKeywords = resolveSearchKeywords(slug, domainCategory, server?.tags ?? preset?.tags)

  return {
    key: slug,
    slug,
    displayName: server?.displayName ?? preset?.displayName ?? slug,
    shortDescription: resolveShortDescription(slug, preset, server),
    category,
    domainCategory,
    searchKeywords,
    state: resolveLifecycleState(server, connection),
    preset,
    server,
    connection,
    connections: serverConnections,
    grants,
    activeGrantCount,
    allowedReadTools: server ? server.allowedReadTools : (preset?.allowedReadTools ?? []),
    allowedWriteTools: server ? server.allowedWriteTools : (preset?.allowedWriteTools ?? []),
    endpointUrl: server?.endpointUrl ?? preset?.endpointUrl ?? '',
    authMode,
    trustClass,
    staticOAuthProvider: server?.oauthStaticProvider ?? preset?.staticOAuthProvider ?? null,
    ...(preset?.staticOAuthConfigured !== undefined
      ? { staticOAuthConfigured: preset.staticOAuthConfigured }
      : {}),
    requiresCustomEndpoint: preset?.requiresCustomEndpoint === true,
    ...(preset?.endpointPlaceholder ? { endpointPlaceholder: preset.endpointPlaceholder } : {}),
    timeoutMs: server?.timeoutMs ?? preset?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    maxResponseBytes:
      server?.maxResponseBytes ?? preset?.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES,
  }
}

export function buildConnectCatalog(
  input: ConnectCatalogInput,
  options?: ConnectCatalogOptions
): readonly ConnectCatalogItem[] {
  const referenceNowMs = resolveReferenceTimestampMs(options?.now)
  const { byServerId: connectionsByServerId, byConnectionId: activeConnById } =
    indexActiveConnections(input.connections)
  const { grantsByServerId, activeGrantCountByServerId } = indexGrantsByServer(
    input.grants,
    activeConnById,
    referenceNowMs
  )
  const serverBySlug = indexActiveServersBySlug(input.servers)
  const seenSlugs = new Set<string>()
  const ordered: Array<{ readonly order: number; readonly item: ConnectCatalogItem }> = []

  for (const preset of input.presets) {
    if (seenSlugs.has(preset.slug)) continue
    seenSlugs.add(preset.slug)
    const server = serverBySlug.get(preset.slug) ?? null
    ordered.push({
      order: ordered.length,
      item: buildCatalogItem(
        preset.slug,
        preset,
        server,
        connectionsByServerId,
        grantsByServerId,
        activeGrantCountByServerId
      ),
    })
  }

  for (const server of input.servers) {
    if (server.status === 'revoked' || seenSlugs.has(server.slug)) continue
    seenSlugs.add(server.slug)
    const canonicalServer = serverBySlug.get(server.slug) ?? server
    ordered.push({
      order: ordered.length,
      item: buildCatalogItem(
        canonicalServer.slug,
        null,
        canonicalServer,
        connectionsByServerId,
        grantsByServerId,
        activeGrantCountByServerId
      ),
    })
  }

  ordered.sort((a, b) => {
    const rankDiff = STATE_SORT_RANK[a.item.state] - STATE_SORT_RANK[b.item.state]
    return rankDiff !== 0 ? rankDiff : a.order - b.order
  })

  return ordered.map((entry) => entry.item)
}

export function filterConnectCatalog(
  items: readonly ConnectCatalogItem[],
  filter: ConnectCatalogFilter,
  query: string,
  domainCategory: ConnectDomainCategoryFilter = 'all'
): readonly ConnectCatalogItem[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0)

  return items.filter((item) => {
    if (filter === 'connected' && item.state !== 'connected' && item.state !== 'reauth_required') {
      return false
    }
    if (filter === 'available' && item.state !== 'available' && item.state !== 'needs_auth') {
      return false
    }
    if (domainCategory !== 'all' && item.domainCategory !== domainCategory) {
      return false
    }
    if (tokens.length === 0) return true

    const name = item.displayName.toLowerCase()
    const slug = item.slug.toLowerCase()
    const desc = item.shortDescription.toLowerCase()
    const categoryMeta = getConnectDomainCategoryMeta(item.domainCategory)
    const categoryLabel = categoryMeta.label.toLowerCase()

    return tokens.every(
      (token) =>
        name.includes(token) ||
        slug.includes(token) ||
        desc.includes(token) ||
        categoryLabel.includes(token) ||
        item.searchKeywords.some((kw) => kw.includes(token)) ||
        item.connections.some(
          (conn) =>
            (conn.accountLabel?.toLowerCase().includes(token) ?? false) ||
            (conn.accountSlug?.toLowerCase().includes(token) ?? false) ||
            (conn.upstreamAccountId?.toLowerCase().includes(token) ?? false) ||
            conn.subject.toLowerCase().includes(token)
        ) ||
        item.allowedReadTools.some((tool) => tool.toLowerCase().includes(token)) ||
        item.allowedWriteTools.some((tool) => tool.toLowerCase().includes(token))
    )
  })
}

/**
 * Counts connectors by domain category in canonical display order, omitting empty categories.
 */
export function countConnectDomainCategories(
  items: readonly ConnectCatalogItem[]
): readonly ConnectDomainCategoryCount[] {
  const counts = new Map<ConnectDomainCategory, number>()
  for (const item of items) {
    counts.set(item.domainCategory, (counts.get(item.domainCategory) ?? 0) + 1)
  }
  const out: ConnectDomainCategoryCount[] = []
  for (const meta of CONNECT_DOMAIN_CATEGORIES) {
    const count = counts.get(meta.id) ?? 0
    if (count > 0) {
      out.push({
        category: meta.id,
        label: meta.label,
        shortLabel: meta.shortLabel,
        count,
      })
    }
  }
  return out
}

/**
 * Counts total, connected (`connected` + `reauth_required`), and available
 * (`available` + `needs_auth`) items in a Connect catalog.
 */
export function countConnectCatalogBuckets(
  items: readonly ConnectCatalogItem[]
): ConnectCatalogCounts {
  let connected = 0
  let available = 0

  for (const item of items) {
    if (item.state === 'connected' || item.state === 'reauth_required') {
      connected += 1
    } else if (item.state === 'available' || item.state === 'needs_auth') {
      available += 1
    }
  }

  return {
    all: items.length,
    connected,
    available,
  }
}

/**
 * Formats an ISO timestamp as a short UTC date (`Mon D, YYYY`) deterministically across SSR,
 * client hydration, and CI timezones, falling back to the raw string when invalid.
 */
export function formatConnectShortDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export interface ConnectPolicyLimitsInput {
  readonly timeoutMs?: number
  readonly maxResponseBytes?: number
}

/**
 * Checks whether a Connect MCP tool name matches the allowed ASCII identifier charset and length.
 */
export function isValidConnectToolName(tool: string): boolean {
  return typeof tool === 'string' && CONNECT_TOOL_NAME_RE.test(tool)
}

/**
 * Validates Connect server timeout (`500`–`120000` ms) and response cap (`4096`–`2097152` bytes)
 * bounds, returning a human-readable error message or `null` when valid.
 */
export function validateConnectPolicyLimits(input: ConnectPolicyLimitsInput): string | null {
  if (
    input.timeoutMs !== undefined &&
    (!Number.isFinite(input.timeoutMs) || input.timeoutMs < 500 || input.timeoutMs > 120_000)
  ) {
    return 'Timeout must be between 0.5 and 120 seconds.'
  }
  if (
    input.maxResponseBytes !== undefined &&
    (!Number.isFinite(input.maxResponseBytes) ||
      input.maxResponseBytes < 4096 ||
      input.maxResponseBytes > 2 * 1024 * 1024)
  ) {
    return 'Response cap must be between 4 and 2048 KiB.'
  }
  return null
}

/** Returns the human-readable account label for a connection, falling back to subject or slug. */
export function formatConnectAccountLabel(
  connection: Pick<ConnectConnectionRecord, 'accountLabel' | 'accountSlug' | 'subject'>
): string {
  const label = connection.accountLabel?.trim()
  if (label && label.length > 0) return label
  const subject = connection.subject.trim()
  if (subject.length > 0) return subject
  const slug = connection.accountSlug?.trim()
  return slug && slug.length > 0 ? slug : 'default'
}

/** Deterministically slugifies a human-readable account label into a valid `accountSlug`. */
export function slugifyConnectAccountLabel(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/, '')
  return cleaned && CONNECT_ACCOUNT_SLUG_RE.test(cleaned) ? cleaned : 'default'
}

/** Deterministically slugifies a Connector Profile display name into a valid `slug`. */
export function slugifyConnectProfileName(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+/, '')
    .replace(/-+$/, '')
    .slice(0, 64)
    .replace(/-+$/, '')
  return cleaned && CONNECT_PROFILE_SLUG_RE.test(cleaned) ? cleaned : ''
}

export function isValidConnectAccountSlug(slug: string): boolean {
  return CONNECT_ACCOUNT_SLUG_RE.test(slug)
}

export function isValidConnectProfileSlug(slug: string): boolean {
  return CONNECT_PROFILE_SLUG_RE.test(slug)
}

export function isValidConnectAliasPrefix(alias: string): boolean {
  return (
    CONNECT_ALIAS_PREFIX_RE.test(alias) &&
    !RESERVED_ALIAS_PREFIXES.has(alias) &&
    !alias.includes('__')
  )
}

export function isValidConnectPrincipalId(principalId: string): boolean {
  return CONNECT_PRINCIPAL_ID_RE.test(principalId)
}

/** True when a Connector Profile assignment has a finite `expiresAt` at or before `now`. */
export function isConnectProfileAssignmentExpired(
  assignment: Pick<ConnectProfileAssignmentRecord, 'expiresAt'>,
  now?: Date | string | number
): boolean {
  if (!assignment.expiresAt) return false
  const expiresMs = Date.parse(assignment.expiresAt)
  const nowMs = resolveReferenceTimestampMs(now)
  if (!Number.isFinite(expiresMs) || !Number.isFinite(nowMs)) return false
  return expiresMs <= nowMs
}

/** Counts bindings whose pinned connection revision lags the live connection revision. */
export function countStaleProfilePins(profile: Pick<ConnectProfileRecord, 'bindings'>): number {
  let stale = 0
  for (const b of profile.bindings) {
    if (
      b.pinnedConnectionRevision !== null &&
      b.connectionRevision !== undefined &&
      b.pinnedConnectionRevision !== b.connectionRevision
    ) {
      stale += 1
    }
  }
  return stale
}

export interface ConnectProfileAssignmentCounts {
  readonly bots: number
  readonly users: number
  readonly roles: number
  readonly total: number
}

/** Counts active (non-revoked, non-expired) assignments on a Connector Profile by principal type. */
export function countProfileAssignmentsByType(
  profile: Pick<ConnectProfileRecord, 'assignments'>,
  now?: Date | string | number
): ConnectProfileAssignmentCounts {
  let bots = 0
  let users = 0
  let roles = 0
  for (const a of profile.assignments) {
    if (a.revoked || isConnectProfileAssignmentExpired(a, now)) continue
    if (a.principalType === 'bot_instance') bots += 1
    else if (a.principalType === 'org_user') users += 1
    else if (a.principalType === 'org_role') roles += 1
  }
  return { bots, users, roles, total: bots + users + roles }
}

export interface PartitionedConnectDiscoveredTools {
  readonly readTools: readonly string[]
  readonly writeTools: readonly string[]
  readonly descriptions: ReadonlyMap<string, string>
}

/**
 * Validates and partitions a live-synced upstream tool catalog with fail-closed precedence:
 * write classification (`suggestedWriteTools`, `suggestedAccess: 'write'`, or `destructiveHint`)
 * always wins on overlap, and non-string or invalid tool names are dropped.
 */
export function partitionDiscoveredConnectTools(
  catalog: ConnectDiscoveredCatalog
): PartitionedConnectDiscoveredTools {
  const writeTools: string[] = []
  const writeSet = new Set<string>()
  const addWrite = (name: unknown) => {
    if (typeof name === 'string' && isValidConnectToolName(name) && !writeSet.has(name)) {
      writeSet.add(name)
      writeTools.push(name)
    }
  }

  if (catalog && typeof catalog === 'object') {
    if (Array.isArray(catalog.suggestedWriteTools)) {
      for (const name of catalog.suggestedWriteTools) {
        addWrite(name)
      }
    }
    if (Array.isArray(catalog.tools)) {
      for (const tool of catalog.tools) {
        if (
          tool &&
          typeof tool === 'object' &&
          (tool.suggestedAccess === 'write' || tool.destructiveHint === true)
        ) {
          addWrite(tool.name)
        }
      }
    }
  }

  const readTools: string[] = []
  const readSet = new Set<string>()
  if (catalog && typeof catalog === 'object' && Array.isArray(catalog.suggestedReadTools)) {
    for (const name of catalog.suggestedReadTools) {
      if (
        typeof name === 'string' &&
        isValidConnectToolName(name) &&
        !writeSet.has(name) &&
        !readSet.has(name)
      ) {
        readSet.add(name)
        readTools.push(name)
      }
    }
  }

  const descriptions = new Map<string, string>()
  if (catalog && typeof catalog === 'object' && Array.isArray(catalog.tools)) {
    for (const tool of catalog.tools) {
      if (
        tool &&
        typeof tool === 'object' &&
        typeof tool.name === 'string' &&
        isValidConnectToolName(tool.name) &&
        typeof tool.description === 'string'
      ) {
        const cleaned = sanitizeConnectToolDescription(tool.description)
        if (cleaned.length > 0) {
          descriptions.set(tool.name, cleaned)
        }
      }
    }
  }

  return { readTools, writeTools, descriptions }
}

/**
 * Validates an upstream MCP tool name against the canonical gateway syntax
 * (`mcp-server` `UPSTREAM_TOOL_NAME_RE`, excluding `__` namespace delimiters).
 */
export function isValidUpstreamToolName(name: string): boolean {
  return UPSTREAM_TOOL_NAME_RE.test(name) && !name.includes('__')
}

function isForbiddenDescriptionCode(code: number): boolean {
  return (
    code <= 0x1f ||
    (code >= 0x7f && code <= 0x9f) ||
    code === 0x00ad ||
    code === 0x061c ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2060 && code <= 0x2064) ||
    (code >= 0x2066 && code <= 0x2069) ||
    (code >= 0xe0000 && code <= 0xe007f)
  )
}

/**
 * Removes C0/C1 control characters, zero-width controls, and Unicode bidirectional formatting
 * controls from upstream tool descriptions and caps length at 512 code points without splitting
 * surrogate pairs.
 */
export function sanitizeConnectToolDescription(raw: string): string {
  let out = ''
  let count = 0
  let prevSpace = true
  for (const ch of raw) {
    if (count >= MAX_TOOL_DESCRIPTION_CHARS) break
    const code = ch.codePointAt(0) ?? 0
    const isSpace = isForbiddenDescriptionCode(code) || /\s/.test(ch)
    if (isSpace) {
      if (!prevSpace) {
        out += ' '
        count += 1
        prevSpace = true
      }
    } else {
      out += ch
      count += 1
      prevSpace = false
    }
  }
  return out.trimEnd()
}

/**
 * Verifies that a live-synced upstream tool catalog belongs to a currently verified connection
 * on `connector` with matching `connectionId`, `connectionRevision`, and `serverId`.
 */
export function matchesVerifiedConnectDiscovery(
  connector: Pick<ConnectCatalogItem, 'connections' | 'server'>,
  catalog: ConnectDiscoveredCatalog | null | undefined
): catalog is ConnectDiscoveredCatalog {
  if (!catalog || typeof catalog !== 'object') return false
  if (typeof catalog.connectionId !== 'string' || catalog.connectionId.length === 0) return false
  if (typeof catalog.serverId !== 'string' || catalog.serverId.length === 0) return false
  if (
    typeof catalog.connectionRevision !== 'number' ||
    !Number.isFinite(catalog.connectionRevision)
  ) {
    return false
  }
  if (!connector.server || connector.server.serverId !== catalog.serverId) {
    return false
  }
  return connector.connections.some(
    (conn) =>
      conn.status === 'verified' &&
      conn.connectionId === catalog.connectionId &&
      conn.revision === catalog.connectionRevision &&
      conn.serverId === catalog.serverId
  )
}

/**
 * Counts valid live-synced tools from a verified connection on `connector` that are not yet
 * persisted in `allowedReadTools` or `allowedWriteTools`. Returns `0` when the catalog is absent
 * or fails connection, revision, or server matching.
 */
export function countUnsavedDiscoveredConnectTools(
  connector: Pick<
    ConnectCatalogItem,
    'allowedReadTools' | 'allowedWriteTools' | 'connections' | 'server'
  >,
  catalog: ConnectDiscoveredCatalog | null | undefined
): number {
  if (!matchesVerifiedConnectDiscovery(connector, catalog)) return 0

  const saved = new Set<string>([...connector.allowedReadTools, ...connector.allowedWriteTools])
  const { readTools, writeTools } = partitionDiscoveredConnectTools(catalog)
  let unsaved = 0
  for (const name of readTools) {
    if (!saved.has(name)) unsaved += 1
  }
  for (const name of writeTools) {
    if (!saved.has(name)) unsaved += 1
  }
  return unsaved
}
