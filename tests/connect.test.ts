import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('@archwayai/ui Connect URL helpers enforce fail-closed public HTTPS validation', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')

  assert.equal(connect.isSafeConnectHttpsUrl, helpers.isSafeConnectHttpsUrl)
  assert.equal(connect.normalizeSafeConnectUrl, helpers.normalizeSafeConnectUrl)

  // Valid public HTTPS recovery URLs pass and serialize canonically.
  assert.equal(
    helpers.isSafeConnectHttpsUrl('https://app.archwayai.com/connect/federation?server=notion'),
    true
  )
  assert.equal(
    helpers.normalizeSafeConnectUrl('https://app.archwayai.com/connect/federation?server=notion'),
    'https://app.archwayai.com/connect/federation?server=notion'
  )
  assert.equal(
    helpers.isSafeConnectHttpsUrl('https://connect.archway.dev:8443/connect/federation?server=a'),
    true
  )

  // Unsafe schemes, non-canonical prefixes, userinfo, fragments, port 0, Unicode/control chars,
  // backslashes, trailing dots, IDN/punycode, localhost/internal, and IP literals fail closed.
  const unsafeUrls = [
    '',
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'http://app.archwayai.com/connect/federation?server=notion',
    'https:app.archwayai.com/connect',
    'https:///app.archwayai.com/connect',
    'https:@app.archwayai.com/connect',
    'https::@app.archwayai.com/connect',
    'https:///@app.archwayai.com/connect',
    'https://user:pass@app.archwayai.com/connect/federation',
    'https://user@app.archwayai.com/connect/federation',
    'https://app.archwayai.com\\@evil.com/connect',
    'https://app.archwayai.com/connect\nX-Injected: 1',
    'https://app.archwayai.com/connect with space',
    'https://app.archwayai.com/connect\u00a0tail',
    'https://app.archwayai.com/connect\u202e',
    'https://app\u200b.archwayai.com/connect',
    'https://\u0430pp.archwayai.com/connect',
    'https://xn--pp-6kc.archwayai.com/connect',
    'https://app.archwayai.com./connect',
    'https://app.archwayai.com.../connect',
    'https://-evil.com/connect',
    'https://foo_bar.example.com/connect',
    'https://foo.a/connect',
    'https://app.archwayai.com:0/connect',
    'https://app.archwayai.com/connect#fragment',
    'https://app.archwayai.com/connect#',
    'https://localhost/connect',
    'https://sub.localhost/connect',
    'https://printer.local/connect',
    'https://service.internal/connect',
    'https://host.localdomain/connect',
    'https://intranet/connect',
    'https://127.0.0.1/connect',
    'https://127.1../connect',
    'https://0177.0.0.1../connect',
    'https://0x7f.0.0.1../connect',
    'https://0x7f000001/connect',
    'https://2130706433/connect',
    'https://169.254.169.254/latest/meta-data',
    'https://169.254.43518../connect',
    'https://10.0.0.1/connect',
    'https://10.1../connect',
    'https://[::1]/connect',
    'https://[::ffff:127.0.0.1]/connect',
    `https://app.archwayai.com/${'a'.repeat(2100)}`,
  ]
  for (const url of unsafeUrls) {
    assert.equal(helpers.isSafeConnectHttpsUrl(url), false, `expected unsafe URL rejected: ${url}`)
    assert.equal(
      helpers.normalizeSafeConnectUrl(url),
      undefined,
      `expected undefined for unsafe URL: ${url}`
    )
  }
})

test('@archwayai/ui ConnectRecoveryBanner gates recovery links and unknown codes fail-closed', async () => {
  const connect = await import('../dist/connect.js')

  const safeHtml = renderToStaticMarkup(
    h(connect.ConnectRecoveryBanner, {
      recovery: {
        code: 'CONNECT_ACCOUNT_REQUIRED',
        serverSlug: 'notion',
        displayName: 'Notion MCP',
        message: '   ',
        connectUrl: 'https://app.archwayai.com/connect/federation?server=notion',
      },
      onRetry: () => {},
    })
  )
  assert.match(safeHtml, /data-slot="connect-recovery-banner"/)
  assert.match(safeHtml, /data-recovery-code="CONNECT_ACCOUNT_REQUIRED"/)
  assert.match(safeHtml, /data-recovery-link="verified-https"/)
  assert.match(safeHtml, /must be connected before this tool can run\./)
  assert.match(safeHtml, /\(opens in a new tab\)/)
  assert.match(
    safeHtml,
    /<a href="https:\/\/app\.archwayai\.com\/connect\/federation\?server=notion" target="_blank" rel="noopener noreferrer"/
  )
  // role="status" sits on the non-interactive text container, never wrapping the <a> or <button>.
  assert.doesNotMatch(safeHtml, /<section[^>]*role="status"/)
  assert.match(safeHtml, /<div role="status"/)
  assert.match(safeHtml, /Connect Notion MCP/)
  assert.match(safeHtml, /Retry/)

  const reauthHtml = renderToStaticMarkup(
    h(connect.ConnectRecoveryBanner, {
      recovery: {
        code: 'CONNECT_REAUTH_REQUIRED',
        serverSlug: 'sentry',
        displayName: 'Sentry MCP',
        connectUrl: 'https://app.archwayai.com/connect/federation?server=sentry',
      },
    })
  )
  assert.match(reauthHtml, /Re-authorization required/)
  assert.match(reauthHtml, /Reconnect Sentry MCP/)

  // Unrecognized runtime code fails closed: omits external recovery link even if URL is HTTPS.
  const unknownCodeHtml = renderToStaticMarkup(
    h(connect.ConnectRecoveryBanner, {
      recovery: {
        code: 'UNEXPECTED_CODE' as unknown as 'CONNECT_ACCOUNT_REQUIRED',
        serverSlug: 'notion',
        displayName: 'Notion MCP',
        connectUrl: 'https://app.archwayai.com/connect/federation?server=notion',
      },
      onConnectClick: () => {},
    })
  )
  assert.match(unknownCodeHtml, /data-recovery-code="UNKNOWN"/)
  assert.match(unknownCodeHtml, /data-recovery-link="omitted"/)
  assert.doesNotMatch(unknownCodeHtml, /<a\b/)
  assert.doesNotMatch(unknownCodeHtml, /<button\b/)
  assert.match(unknownCodeHtml, /Connector attention required/)

  // Unsafe URLs must never emit an <a> tag.
  for (const unsafeUrl of [
    'javascript:alert(1)',
    'http://app.archwayai.com/connect/federation?server=notion',
    'https://user@app.archwayai.com/connect/federation?server=notion',
    'https://127.0.0.1/connect/federation?server=notion',
    'https://127.1../connect/federation?server=notion',
    'https://169.254.169.254/latest/meta-data',
    'https://app.archwayai.com/connect#frag',
    undefined,
  ]) {
    const html = renderToStaticMarkup(
      h(connect.ConnectRecoveryBanner, {
        recovery: {
          code: 'CONNECT_ACCOUNT_REQUIRED',
          serverSlug: 'notion',
          displayName: 'Notion MCP',
          connectUrl: unsafeUrl,
        },
      })
    )
    assert.match(html, /data-recovery-link="omitted"/)
    assert.doesNotMatch(html, /<a\b/, `expected no <a> rendered for ${String(unsafeUrl)}`)
    assert.match(html, /Open your workspace Connect settings/)
  }

  // Callback button works when no direct URL is provided.
  const callbackHtml = renderToStaticMarkup(
    h(connect.ConnectRecoveryBanner, {
      recovery: {
        code: 'CONNECT_ACCOUNT_REQUIRED',
        serverSlug: 'figma',
        displayName: 'Figma MCP',
      },
      onConnectClick: () => {},
    })
  )
  assert.match(callbackHtml, /data-recovery-link="omitted"/)
  assert.doesNotMatch(callbackHtml, /<a\b/)
  assert.match(callbackHtml, /<button[^>]*>Connect Figma MCP<\/button>/)
})

test('@archwayai/ui ConnectConnectorList and ConnectPresetPicker render custody boundaries cleanly', async () => {
  const ui = await import('../dist/index.js')

  const emptyHtml = renderToStaticMarkup(h(ui.ConnectConnectorList, { connectors: [] }))
  assert.match(emptyHtml, /data-slot="connect-connector-empty"/)
  assert.match(emptyHtml, /No federated MCP connectors registered yet\./)

  const listHtml = renderToStaticMarkup(
    h(ui.ConnectConnectorList, {
      connectors: [
        {
          serverId: 'srv_notion',
          slug: 'notion',
          displayName: 'Notion MCP',
          endpointUrl: 'https://mcp.notion.com/mcp',
          trustClass: 'external_oauth',
          authMode: 'oauth21_cimd',
          status: 'active',
          allowedReadTools: ['notion-search', 'notion-fetch'],
          allowedWriteTools: ['notion-create-pages'],
          connectionStatus: 'reauth_required',
          connectionSubject: 'ops@archwayai.com',
          activeGrantCount: 2,
        },
        {
          serverId: 'srv_rust',
          slug: 'commerce-replay',
          displayName: 'Commerce Replay Service',
          endpointUrl: 'https://commerce-replay.internal.example/mcp',
          trustClass: 'internal_service',
          authMode: 'service_hmac',
          status: 'active',
          allowedReadTools: ['replay_order'],
          allowedWriteTools: [],
          connectionStatus: 'not_connected',
          activeGrantCount: 0,
        },
        {
          serverId: 'srv_revoked',
          slug: 'legacy-stripe',
          displayName: 'Legacy Stripe',
          endpointUrl: 'https://mcp.stripe.com',
          trustClass: 'external_oauth',
          authMode: 'oauth21_static',
          status: 'revoked',
          allowedReadTools: [],
          allowedWriteTools: [],
          connectionStatus: 'verified',
          activeGrantCount: 0,
        },
      ],
      onConnect: () => {},
      onRevokeConnection: () => {},
      onToggleStatus: () => {},
      onManageGrants: () => {},
      onRevokeServer: () => {},
    })
  )
  assert.match(listHtml, /3 connectors/)
  assert.match(listHtml, /Re-auth required/)
  assert.match(listHtml, /aria-label="Reconnect Notion MCP"/)
  assert.match(listHtml, /2 read tools, 1 governed write/)
  assert.match(listHtml, /2 active bot grants/)
  assert.match(listHtml, /Account: ops@archwayai\.com/)
  assert.match(listHtml, /Internal Rust rmcp/)
  assert.match(listHtml, /aria-label="Connect Commerce Replay Service"/)
  assert.match(listHtml, /1 read tool, read-only/)
  assert.match(listHtml, /Revoked/)
  // Revoked servers must NOT render Disconnect/Connect/Revoke actions even if stale connectionStatus is 'verified'.
  assert.doesNotMatch(listHtml, /Disconnect Legacy Stripe/)
  assert.doesNotMatch(listHtml, /Revoke Legacy Stripe/)
  // Endpoint URLs are rendered strictly as text, never clickable anchors.
  assert.doesNotMatch(listHtml, /<a\b/)

  const pickerHtml = renderToStaticMarkup(
    h(ui.ConnectPresetPicker, {
      registeredSlugs: ['notion'],
      presets: [
        {
          id: 'notion',
          slug: 'notion',
          displayName: 'Notion MCP',
          description: 'Official Notion remote MCP server.',
          endpointUrl: 'https://mcp.notion.com/mcp',
          trustClass: 'external_oauth',
          authMode: 'oauth21_cimd',
          scopes: [],
          allowedReadTools: [
            'notion-search',
            'notion-fetch',
            'notion-get-users',
            'notion-get-self',
          ],
          allowedWriteTools: ['notion-create-pages'],
          timeoutMs: 15_000,
          maxResponseBytes: 262_144,
        },
        {
          id: 'figma',
          slug: 'figma',
          displayName: 'Figma MCP',
          description: 'Official Figma read-only MCP server.',
          endpointUrl: 'https://mcp.figma.com/mcp',
          trustClass: 'external_oauth',
          authMode: 'oauth21_cimd',
          scopes: [],
          allowedReadTools: ['get_design_context'],
          allowedWriteTools: [],
          timeoutMs: 20_000,
          maxResponseBytes: 524_288,
        },
        {
          id: 'archway-rust-service',
          slug: 'archway-rust-service',
          displayName: 'Archway Rust rmcp Service',
          description: 'First-party internal Archway Rust rmcp computational service.',
          endpointUrl: '',
          trustClass: 'internal_service',
          authMode: 'service_hmac',
          scopes: [],
          allowedReadTools: [],
          allowedWriteTools: [],
          timeoutMs: 15_000,
          maxResponseBytes: 262_144,
        },
      ],
      onSelectPreset: () => {},
    })
  )
  assert.match(pickerHtml, /Registered/)
  assert.match(pickerHtml, /\+1 more/)
  assert.match(pickerHtml, /1 via action-ledger/)
  assert.match(pickerHtml, /Read-only/)
  assert.match(pickerHtml, /aria-label="Register preset Figma MCP"/)
  assert.match(pickerHtml, /aria-label="Configure service Archway Rust rmcp Service"/)
  assert.match(pickerHtml, /20s timeout, 512 KiB cap/)
})

test('@archwayai/ui ConnectBotKeyCard masks newly issued secrets in SSR and honors isActive=false', async () => {
  const connect = await import('../dist/connect.js')

  const secret = 'aw_live_super_secret_token_never_leak_in_ssr'
  const activeHtml = renderToStaticMarkup(
    h(connect.ConnectBotKeyCard, {
      botKey: {
        id: 'key_hermes_01',
        name: 'Hermes Production Runner',
        bot: 'hermes',
        profileId: 'archwayai',
        isActive: true,
        expiresAt: '2027-03-13',
        lastUsedAt: '2026-12-13',
        systems: [
          { system: 'linear', tools: ['linear_listIssues', 'linear_getIssue'] },
          { system: 'fed:notion' },
        ],
      },
      newlyIssuedPlainKey: secret,
      onRenew: () => {},
      onRevoke: () => {},
      onDismissPlainKey: () => {},
    })
  )
  assert.match(activeHtml, /data-slot="connect-bot-key-card"/)
  assert.match(activeHtml, /Hermes Production Runner/)
  assert.match(activeHtml, /key_hermes_01/)
  assert.match(activeHtml, /2 tools/)
  assert.match(activeHtml, /All tools/)
  assert.match(activeHtml, /data-slot="connect-bot-key-one-time-secret"/)
  assert.match(activeHtml, /data-secret-revealed="false"/)
  assert.match(activeHtml, /aria-pressed="false"/)
  assert.match(activeHtml, /API key hidden/)
  assert.match(activeHtml, /Save this API key now/)
  assert.match(activeHtml, /Reveal/)
  assert.match(activeHtml, /Copy key/)
  // Fail-closed SSR invariant: plaintext key MUST NOT appear in server-rendered markup.
  assert.doesNotMatch(activeHtml, new RegExp(secret))

  // Inactive keys (`isActive: false`, matching `/api/admin/keys`) fail closed as revoked even without `revoked: true`.
  const inactiveHtml = renderToStaticMarkup(
    h(connect.ConnectBotKeyCard, {
      botKey: {
        id: 'key_inactive_01',
        name: 'Deactivated CLI Key',
        isActive: false,
      },
      newlyIssuedPlainKey: secret,
      onRenew: () => {},
      onRevoke: () => {},
    })
  )
  assert.match(inactiveHtml, /data-key-status="revoked"/)
  assert.doesNotMatch(inactiveHtml, /data-slot="connect-bot-key-one-time-secret"/)
  assert.doesNotMatch(inactiveHtml, /<button\b/)
  assert.doesNotMatch(inactiveHtml, new RegExp(secret))

  // Whitespace-only secrets do not render a bogus one-time reveal box.
  const blankSecretHtml = renderToStaticMarkup(
    h(connect.ConnectBotKeyCard, {
      botKey: {
        id: 'key_minimal_01',
        name: 'Minimal Legacy Key',
      },
      newlyIssuedPlainKey: '   ',
    })
  )
  assert.doesNotMatch(blankSecretHtml, /data-slot="connect-bot-key-one-time-secret"/)
})

test('@archwayai/ui Connect catalog helpers derive lifecycle states, deduplicate slugs, count grants, filter, and format UTC dates', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')
  const index = await import('../dist/index.js')

  assert.equal(connect.buildConnectCatalog, helpers.buildConnectCatalog)
  assert.equal(connect.filterConnectCatalog, helpers.filterConnectCatalog)
  assert.equal(connect.countConnectCatalogBuckets, helpers.countConnectCatalogBuckets)
  assert.equal(connect.formatConnectShortDate, helpers.formatConnectShortDate)
  assert.equal(connect.isValidConnectToolName, helpers.isValidConnectToolName)
  assert.equal(connect.validateConnectPolicyLimits, helpers.validateConnectPolicyLimits)
  assert.equal(index.buildConnectCatalog, helpers.buildConnectCatalog)
  assert.equal(index.isValidConnectToolName, helpers.isValidConnectToolName)
  assert.equal(index.validateConnectPolicyLimits, helpers.validateConnectPolicyLimits)

  const presets = [
    {
      id: 'notion',
      slug: 'notion',
      displayName: 'Notion MCP',
      description: 'Official Notion remote MCP server.',
      endpointUrl: 'https://mcp.notion.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      allowedReadTools: ['notion-search', 'notion-fetch'],
      allowedWriteTools: ['notion-create-pages'],
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    },
    {
      id: 'sentry',
      slug: 'sentry',
      displayName: 'Sentry MCP',
      description: 'Official Sentry MCP server.',
      endpointUrl: 'https://mcp.sentry.dev/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_dcr' as const,
      allowedReadTools: ['list_issues'],
      allowedWriteTools: [],
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    },
    {
      id: 'figma',
      slug: 'figma',
      displayName: 'Figma MCP',
      description: 'Official Figma read-only MCP server.',
      endpointUrl: 'https://mcp.figma.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      allowedReadTools: ['get_design_context'],
      allowedWriteTools: [],
      timeoutMs: 20_000,
      maxResponseBytes: 524_288,
    },
    {
      id: 'stripe',
      slug: 'stripe',
      displayName: 'Stripe MCP',
      description: 'Official Stripe MCP server.',
      endpointUrl: 'https://mcp.stripe.com',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_static' as const,
      allowedReadTools: ['list_customers'],
      allowedWriteTools: ['create_refund'],
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    },
    {
      id: 'archway-rust-service',
      slug: 'archway-rust-service',
      displayName: 'Archway Rust Service',
      description: 'Signed internal Rust MCP service endpoint.',
      endpointUrl: '',
      trustClass: 'internal_service' as const,
      authMode: 'service_hmac' as const,
      allowedReadTools: [],
      allowedWriteTools: [],
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    },
    {
      id: 'notion-dup',
      slug: 'notion',
      displayName: 'Duplicate Notion Preset',
      description: 'Should be deduplicated.',
      endpointUrl: 'https://mcp.notion.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      allowedReadTools: [],
      allowedWriteTools: [],
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    },
  ]

  const servers = [
    {
      serverId: 'srv_notion_disabled',
      slug: 'notion',
      displayName: 'Notion Disabled',
      endpointUrl: 'https://mcp.notion.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      status: 'disabled' as const,
      allowedReadTools: ['notion-search'],
      allowedWriteTools: [],
      revision: 9,
    },
    {
      serverId: 'srv_notion_v1',
      slug: 'notion',
      displayName: 'Notion Old Active',
      endpointUrl: 'https://mcp.notion.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      status: 'active' as const,
      allowedReadTools: ['notion-search'],
      allowedWriteTools: [],
      revision: 1,
    },
    {
      serverId: 'srv_notion_v2',
      slug: 'notion',
      displayName: 'Notion MCP',
      endpointUrl: 'https://mcp.notion.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      status: 'active' as const,
      allowedReadTools: ['notion-search', 'notion-fetch'],
      allowedWriteTools: ['notion-create-pages'],
      revision: 2,
      timeoutMs: 25_000,
      maxResponseBytes: 524_288,
    },
    {
      serverId: 'srv_notion_revoked',
      slug: 'notion',
      displayName: 'Notion Revoked',
      endpointUrl: 'https://mcp.notion.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      status: 'revoked' as const,
      allowedReadTools: [],
      allowedWriteTools: [],
      revision: 99,
    },
    {
      serverId: 'srv_sentry',
      slug: 'sentry',
      displayName: 'Sentry MCP',
      endpointUrl: 'https://mcp.sentry.dev/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_dcr' as const,
      status: 'active' as const,
      allowedReadTools: ['list_issues'],
      allowedWriteTools: [],
      revision: 1,
    },
    {
      serverId: 'srv_figma',
      slug: 'figma',
      displayName: 'Figma MCP',
      endpointUrl: 'https://mcp.figma.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      status: 'active' as const,
      allowedReadTools: ['get_design_context'],
      allowedWriteTools: [],
      revision: 1,
    },
    {
      serverId: 'srv_stripe',
      slug: 'stripe',
      displayName: 'Stripe MCP',
      endpointUrl: 'https://mcp.stripe.com',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_static' as const,
      status: 'disabled' as const,
      allowedReadTools: ['list_customers'],
      allowedWriteTools: ['create_refund'],
      revision: 3,
    },
    {
      serverId: 'srv_custom_revoked',
      slug: 'custom-revoked',
      displayName: 'Revoked Custom',
      endpointUrl: 'https://revoked.example.com/mcp',
      trustClass: 'external_oauth' as const,
      authMode: 'oauth21_cimd' as const,
      status: 'revoked' as const,
      allowedReadTools: [],
      allowedWriteTools: [],
      revision: 1,
    },
    {
      serverId: 'srv_custom_internal',
      slug: 'ledger-replay',
      displayName: 'Ledger Replay',
      endpointUrl: 'https://ledger-replay.example.com/mcp',
      trustClass: 'internal_service' as const,
      authMode: 'service_hmac' as const,
      status: 'active' as const,
      allowedReadTools: ['replay_entry'],
      allowedWriteTools: [],
      revision: 1,
    },
  ]

  const connections = [
    {
      connectionId: 'conn_notion_reauth',
      serverId: 'srv_notion_v2',
      subject: 'stale@example.com',
      revision: 5,
      status: 'reauth_required' as const,
    },
    {
      connectionId: 'conn_notion_verified_old',
      serverId: 'srv_notion_v2',
      subject: 'team@example.com',
      revision: 2,
      status: 'verified' as const,
    },
    {
      connectionId: 'conn_notion_verified_new',
      serverId: 'srv_notion_v2',
      subject: 'ops@example.com',
      revision: 4,
      status: 'verified' as const,
    },
    {
      connectionId: 'conn_notion_revoked',
      serverId: 'srv_notion_v2',
      subject: 'revoked@example.com',
      revision: 99,
      status: 'revoked' as const,
    },
    {
      connectionId: 'conn_sentry_reauth',
      serverId: 'srv_sentry',
      subject: 'alerts@example.com',
      revision: 1,
      status: 'reauth_required' as const,
    },
  ]

  const grants = [
    {
      grantId: 'g_active_1',
      botInstanceId: 'ops-bot',
      connectionId: 'conn_notion_verified_new',
      connectionRevision: 4,
      allowedTools: ['notion-search'],
      revision: 1,
      revoked: false,
      expiresAt: '2026-12-31T00:00:00Z',
    },
    {
      grantId: 'g_active_2',
      botInstanceId: 'ci-bot',
      connectionId: 'conn_notion_verified_old',
      connectionRevision: 2,
      allowedTools: ['notion-fetch'],
      revision: 1,
      revoked: false,
      expiresAt: '2027-01-15T00:00:00Z',
    },
    {
      grantId: 'g_superseded',
      botInstanceId: 'stale-bot',
      connectionId: 'conn_notion_verified_new',
      connectionRevision: 3,
      allowedTools: ['notion-search'],
      revision: 1,
      revoked: false,
      expiresAt: '2026-12-31T00:00:00Z',
    },
    {
      grantId: 'g_expired',
      botInstanceId: 'expired-bot',
      connectionId: 'conn_notion_verified_new',
      connectionRevision: 4,
      allowedTools: ['notion-search'],
      revision: 1,
      revoked: false,
      expiresAt: '2026-01-01T00:00:00Z',
    },
    {
      grantId: 'g_revoked',
      botInstanceId: 'dead-bot',
      connectionId: 'conn_notion_verified_new',
      connectionRevision: 4,
      allowedTools: ['notion-search'],
      revision: 2,
      revoked: true,
      expiresAt: '2026-12-31T00:00:00Z',
    },
    {
      grantId: 'g_revoked_conn',
      botInstanceId: 'ghost-bot',
      connectionId: 'conn_notion_revoked',
      connectionRevision: 99,
      allowedTools: ['notion-search'],
      revision: 1,
      revoked: false,
      expiresAt: '2026-12-31T00:00:00Z',
    },
  ]

  const referenceNow = '2026-12-16T00:00:00Z'
  const catalog = helpers.buildConnectCatalog(
    { servers, connections, grants, presets },
    { now: referenceNow }
  )

  assert.deepEqual(
    catalog.map((item) => [item.slug, item.state]),
    [
      ['notion', 'connected'],
      ['sentry', 'reauth_required'],
      ['figma', 'needs_auth'],
      ['ledger-replay', 'needs_auth'],
      ['archway-rust-service', 'available'],
      ['stripe', 'disabled'],
    ]
  )

  const notion = catalog[0]!
  assert.equal(notion.server?.serverId, 'srv_notion_v2')
  assert.equal(notion.connection?.connectionId, 'conn_notion_verified_new')
  assert.deepEqual(
    notion.connections.map((c) => c.connectionId),
    ['conn_notion_verified_new', 'conn_notion_verified_old', 'conn_notion_reauth']
  )
  assert.deepEqual(
    notion.grants.map((g) => g.grantId),
    ['g_active_1', 'g_active_2', 'g_superseded', 'g_expired']
  )
  assert.equal(notion.activeGrantCount, 2)
  assert.equal(
    helpers.isConnectGrantExpired({ expiresAt: '2026-01-01T00:00:00Z' }, referenceNow),
    true
  )
  assert.equal(
    helpers.isConnectGrantExpired({ expiresAt: '2026-12-16T00:00:00Z' }, referenceNow),
    true
  )
  assert.equal(
    helpers.isConnectGrantExpired({ expiresAt: '2026-12-31T00:00:00Z' }, referenceNow),
    false
  )
  assert.equal(helpers.isConnectGrantExpired({ expiresAt: 'not-a-date' }, referenceNow), false)
  assert.equal(notion.timeoutMs, 25_000)
  assert.equal(notion.maxResponseBytes, 524_288)

  const ledgerReplay = catalog.find((item) => item.slug === 'ledger-replay')!
  assert.equal(ledgerReplay.category, 'internal_service')
  assert.equal(ledgerReplay.shortDescription, 'Internal service at ledger-replay.example.com')
  assert.equal(ledgerReplay.maxResponseBytes, 1_048_576)

  assert.deepEqual(helpers.countConnectCatalogBuckets(catalog), {
    all: 6,
    connected: 2,
    available: 3,
  })

  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'connected', '').map((i) => i.slug),
    ['notion', 'sentry']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'available', '').map((i) => i.slug),
    ['figma', 'ledger-replay', 'archway-rust-service']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'create_refund').map((i) => i.slug),
    ['stripe']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'design files').map((i) => i.slug),
    ['figma']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'replay_entry').map((i) => i.slug),
    ['ledger-replay']
  )

  assert.equal(helpers.formatConnectShortDate('2026-12-31T00:00:00Z'), 'Dec 31, 2026')
  assert.equal(helpers.formatConnectShortDate('2027-01-01T00:30:00Z'), 'Jan 1, 2027')
  assert.equal(helpers.formatConnectShortDate('not-a-date'), 'not-a-date')

  assert.equal(helpers.isValidConnectToolName('orders__list'), true)
  assert.equal(helpers.isValidConnectToolName('mcp.v1:tools-read_all'), true)
  assert.equal(helpers.isValidConnectToolName('a'.repeat(128)), true)
  assert.equal(helpers.isValidConnectToolName(''), false)
  assert.equal(helpers.isValidConnectToolName('a'.repeat(129)), false)
  assert.equal(helpers.isValidConnectToolName('has space'), false)
  assert.equal(helpers.isValidConnectToolName('bad/slash'), false)

  assert.equal(helpers.validateConnectPolicyLimits({}), null)
  assert.equal(
    helpers.validateConnectPolicyLimits({ timeoutMs: 500, maxResponseBytes: 4096 }),
    null
  )
  assert.equal(
    helpers.validateConnectPolicyLimits({ timeoutMs: 120_000, maxResponseBytes: 2 * 1024 * 1024 }),
    null
  )
  assert.equal(
    helpers.validateConnectPolicyLimits({ timeoutMs: 499 }),
    'Timeout must be between 0.5 and 120 seconds.'
  )
  assert.equal(
    helpers.validateConnectPolicyLimits({ timeoutMs: 120_001 }),
    'Timeout must be between 0.5 and 120 seconds.'
  )
  assert.equal(
    helpers.validateConnectPolicyLimits({ timeoutMs: Number.NaN }),
    'Timeout must be between 0.5 and 120 seconds.'
  )
  assert.equal(
    helpers.validateConnectPolicyLimits({ maxResponseBytes: 4095 }),
    'Response cap must be between 4 and 2048 KiB.'
  )
  assert.equal(
    helpers.validateConnectPolicyLimits({ maxResponseBytes: 2 * 1024 * 1024 + 1 }),
    'Response cap must be between 4 and 2048 KiB.'
  )
  assert.equal(
    helpers.validateConnectPolicyLimits({ maxResponseBytes: Number.NaN }),
    'Response cap must be between 4 and 2048 KiB.'
  )

  const longSentence = `${'A'.repeat(105)}. Ignored second sentence.`
  const edgeCatalog = helpers.buildConnectCatalog({
    presets: [
      {
        id: 'toString',
        slug: 'toString',
        displayName: 'Proto toString',
        description: '.',
        endpointUrl: 'https://proto.example.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
      {
        id: 'constructor',
        slug: 'constructor',
        displayName: 'Proto constructor',
        description: 'First sentence. Second sentence ignored.',
        endpointUrl: 'https://ctor.example.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
      {
        id: 'valueOf',
        slug: 'valueOf',
        displayName: 'Proto valueOf',
        description: longSentence,
        endpointUrl: 'https://val.example.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
      {
        id: 'hasOwnProperty',
        slug: 'hasOwnProperty',
        displayName: 'Proto hasOwnProperty',
        description: '...',
        endpointUrl: '',
        trustClass: 'internal_service',
        authMode: 'service_hmac',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
    ],
    servers: [
      {
        serverId: 'srv_revoked_only',
        slug: 'toString',
        displayName: 'Revoked Only',
        endpointUrl: 'https://proto.example.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        status: 'revoked',
        allowedReadTools: [],
        allowedWriteTools: [],
        revision: 1,
      },
      {
        serverId: 'srv_disabled_with_verified',
        slug: 'constructor',
        displayName: 'Disabled With Verified',
        endpointUrl: 'https://ctor.example.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        status: 'disabled',
        allowedReadTools: [],
        allowedWriteTools: [],
        revision: 2,
      },
    ],
    connections: [
      {
        connectionId: 'conn_verified_on_disabled',
        serverId: 'srv_disabled_with_verified',
        subject: 'ops@example.com',
        revision: 1,
        status: 'verified',
      },
    ],
    grants: [],
  })

  const edgeBySlug = new Map(edgeCatalog.map((item) => [item.slug, item]))
  assert.equal(edgeBySlug.get('toString')?.state, 'available')
  assert.equal(edgeBySlug.get('toString')?.shortDescription, 'MCP server at proto.example.com')
  assert.equal(edgeBySlug.get('constructor')?.state, 'disabled')
  assert.equal(edgeBySlug.get('constructor')?.shortDescription, 'First sentence')
  assert.equal(edgeBySlug.get('valueOf')?.shortDescription, `${'A'.repeat(93)}…`)
  assert.equal(edgeBySlug.get('hasOwnProperty')?.shortDescription, 'Internal MCP service')
  assert.equal(helpers.filterConnectCatalog(edgeCatalog, 'all', 'proto').length, 3)
  assert.deepEqual(
    helpers.filterConnectCatalog(edgeCatalog, 'all', 'first sentence').map((i) => i.slug),
    ['constructor']
  )
})

test('@archwayai/ui ConnectCatalogCard, ConnectCatalogGrid, ConnectConnectorIcon, and ConnectManageDrawer render cleanly in SSR', async () => {
  const connect = await import('../dist/connect.js')
  const index = await import('../dist/index.js')

  assert.equal(index.ConnectConnectorIcon, connect.ConnectConnectorIcon)
  assert.equal(index.ConnectCatalogCard, connect.ConnectCatalogCard)
  assert.equal(index.ConnectCatalogGrid, connect.ConnectCatalogGrid)
  assert.equal(index.ConnectManagePanel, connect.ConnectManagePanel)
  assert.equal(index.ConnectManageDrawer, connect.ConnectManageDrawer)

  const catalog = connect.buildConnectCatalog({
    presets: [
      {
        id: 'notion',
        slug: 'notion',
        displayName: 'Notion MCP',
        description: 'Official Notion MCP server.',
        endpointUrl: 'https://mcp.notion.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        allowedReadTools: ['notion-search'],
        allowedWriteTools: ['notion-create-pages'],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
      {
        id: 'sentry',
        slug: 'sentry',
        displayName: 'Sentry MCP',
        description: 'Official Sentry MCP server.',
        endpointUrl: 'https://mcp.sentry.dev/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_dcr',
        allowedReadTools: ['list_issues'],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
      {
        id: 'figma',
        slug: 'figma',
        displayName: 'Figma MCP',
        description: 'Official Figma MCP server.',
        endpointUrl: 'https://mcp.figma.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        allowedReadTools: ['get_design_context'],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
      {
        id: 'stripe',
        slug: 'stripe',
        displayName: 'Stripe MCP',
        description: 'Official Stripe MCP server.',
        endpointUrl: 'https://mcp.stripe.com',
        trustClass: 'external_oauth',
        authMode: 'oauth21_static',
        allowedReadTools: ['list_customers'],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
      {
        id: 'archway-rust-service',
        slug: 'archway-rust-service',
        displayName: 'Archway Rust Service',
        description: 'Signed internal Rust MCP service endpoint.',
        endpointUrl: '',
        trustClass: 'internal_service',
        authMode: 'service_hmac',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
    ],
    servers: [
      {
        serverId: 'srv_notion',
        slug: 'notion',
        displayName: 'Notion MCP',
        endpointUrl: 'https://mcp.notion.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        status: 'active',
        allowedReadTools: ['notion-search'],
        allowedWriteTools: ['notion-create-pages'],
        revision: 2,
      },
      {
        serverId: 'srv_sentry',
        slug: 'sentry',
        displayName: 'Sentry MCP',
        endpointUrl: 'https://mcp.sentry.dev/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_dcr',
        status: 'active',
        allowedReadTools: ['list_issues'],
        allowedWriteTools: [],
        revision: 1,
      },
      {
        serverId: 'srv_figma',
        slug: 'figma',
        displayName: 'Figma MCP',
        endpointUrl: 'https://mcp.figma.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        status: 'active',
        allowedReadTools: ['get_design_context'],
        allowedWriteTools: [],
        revision: 1,
      },
      {
        serverId: 'srv_stripe',
        slug: 'stripe',
        displayName: 'Stripe MCP',
        endpointUrl: 'https://mcp.stripe.com',
        trustClass: 'external_oauth',
        authMode: 'oauth21_static',
        status: 'disabled',
        allowedReadTools: ['list_customers'],
        allowedWriteTools: [],
        revision: 1,
      },
    ],
    connections: [
      {
        connectionId: 'conn_notion',
        serverId: 'srv_notion',
        subject: 'ops@example.com',
        revision: 1,
        status: 'verified',
      },
      {
        connectionId: 'conn_sentry',
        serverId: 'srv_sentry',
        subject: 'alerts@example.com',
        revision: 1,
        status: 'reauth_required',
      },
    ],
    grants: [
      {
        grantId: 'grant_notion_1',
        botInstanceId: 'ops-bot',
        connectionId: 'conn_notion',
        connectionRevision: 1,
        allowedTools: ['notion-search'],
        revision: 1,
        revoked: false,
        expiresAt: '2099-12-31T00:00:00Z',
      },
    ],
  })

  const bySlug = new Map(catalog.map((item) => [item.slug, item]))

  const connectedHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: bySlug.get('notion')!,
      onOpenDrawer: () => {},
    })
  )
  assert.match(connectedHtml, /data-slot="connect-catalog-card"/)
  assert.match(connectedHtml, /data-connector-slug="notion"/)
  assert.match(connectedHtml, /data-connector-state="connected"/)
  assert.match(connectedHtml, /data-tone="ok"[^>]*>Connected</)
  assert.match(connectedHtml, /ops@example\.com/)
  assert.match(connectedHtml, /1 bot grant/)
  assert.match(connectedHtml, /aria-label="Manage Notion MCP"/)
  assert.match(connectedHtml, />Manage</)

  const reauthHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: bySlug.get('sentry')!,
      onConnect: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(reauthHtml, /data-tone="warn"[^>]*>Reconnect needed</)
  assert.match(reauthHtml, /aria-label="Reconnect Sentry MCP"/)
  assert.match(reauthHtml, />Reconnect</)

  const needsAuthHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: bySlug.get('figma')!,
      onConnect: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(needsAuthHtml, /data-tone="idle"[^>]*>Not connected</)
  assert.doesNotMatch(needsAuthHtml, /Registered/)
  assert.match(needsAuthHtml, /aria-label="Connect Figma MCP"/)

  const disabledHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: bySlug.get('stripe')!,
      onOpenDrawer: () => {},
    })
  )
  assert.match(disabledHtml, /data-tone="idle"[^>]*>Disabled</)
  assert.match(disabledHtml, /aria-label="Manage Stripe MCP"/)

  const internalTemplateHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: bySlug.get('archway-rust-service')!,
      onConfigureInternal: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(internalTemplateHtml, /aria-label="Configure Archway Rust Service"/)
  assert.match(internalTemplateHtml, />Configure</)
  assert.match(internalTemplateHtml, /aria-label="Inspect permissions for Archway Rust Service"/)

  const internalFallbackHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: bySlug.get('archway-rust-service')!,
      onConnect: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(internalFallbackHtml, /aria-label="Connect Archway Rust Service"/)
  assert.doesNotMatch(internalFallbackHtml, />Configure</)

  for (const [slug, category] of [
    ['notion', 'external_mcp'],
    ['sentry', 'external_mcp'],
    ['figma', 'external_mcp'],
    ['stripe', 'external_mcp'],
    ['custom-rust', 'internal_service'],
    ['custom-mcp', 'external_mcp'],
  ] as const) {
    const iconHtml = renderToStaticMarkup(h(connect.ConnectConnectorIcon, { slug, category }))
    assert.match(iconHtml, /data-slot="connect-connector-icon"/)
    assert.match(iconHtml, /<svg\b/)
  }

  const groupedGridHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogGrid, {
      items: catalog,
      filter: 'all',
      onFilterChange: () => {},
      searchQuery: '',
      onSearchQueryChange: () => {},
      onConnect: () => {},
      onConfigureInternal: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(groupedGridHtml, /data-slot="connect-catalog-grid"/)
  assert.match(groupedGridHtml, /type="search"/)
  assert.match(groupedGridHtml, /aria-label="Search connectors"/)
  assert.match(groupedGridHtml, /role="group"[^>]*aria-label="Filter connectors"/)
  assert.match(groupedGridHtml, /aria-pressed="true"[^>]*><span>All<\/span><span[^>]*>5<\/span>/)
  assert.match(
    groupedGridHtml,
    /aria-pressed="false"[^>]*><span>Connected<\/span><span[^>]*>2<\/span>/
  )
  assert.match(
    groupedGridHtml,
    /aria-pressed="false"[^>]*><span>Available<\/span><span[^>]*>2<\/span>/
  )
  assert.match(groupedGridHtml, /data-slot="connect-category-pills"/)
  assert.match(groupedGridHtml, /data-section-id="connected"/)
  assert.match(groupedGridHtml, /Design &amp; content/)
  assert.match(groupedGridHtml, /Internal services/)

  const legacyGroupedGridHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogGrid, {
      items: catalog,
      filter: 'all',
      onFilterChange: () => {},
      searchQuery: '',
      onSearchQueryChange: () => {},
      groupByCategory: false,
      onConnect: () => {},
      onConfigureInternal: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(legacyGroupedGridHtml, /External MCP/)
  assert.match(legacyGroupedGridHtml, /Internal services/)

  const filteredGridHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogGrid, {
      items: catalog,
      filter: 'connected',
      onFilterChange: () => {},
      searchQuery: '',
      onSearchQueryChange: () => {},
    })
  )
  assert.doesNotMatch(filteredGridHtml, />External MCP</)
  assert.doesNotMatch(filteredGridHtml, />Internal services</)
  assert.match(filteredGridHtml, /Notion MCP/)
  assert.match(filteredGridHtml, /Sentry MCP/)
  assert.doesNotMatch(filteredGridHtml, /Figma MCP/)

  const emptySearchGridHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogGrid, {
      items: catalog,
      filter: 'all',
      onFilterChange: () => {},
      searchQuery: 'no-such-connector',
      onSearchQueryChange: () => {},
    })
  )
  assert.match(emptySearchGridHtml, /data-slot="connect-catalog-empty"/)
  assert.match(emptySearchGridHtml, /No matching connectors/)
  assert.match(emptySearchGridHtml, /Show all connectors/)

  const closedDrawerHtml = renderToStaticMarkup(
    h(connect.ConnectManageDrawer, {
      profileId: 'workspace-main',
      connector: null,
      activeTab: 'permissions',
      onTabChange: () => {},
      botInstances: ['ops-bot'],
      busy: false,
      granting: false,
      onClose: () => {},
      onConnect: () => {},
      onConfigureInternal: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
    })
  )
  assert.equal(closedDrawerHtml, '')

  for (const activeTab of ['permissions', 'bot_access', 'settings'] as const) {
    const openDrawerHtml = renderToStaticMarkup(
      h(connect.ConnectManageDrawer, {
        profileId: 'workspace-main',
        connector: bySlug.get('notion')!,
        activeTab,
        onTabChange: () => {},
        botInstances: ['ops-bot', 'ci-bot'],
        busy: false,
        granting: false,
        error: null,
        onClose: () => {},
        onConnect: () => {},
        onConfigureInternal: () => {},
        onDisconnect: () => {},
        onSavePolicy: () => true,
        onRemoveServer: () => true,
        onGrantBot: () => true,
        onRevokeGrant: () => {},
      })
    )
    // Radix Dialog Portal renders null during SSR until mounted in the browser.
    assert.equal(openDrawerHtml, '')
  }
})

test('@archwayai/ui ConnectManagePanel renders Permissions, Bot access, and Settings tabs across connector states', async () => {
  const connect = await import('../dist/connect.js')

  const panelNow = '2026-12-16T00:00:00Z'
  const catalog = connect.buildConnectCatalog(
    {
      presets: [
        {
          id: 'notion',
          slug: 'notion',
          displayName: 'Notion MCP',
          description: 'Official Notion MCP server.',
          endpointUrl: 'https://mcp.notion.com/mcp',
          trustClass: 'external_oauth',
          authMode: 'oauth21_cimd',
          allowedReadTools: ['notion-search', 'notion-fetch'],
          allowedWriteTools: ['notion-create-pages'],
          timeoutMs: 15_000,
          maxResponseBytes: 262_144,
        },
        {
          id: 'figma',
          slug: 'figma',
          displayName: 'Figma MCP',
          description: 'Official Figma MCP server.',
          endpointUrl: 'https://mcp.figma.com/mcp',
          trustClass: 'external_oauth',
          authMode: 'oauth21_cimd',
          allowedReadTools: ['get_design_context'],
          allowedWriteTools: [],
          timeoutMs: 15_000,
          maxResponseBytes: 262_144,
        },
        {
          id: 'stripe',
          slug: 'stripe',
          displayName: 'Stripe MCP',
          description: 'Official Stripe MCP server.',
          endpointUrl: 'https://mcp.stripe.com',
          trustClass: 'external_oauth',
          authMode: 'oauth21_static',
          allowedReadTools: ['list_customers'],
          allowedWriteTools: [],
          timeoutMs: 15_000,
          maxResponseBytes: 262_144,
        },
        {
          id: 'archway-rust-service',
          slug: 'archway-rust-service',
          displayName: 'Archway Rust Service',
          description: 'Signed internal Rust MCP service endpoint.',
          endpointUrl: '',
          trustClass: 'internal_service',
          authMode: 'service_hmac',
          allowedReadTools: [],
          allowedWriteTools: [],
          timeoutMs: 15_000,
          maxResponseBytes: 262_144,
        },
      ],
      servers: [
        {
          serverId: 'srv_notion',
          slug: 'notion',
          displayName: 'Notion MCP',
          endpointUrl: 'https://mcp.notion.com/mcp',
          trustClass: 'external_oauth',
          authMode: 'oauth21_cimd',
          status: 'active',
          allowedReadTools: ['notion-search', 'notion-fetch'],
          allowedWriteTools: ['notion-create-pages'],
          revision: 3,
        },
        {
          serverId: 'srv_stripe',
          slug: 'stripe',
          displayName: 'Stripe MCP',
          endpointUrl: 'https://mcp.stripe.com',
          trustClass: 'external_oauth',
          authMode: 'oauth21_static',
          status: 'disabled',
          allowedReadTools: ['list_customers'],
          allowedWriteTools: [],
          revision: 2,
        },
      ],
      connections: [
        {
          connectionId: 'conn_notion_primary',
          serverId: 'srv_notion',
          subject: 'ops@example.com',
          revision: 4,
          status: 'verified',
        },
        {
          connectionId: 'conn_notion_secondary',
          serverId: 'srv_notion',
          subject: 'team@example.com',
          revision: 2,
          status: 'verified',
        },
      ],
      grants: [
        {
          grantId: 'grant_active',
          botInstanceId: 'ops-bot',
          connectionId: 'conn_notion_primary',
          connectionRevision: 4,
          allowedTools: ['notion-search', 'notion-fetch'],
          revision: 1,
          revoked: false,
          expiresAt: '2026-12-31T00:00:00Z',
        },
        {
          grantId: 'grant_superseded',
          botInstanceId: 'stale-bot',
          connectionId: 'conn_notion_primary',
          connectionRevision: 3,
          allowedTools: ['notion-search'],
          revision: 1,
          revoked: false,
          expiresAt: '2026-12-31T00:00:00Z',
        },
        {
          grantId: 'grant_expired',
          botInstanceId: 'expired-bot',
          connectionId: 'conn_notion_primary',
          connectionRevision: 4,
          allowedTools: ['notion-search'],
          revision: 1,
          revoked: false,
          expiresAt: '2026-01-01T00:00:00Z',
        },
      ],
    },
    { now: panelNow }
  )

  const bySlug = new Map(catalog.map((item) => [item.slug, item]))
  const baseHandlers = {
    profileId: 'workspace-main',
    onTabChange: () => {},
    botInstances: ['ops-bot', 'ci-bot'],
    busy: false,
    granting: false,
    onConnect: () => {},
    onConfigureInternal: () => {},
    onDisconnect: () => {},
    onSavePolicy: () => true,
    onRemoveServer: () => true,
    onGrantBot: () => true,
    onRevokeGrant: () => {},
  }

  const permissionsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: bySlug.get('notion')!,
      activeTab: 'permissions',
      error: 'Policy conflict on revision v3.',
    })
  )
  assert.match(permissionsHtml, /data-slot="connect-manage-panel"/)
  assert.match(permissionsHtml, /role="alert"[^>]*>Policy conflict on revision v3\.</)
  assert.match(permissionsHtml, /Read-only tools/)
  assert.match(permissionsHtml, /Governed writes/)
  assert.match(permissionsHtml, /Requires Action Ledger/)
  assert.match(permissionsHtml, /aria-label="Add custom read tool"/)
  assert.match(permissionsHtml, /aria-label="Add custom write tool"/)
  assert.match(permissionsHtml, /OAuth 2\.1, client ID metadata/)
  assert.match(permissionsHtml, /Save permissions/)

  const botAccessHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: bySlug.get('notion')!,
      activeTab: 'bot_access',
      now: panelNow,
    })
  )
  assert.match(botAccessHtml, />Bot grants</)
  assert.doesNotMatch(botAccessHtml, />Active bot grants</)
  assert.match(botAccessHtml, />Active</)
  assert.match(botAccessHtml, />Superseded</)
  assert.match(botAccessHtml, />Expired</)
  assert.match(botAccessHtml, /expired Jan 1, 2026/)
  assert.match(botAccessHtml, /aria-label="Revoke grant for ops-bot on ops@example\.com"/)
  assert.match(botAccessHtml, /aria-label="Revoke grant for stale-bot on ops@example\.com"/)
  assert.match(botAccessHtml, /aria-label="Revoke grant for expired-bot on ops@example\.com"/)
  assert.match(botAccessHtml, /max-w-full break-all rounded bg-ds-subtle/)
  assert.match(botAccessHtml, /max-w-full break-all rounded-full border/)
  assert.match(botAccessHtml, /Connected account/)
  assert.match(botAccessHtml, /ops@example\.com \(rev 4\)/)
  assert.match(botAccessHtml, /team@example\.com \(rev 2\)/)
  assert.match(botAccessHtml, /role="group"[^>]*aria-labelledby=/)
  assert.match(botAccessHtml, /focus-visible:outline-2/)
  assert.match(botAccessHtml, /Dec 31, 2026/)

  const settingsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: bySlug.get('notion')!,
      activeTab: 'settings',
    })
  )
  assert.match(settingsHtml, /v3/)
  assert.match(settingsHtml, />Reconnect</)
  assert.match(settingsHtml, />Disconnect</)
  assert.match(settingsHtml, /role="switch"[^>]*aria-checked="true"/)
  assert.match(settingsHtml, /Danger zone/)
  assert.match(settingsHtml, /Remove connector/)

  const previewHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: bySlug.get('figma')!,
      activeTab: 'permissions',
    })
  )
  assert.match(previewHtml, /Previewing default tool permissions/)
  assert.match(previewHtml, /Connect Figma MCP/)
  assert.doesNotMatch(previewHtml, /Save permissions/)
  assert.doesNotMatch(previewHtml, /Add custom read tool/)

  const disabledSettingsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: bySlug.get('stripe')!,
      activeTab: 'settings',
    })
  )
  assert.match(
    disabledSettingsHtml,
    /Re-enable this connector below to manage or reconnect its accounts\./
  )
  assert.match(disabledSettingsHtml, /role="switch"[^>]*aria-checked="false"/)
  assert.doesNotMatch(disabledSettingsHtml, />Reconnect</)
  assert.doesNotMatch(disabledSettingsHtml, />Disconnect</)

  for (const activeTab of ['permissions', 'bot_access', 'settings'] as const) {
    const internalHtml = renderToStaticMarkup(
      h(connect.ConnectManagePanel, {
        ...baseHandlers,
        connector: bySlug.get('archway-rust-service')!,
        activeTab,
      })
    )
    assert.match(internalHtml, /Configure service/)
  }

  // Prototype-key authMode falls back to the raw string rather than resolving Object.prototype.
  const protoAuthModeHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: {
        ...bySlug.get('notion')!,
        authMode: 'constructor' as unknown as 'oauth21_cimd',
      },
      activeTab: 'settings',
    })
  )
  assert.match(protoAuthModeHtml, />constructor</)
  assert.doesNotMatch(protoAuthModeHtml, /function Object/)

  // Sync live tools bar appears ONLY when connected AND onDiscoverTools is provided.
  const syncEnabledHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: bySlug.get('notion')!,
      activeTab: 'permissions',
      onDiscoverTools: async () => null,
    })
  )
  assert.match(syncEnabledHtml, /data-slot="connect-sync-tools-bar"/)
  assert.match(syncEnabledHtml, /Sync live tools/)

  const syncPreviewHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: bySlug.get('figma')!,
      activeTab: 'permissions',
      onDiscoverTools: async () => null,
    })
  )
  assert.doesNotMatch(syncPreviewHtml, /data-slot="connect-sync-tools-bar"/)

  // Disabled connector hides Sync live tools even if a verified connection record is retained.
  const disabledWithVerifiedConnHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: {
        ...bySlug.get('stripe')!,
        connections: [
          {
            connectionId: 'conn_stripe_retained',
            serverId: 'srv_stripe',
            subject: 'ops@example.com',
            revision: 1,
            status: 'verified',
          },
        ],
      },
      activeTab: 'permissions',
      onDiscoverTools: async () => null,
    })
  )
  assert.doesNotMatch(disabledWithVerifiedConnHtml, /data-slot="connect-sync-tools-bar"/)

  // Prototype-named tools (e.g. __proto__, toString, constructor) render cleanly without crashing.
  const protoToolsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: {
        ...bySlug.get('notion')!,
        allowedReadTools: ['__proto__', 'toString', 'constructor', 'overlap_tool'],
        allowedWriteTools: ['overlap_tool', 'valueOf'],
      },
      activeTab: 'permissions',
    })
  )
  assert.match(protoToolsHtml, />__proto__</)
  assert.match(protoToolsHtml, />toString</)
  assert.match(protoToolsHtml, />valueOf</)
  // Write classification wins over read on overlap (fail-closed): 3 reads selected, 2 writes selected.
  assert.match(protoToolsHtml, /3 selected/)
  assert.match(protoToolsHtml, /2 selected/)

  const customIconPanelHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...baseHandlers,
      connector: bySlug.get('notion')!,
      activeTab: 'permissions',
      renderIcon: (item: { readonly slug: string }) =>
        h('span', { 'data-custom-icon': item.slug }, 'CUSTOM'),
    })
  )
  assert.match(customIconPanelHtml, /data-custom-icon="notion"/)
})

test('@archwayai/ui Connect vendor brand icons resolve all Wave 1 presets, handle -mcp suffixes, and guard prototypes', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')

  const wave1ExternalSlugs = [
    'notion',
    'sentry',
    'stripe',
    'vercel',
    'linear-mcp',
    'neon-mcp',
    'klaviyo-mcp',
    'posthog',
    'granola',
    'airtable',
    'context7',
    'amplitude',
    'resend',
    'zendesk',
    'canva',
    'ramp',
    'exa',
    'supabase',
    'cloudflare',
    'gorgias-mcp',
    'intercom',
    'mixpanel',
    'datadog',
    'paypal',
    'square',
    'webflow',
    'zapier',
    'attio',
    'miro',
  ]

  for (const slug of wave1ExternalSlugs) {
    const resolved = helpers.resolveConnectBrandIcon(slug)
    assert.ok(resolved, `expected brand icon spec for ${slug}`)
    assert.ok(
      Boolean(resolved.path?.length) || Boolean(resolved.monogram?.length),
      `expected path or monogram for ${slug}`
    )
  }

  // Hyphenated and underscored aliases resolve cleanly.
  assert.equal(helpers.resolveConnectBrandIcon('google-calendar')?.title, 'Google Calendar')
  assert.equal(helpers.resolveConnectBrandIcon('google_calendar-mcp')?.title, 'Google Calendar')
  assert.equal(helpers.resolveConnectBrandIcon('google-drive')?.title, 'Google Drive')

  // Registry is frozen and every colored icon meets >= 3.0:1 graphical contrast on light (#FFFFFF) and dark (#16161A).
  assert.equal(Object.isFrozen(helpers.CONNECT_BRAND_ICONS), true)
  const relLuminance = (hex: string): number => {
    const n = Number.parseInt(hex.slice(1), 16)
    const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!
  }
  const contrastRatio = (a: string, b: string): number => {
    const la = relLuminance(a)
    const lb = relLuminance(b)
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
  }
  for (const [slug, spec] of Object.entries(helpers.CONNECT_BRAND_ICONS)) {
    if (spec.color) {
      assert.ok(
        contrastRatio(spec.color, '#FFFFFF') >= 3.0,
        `expected ${slug} (${spec.color}) >= 3.0:1 contrast on light card`
      )
      assert.ok(
        contrastRatio(spec.color, '#16161A') >= 3.0,
        `expected ${slug} (${spec.color}) >= 3.0:1 contrast on dark card`
      )
    }
  }

  // Prototype-key lookups fail closed.
  assert.equal(helpers.resolveConnectBrandIcon('constructor'), undefined)
  assert.equal(helpers.resolveConnectBrandIcon('__proto__'), undefined)
  assert.equal(helpers.resolveConnectBrandIcon('toString'), undefined)

  // SVG vector mark, -mcp suffix normalization, monogram mark, internal service, and MCP fallback.
  const stripeIcon = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'stripe', category: 'external_mcp' })
  )
  assert.match(stripeIcon, /data-icon-brand="stripe"/)
  assert.match(stripeIcon, /<path fill="currentColor" d="/)
  assert.match(stripeIcon, /#635BFF/)

  const linearIcon = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'linear-mcp', category: 'external_mcp' })
  )
  assert.match(linearIcon, /data-icon-brand="linear-mcp"/)
  assert.match(linearIcon, /<path fill="currentColor" d="/)

  const klaviyoIcon = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'klaviyo-mcp', category: 'external_mcp' })
  )
  assert.match(klaviyoIcon, /data-icon-brand="klaviyo-mcp"/)
  assert.match(klaviyoIcon, />Kl</)

  const internalIcon = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'archway-rust-service', category: 'internal_service' })
  )
  assert.match(internalIcon, /data-icon-brand="internal_service"/)

  const fallbackIcon = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'acme-custom-mcp', category: 'external_mcp' })
  )
  assert.match(fallbackIcon, /data-icon-brand="mcp"/)
  assert.match(fallbackIcon, /<path fill="currentColor" d="/)
})

test('@archwayai/ui Wave 2 multi-account helpers, card counts, and Settings connected accounts render cleanly', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')

  assert.equal(helpers.slugifyConnectAccountLabel('Fieldwork Goods Prod!'), 'fieldwork-goods-prod')
  assert.equal(helpers.slugifyConnectAccountLabel('  --  '), 'default')
  assert.equal(helpers.isValidConnectAccountSlug('fieldwork-goods-prod'), true)
  assert.equal(helpers.isValidConnectAccountSlug('Bad_Slug'), false)
  assert.equal(helpers.isValidConnectAccountSlug('a'), true)
  assert.equal(helpers.isValidConnectAccountSlug('-leading'), false)

  assert.equal(helpers.slugifyConnectProfileName('Growth Ops (Read-Only)'), 'growth-ops-read-only')
  assert.equal(helpers.slugifyConnectProfileName('123 Ops'), 'ops')
  assert.equal(helpers.slugifyConnectProfileName('a'), '')
  assert.equal(helpers.isValidConnectProfileSlug('growth-ops-ro'), true)
  assert.equal(helpers.isValidConnectProfileSlug('a'), false)
  assert.equal(helpers.isValidConnectAliasPrefix('ms-prod'), true)
  assert.equal(helpers.isValidConnectAliasPrefix('a'), false)
  assert.equal(helpers.isValidConnectAliasPrefix('a'.repeat(33)), false)
  assert.equal(helpers.isValidConnectAliasPrefix('ms__prod'), false)
  assert.equal(helpers.isValidConnectAliasPrefix('ms_prod'), false)
  assert.equal(helpers.isValidConnectAliasPrefix('connect'), false)
  assert.equal(helpers.isValidConnectAliasPrefix('constructor'), true)
  assert.equal(helpers.isValidConnectPrincipalId('mike@archwayai.com'), true)
  assert.equal(helpers.isValidConnectPrincipalId(' mike@archwayai.com '), false)
  assert.equal(helpers.isValidConnectPrincipalId('has spaces'), false)

  assert.equal(
    helpers.formatConnectAccountLabel({
      accountLabel: 'Fieldwork Goods Prod',
      accountSlug: 'fieldwork-goods-prod',
      subject: 'mike@archwayai.com',
    }),
    'Fieldwork Goods Prod'
  )
  assert.equal(
    helpers.formatConnectAccountLabel({
      accountLabel: '',
      accountSlug: 'fieldwork-goods-prod',
      subject: 'mike@archwayai.com',
    }),
    'mike@archwayai.com'
  )
  assert.equal(
    helpers.formatConnectAccountLabel({
      accountLabel: '',
      accountSlug: 'fieldwork-goods-prod',
      subject: '',
    }),
    'fieldwork-goods-prod'
  )
  assert.equal(
    helpers.formatConnectAccountLabel({
      subject: 'mike@archwayai.com',
    }),
    'mike@archwayai.com'
  )

  const multiOverview = {
    profile: 'archwayai',
    servers: [
      {
        serverId: 'srv_klaviyo',
        slug: 'klaviyo-mcp',
        displayName: 'Klaviyo MCP',
        endpointUrl: 'https://mcp.klaviyo.com/mcp',
        trustClass: 'external_oauth' as const,
        authMode: 'oauth21_cimd' as const,
        status: 'active' as const,
        revision: 2,
        allowedReadTools: ['klaviyo_list_campaigns', 'klaviyo_get_metrics'],
        allowedWriteTools: ['klaviyo_create_campaign'],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
    ],
    connections: [
      {
        connectionId: 'conn_ms',
        serverId: 'srv_klaviyo',
        subject: 'mike@archwayai.com',
        accountLabel: 'Fieldwork Goods Prod',
        accountSlug: 'fieldwork-goods-prod',
        connectedBy: 'mike@archwayai.com',
        revision: 3,
        status: 'verified' as const,
      },
      {
        connectionId: 'conn_arch',
        serverId: 'srv_klaviyo',
        subject: 'mike@archwayai.com',
        accountLabel: 'Archway Sandbox',
        accountSlug: 'archway-sandbox',
        connectedBy: 'mike@archwayai.com',
        revision: 1,
        status: 'verified' as const,
      },
      {
        connectionId: 'conn_legacy',
        serverId: 'srv_klaviyo',
        subject: 'mike@archwayai.com',
        accountLabel: 'Legacy Staging',
        accountSlug: 'legacy-staging',
        connectedBy: 'mike@archwayai.com',
        revision: 2,
        status: 'reauth_required' as const,
      },
    ],
    grants: [],
  }

  const catalog = helpers.buildConnectCatalog({
    presets: [],
    servers: multiOverview.servers,
    connections: multiOverview.connections,
    grants: multiOverview.grants,
  })
  assert.equal(catalog.length, 1)
  const klaviyo = catalog[0]!
  assert.equal(klaviyo.state, 'connected')

  // filterConnectCatalog searches accountLabel and accountSlug.
  assert.equal(helpers.filterConnectCatalog(catalog, 'all', 'fieldwork-goods-prod').length, 1)
  assert.equal(helpers.filterConnectCatalog(catalog, 'all', 'Archway Sandbox').length, 1)
  assert.equal(helpers.filterConnectCatalog(catalog, 'all', 'nonexistent-account').length, 0)

  // ConnectCatalogCard renders multi-account count + secondary reconnect warning badge.
  const cardHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: klaviyo,
      onConnect: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(cardHtml, /Connected, 2 accounts/)
  assert.match(cardHtml, /1 needs reconnect/)
  assert.match(cardHtml, /Fieldwork Goods Prod, Archway Sandbox/)

  // Settings tab shows Connected accounts list with Rename, Reconnect, Disconnect, and + Add account.
  const settingsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      profileId: 'archwayai',
      connector: klaviyo,
      activeTab: 'settings',
      onTabChange: () => {},
      botInstances: ['merlin'],
      busy: false,
      granting: false,
      error: null,
      onConnect: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
      onAddAccount: () => {},
      onRenameConnection: () => true,
      onReconnectConnection: () => {},
      onDisconnectConnection: () => {},
    })
  )
  assert.match(settingsHtml, /data-slot="connect-accounts-list"/)
  assert.match(settingsHtml, /Fieldwork Goods Prod/)
  assert.match(settingsHtml, /fieldwork-goods-prod/)
  assert.match(settingsHtml, /Archway Sandbox/)
  assert.match(settingsHtml, /Legacy Staging/)
  assert.match(settingsHtml, /Add account/)
  assert.match(settingsHtml, /Rename Fieldwork Goods Prod/)

  // Bot access tab renders accountSlug alongside revision in multi-account selector.
  const botAccessHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      profileId: 'archwayai',
      connector: klaviyo,
      activeTab: 'bot_access',
      onTabChange: () => {},
      botInstances: ['merlin'],
      busy: false,
      granting: false,
      error: null,
      onConnect: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
    })
  )
  assert.match(botAccessHtml, /Fieldwork Goods Prod \(fieldwork-goods-prod, rev 3\)/)
  assert.match(botAccessHtml, /Archway Sandbox \(archway-sandbox, rev 1\)/)

  // Permissions tab shows multi-account selector for live tool sync when onDiscoverTools is supplied
  // and surfaces secondary reconnect warning in the header.
  const permsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      profileId: 'archwayai',
      connector: klaviyo,
      activeTab: 'permissions',
      onTabChange: () => {},
      botInstances: ['merlin'],
      busy: false,
      granting: false,
      error: null,
      onConnect: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
      onDiscoverTools: async () => null,
    })
  )
  assert.match(permsHtml, /data-slot="connect-sync-tools-bar"/)
  assert.match(permsHtml, /Account for live tool sync/)
  assert.match(permsHtml, /Fieldwork Goods Prod \(fieldwork-goods-prod\)/)
  assert.match(permsHtml, /1 needs reconnect/)

  // Disabled connector with retained verified accounts hides Disconnect and renders Paused badge + guidance.
  const disabledCatalog = helpers.buildConnectCatalog({
    presets: [],
    servers: [{ ...multiOverview.servers[0]!, status: 'disabled' as const }],
    connections: multiOverview.connections,
    grants: [],
  })
  const disabledKlaviyo = disabledCatalog[0]!
  assert.equal(disabledKlaviyo.state, 'disabled')
  const disabledSettingsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      profileId: 'archwayai',
      connector: disabledKlaviyo,
      activeTab: 'settings',
      onTabChange: () => {},
      botInstances: ['merlin'],
      busy: false,
      granting: false,
      error: null,
      onConnect: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
      onDisconnectConnection: () => {},
    })
  )
  assert.match(disabledSettingsHtml, /Re-enable this connector below/)
  assert.match(disabledSettingsHtml, /Paused/)
  assert.doesNotMatch(disabledSettingsHtml, /aria-label="Disconnect /)

  // Card renders >2 account truncation (+1) and plural "2 need reconnect".
  const largeMultiCatalog = helpers.buildConnectCatalog({
    presets: [],
    servers: multiOverview.servers,
    connections: [
      ...multiOverview.connections,
      {
        connectionId: 'conn_third',
        serverId: 'srv_klaviyo',
        subject: 'ops@archwayai.com',
        accountLabel: 'Brand Three',
        accountSlug: 'brand-three',
        revision: 1,
        status: 'verified' as const,
      },
      {
        connectionId: 'conn_reauth_2',
        serverId: 'srv_klaviyo',
        subject: 'ops@archwayai.com',
        accountLabel: 'Legacy Two',
        accountSlug: 'legacy-two',
        revision: 1,
        status: 'reauth_required' as const,
      },
    ],
    grants: [],
  })
  const largeCardHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, { item: largeMultiCatalog[0]! })
  )
  assert.match(largeCardHtml, /Connected, 3 accounts/)
  assert.match(largeCardHtml, /2 need reconnect/)
  assert.match(largeCardHtml, /\+1/)
})

test('@archwayai/ui Wave 2 Connector Profiles list, panel, drawer, and Config-as-Code primitives render SSR-safely', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')
  const now = '2026-12-16T20:00:00Z'

  const sampleProfile = {
    connectorProfileId: 'prof_1',
    slug: 'growth-ops-ro',
    displayName: 'Growth Ops Read-Only',
    description: 'Read-only analytics across Klaviyo and Stripe.',
    status: 'active' as const,
    revision: 2,
    bindings: [
      {
        bindingId: 'bind_1',
        connectionId: 'conn_ms',
        serverId: 'srv_klaviyo',
        serverSlug: 'klaviyo-mcp',
        accountLabel: 'Fieldwork Goods Prod',
        accountSlug: 'fieldwork-goods-prod',
        accessMode: 'read_only_all' as const,
        allowedTools: [],
        toolAliasPrefix: 'ms',
        pinnedConnectionRevision: null,
        connectionRevision: 3,
      },
      {
        bindingId: 'bind_2',
        connectionId: 'conn_stripe',
        serverId: 'srv_stripe',
        serverSlug: 'stripe',
        accountLabel: 'Stripe Sandbox',
        accountSlug: 'default',
        accessMode: 'explicit' as const,
        allowedTools: ['list_customers', 'create_coupon', 'removed_legacy_tool'],
        toolAliasPrefix: null,
        pinnedConnectionRevision: 1,
        connectionRevision: 2,
        connectionStatus: 'reauth_required' as const,
      },
    ],
    assignments: [
      {
        assignmentId: 'asgn_1',
        connectorProfileId: 'prof_1',
        principalType: 'bot_instance' as const,
        principalId: 'merlin',
        revision: 1,
        expiresAt: '2027-03-16T00:00:00Z',
        revoked: false,
      },
      {
        assignmentId: 'asgn_2',
        connectorProfileId: 'prof_1',
        principalType: 'org_role' as const,
        principalId: 'growth_analyst',
        revision: 1,
        expiresAt: null,
        revoked: false,
      },
      {
        assignmentId: 'asgn_3',
        connectorProfileId: 'prof_1',
        principalType: 'org_user' as const,
        principalId: 'expired@archwayai.com',
        revision: 1,
        expiresAt: '2026-01-01T00:00:00Z',
        revoked: false,
      },
    ],
  }

  assert.equal(helpers.countStaleProfilePins(sampleProfile), 1)
  assert.equal(helpers.isConnectProfileAssignmentExpired(sampleProfile.assignments[0]!, now), false)
  assert.equal(helpers.isConnectProfileAssignmentExpired(sampleProfile.assignments[1]!, now), false)
  assert.equal(helpers.isConnectProfileAssignmentExpired(sampleProfile.assignments[2]!, now), true)
  const counts = helpers.countProfileAssignmentsByType(sampleProfile, now)
  assert.deepEqual(counts, { bots: 1, users: 0, roles: 1, total: 2 })

  const listHtml = renderToStaticMarkup(
    h(connect.ConnectProfilesList, {
      profiles: [sampleProfile],
      searchQuery: '',
      onSearchQueryChange: () => {},
      filter: 'all',
      onFilterChange: () => {},
      now,
      onCreateProfile: () => {},
      onOpenConfigAsCode: () => {},
      onSelectProfile: () => {},
    })
  )
  assert.match(listHtml, /data-slot="connect-profiles-list"/)
  assert.match(listHtml, /Growth Ops Read-Only/)
  assert.match(listHtml, /growth-ops-ro/)
  assert.match(listHtml, /1 stale pin/)
  assert.match(listHtml, /Reconnect needed/)
  assert.match(listHtml, /@ms/)
  assert.match(listHtml, /1 bot/)
  assert.match(listHtml, /1 role/)
  assert.match(listHtml, /Config-as-code/)

  const availableConnections = [
    {
      connection: {
        connectionId: 'conn_ms',
        serverId: 'srv_klaviyo',
        subject: 'mike@archwayai.com',
        accountLabel: 'Fieldwork Goods Prod',
        accountSlug: 'fieldwork-goods-prod',
        revision: 3,
        status: 'verified' as const,
      },
      server: {
        serverId: 'srv_klaviyo',
        slug: 'klaviyo-mcp',
        displayName: 'Klaviyo MCP',
        endpointUrl: 'https://mcp.klaviyo.com/mcp',
        trustClass: 'external_oauth' as const,
        authMode: 'oauth21_cimd' as const,
        status: 'active' as const,
        revision: 1,
        allowedReadTools: ['klaviyo_list_campaigns'],
        allowedWriteTools: ['klaviyo_create_campaign'],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
    },
    {
      connection: {
        connectionId: 'conn_stripe',
        serverId: 'srv_stripe',
        subject: 'mike@archwayai.com',
        accountLabel: 'Stripe Sandbox',
        accountSlug: 'default',
        revision: 2,
        status: 'reauth_required' as const,
      },
      server: {
        serverId: 'srv_stripe',
        slug: 'stripe',
        displayName: 'Stripe MCP',
        endpointUrl: 'https://mcp.stripe.com',
        trustClass: 'external_oauth' as const,
        authMode: 'oauth21_dcr' as const,
        status: 'active' as const,
        revision: 1,
        allowedReadTools: ['list_customers'],
        allowedWriteTools: ['create_coupon'],
        timeoutMs: 15_000,
        maxResponseBytes: 262_144,
      },
    },
  ]

  // ConnectProfilePanel renders in create mode and edit mode (bindings + assignments tabs).
  const createPanelHtml = renderToStaticMarkup(
    h(connect.ConnectProfilePanel, {
      profile: null,
      activeTab: 'bindings',
      onTabChange: () => {},
      availableConnections,
      botInstances: ['merlin'],
      busy: false,
      now,
      onSaveProfile: () => true,
    })
  )
  assert.match(createPanelHtml, /data-slot="connect-profile-panel"/)
  assert.match(createPanelHtml, /New connector profile/)
  assert.match(createPanelHtml, /Create profile/)

  const customPanel = renderToStaticMarkup(
    h(connect.ConnectProfilePanel, {
      profile: sampleProfile,
      activeTab: 'bindings',
      onTabChange: () => {},
      availableConnections,
      botInstances: [],
      busy: false,
      now,
      onSaveProfile: () => true,
      labels: {
        bindings: 'What it can use',
        assignments: 'Who has it',
        slug: 'Address name',
        save: 'Apply',
        editDescription: 'Account access',
      },
    })
  )
  for (const label of ['What it can use', 'Who has it', 'Address name', 'Apply', 'Account access'])
    assert.ok(customPanel.includes(label))
  assert.doesNotMatch(customPanel, /Reusable permission bundle|>Slug</)

  const editBindingsHtml = renderToStaticMarkup(
    h(connect.ConnectProfilePanel, {
      profile: sampleProfile,
      activeTab: 'bindings',
      onTabChange: () => {},
      availableConnections,
      botInstances: ['merlin'],
      busy: false,
      now,
      onSaveProfile: () => true,
      onRevokeProfile: () => true,
    })
  )
  assert.match(editBindingsHtml, /Pinned to rev 1, live account is rev 2/)
  assert.match(editBindingsHtml, /removed_legacy_tool/)
  assert.match(editBindingsHtml, /removed from server/)
  assert.match(editBindingsHtml, /Pinned to connection revision \(required for governed writes\)/)
  assert.match(editBindingsHtml, /Account needs reconnect/)
  assert.match(editBindingsHtml, /Bound accounts/)
  assert.match(editBindingsHtml, /Revoke profile/)
  assert.match(editBindingsHtml, /Assignments \(2\)/)

  const editAssignmentsHtml = renderToStaticMarkup(
    h(connect.ConnectProfilePanel, {
      profile: sampleProfile,
      activeTab: 'assignments',
      onTabChange: () => {},
      availableConnections,
      botInstances: ['merlin'],
      busy: false,
      now,
      onSaveProfile: () => true,
      onAssignProfile: () => true,
      onRevokeAssignment: () => {},
    })
  )
  assert.match(editAssignmentsHtml, /merlin/)
  assert.match(editAssignmentsHtml, /growth_analyst/)
  assert.match(editAssignmentsHtml, /Expired/)
  assert.match(editAssignmentsHtml, /data-slot="connect-profile-assignment-row"[^]*?>Bot<\/span>/)
  const customAssignments = renderToStaticMarkup(
    h(connect.ConnectProfilePanel, {
      profile: sampleProfile,
      activeTab: 'assignments',
      onTabChange: () => {},
      availableConnections,
      botInstances: [],
      busy: false,
      now,
      onSaveProfile: () => true,
      labels: { bot: 'Assistant account' },
    })
  )
  assert.match(
    customAssignments,
    /data-slot="connect-profile-assignment-row"[^]*?>Assistant account<\/span>/
  )

  // ConnectProfileDrawer & ConnectProfilesConfigDialog render SSR-cleanly (empty portal HTML).
  assert.equal(
    renderToStaticMarkup(
      h(connect.ConnectProfileDrawer, {
        open: true,
        onClose: () => {},
        profile: sampleProfile,
        activeTab: 'bindings',
        onTabChange: () => {},
        availableConnections,
        botInstances: ['merlin'],
        busy: false,
        onSaveProfile: () => true,
      })
    ),
    ''
  )

  const configPanelHtml = renderToStaticMarkup(
    h(connect.ConnectProfilesConfigPanel, {
      initialConfig: {
        schemaVersion: 'archway.connect.profiles/v1',
        profiles: [
          {
            slug: 'growth-ops-ro',
            displayName: 'Growth Ops Read-Only',
            description: 'Read-only',
            status: 'active',
            bindings: [],
            assignments: [],
          },
        ],
      },
      busy: false,
      onDiff: async () => null,
      onApply: async () => null,
    })
  )
  assert.match(configPanelHtml, /data-slot="connect-profiles-config-panel"/)
  assert.match(configPanelHtml, /archway\.connect\.profiles\/v1/)
  assert.match(configPanelHtml, /Preview diff/)
  assert.match(configPanelHtml, /Apply manifest/)
  assert.match(configPanelHtml, /Re-pin stale write connections to live revision/)

  assert.equal(
    renderToStaticMarkup(
      h(connect.ConnectProfilesConfigDialog, {
        open: true,
        onClose: () => {},
        initialConfig: null,
        busy: false,
        onDiff: async () => null,
        onApply: async () => null,
      })
    ),
    ''
  )

  // Verify root @archwayai/ui re-exports all Wave 2 primitives and domain-category helpers.
  const rootPkg = await import('../dist/index.js')
  assert.equal(typeof rootPkg.ConnectProfilesList, 'function')
  assert.equal(typeof rootPkg.ConnectProfilePanel, 'function')
  assert.equal(typeof rootPkg.ConnectProfileDrawer, 'function')
  assert.equal(typeof rootPkg.ConnectProfilesConfigPanel, 'function')
  assert.equal(typeof rootPkg.ConnectProfilesConfigDialog, 'function')
  assert.equal(typeof rootPkg.resolveConnectDomainCategory, 'function')
  assert.equal(typeof rootPkg.countConnectDomainCategories, 'function')
  assert.ok(Array.isArray(rootPkg.CONNECT_DOMAIN_CATEGORIES))
})

test('@archwayai/ui Wave 2 connector domain categories, category pills, and multi-token keyword search work cleanly', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')

  assert.equal(
    helpers.resolveConnectDomainCategory('stripe', 'external_oauth'),
    'commerce_payments'
  )
  assert.equal(
    helpers.resolveConnectDomainCategory('klaviyo-mcp', 'external_oauth'),
    'marketing_crm'
  )
  assert.equal(
    helpers.resolveConnectDomainCategory('neon-mcp', 'external_oauth'),
    'engineering_cloud'
  )
  assert.equal(helpers.resolveConnectDomainCategory('posthog', 'external_oauth'), 'analytics_data')
  assert.equal(helpers.resolveConnectDomainCategory('gorgias-mcp', 'external_oauth'), 'support_cx')
  assert.equal(
    helpers.resolveConnectDomainCategory('sentry', 'external_oauth'),
    'engineering_cloud'
  )
  assert.equal(helpers.resolveConnectDomainCategory('notion', 'external_oauth'), 'knowledge_docs')
  assert.equal(helpers.resolveConnectDomainCategory('canva', 'external_oauth'), 'design_content')
  assert.equal(helpers.resolveConnectDomainCategory('exa', 'external_oauth'), 'automation_research')
  assert.equal(
    helpers.resolveConnectDomainCategory('archway-rust-service', 'internal_service'),
    'internal'
  )
  assert.equal(helpers.resolveConnectDomainCategory('custom-acme', 'external_oauth'), 'other')
  assert.equal(
    helpers.resolveConnectDomainCategory('custom-acme', 'external_oauth', 'commerce_payments'),
    'commerce_payments'
  )

  const catalog = helpers.buildConnectCatalog({
    presets: [
      {
        id: 'stripe',
        slug: 'stripe',
        displayName: 'Stripe MCP',
        description: 'Inspect accounts, balances, and invoices.',
        endpointUrl: 'https://mcp.stripe.com',
        trustClass: 'external_oauth' as const,
        authMode: 'oauth21_dcr' as const,
        allowedReadTools: ['list_customers'],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
      {
        id: 'klaviyo-mcp',
        slug: 'klaviyo-mcp',
        displayName: 'Klaviyo MCP',
        description: 'Inspect campaigns, flows, and segments.',
        endpointUrl: 'https://mcp.klaviyo.com/mcp',
        trustClass: 'external_oauth' as const,
        authMode: 'oauth21_cimd' as const,
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
      {
        id: 'neon-mcp',
        slug: 'neon-mcp',
        displayName: 'Neon MCP',
        description: 'Inspect Neon Postgres projects and branches.',
        endpointUrl: 'https://mcp.neon.tech/mcp',
        trustClass: 'external_oauth' as const,
        authMode: 'oauth21_cimd' as const,
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
      {
        id: 'archway-rust-service',
        slug: 'archway-rust-service',
        displayName: 'Archway Rust rmcp Service',
        description: 'First-party internal Archway Rust rmcp service.',
        endpointUrl: '',
        trustClass: 'internal_service' as const,
        authMode: 'service_hmac' as const,
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
    ],
    servers: [
      {
        serverId: 'srv_stripe',
        slug: 'stripe',
        displayName: 'Stripe MCP',
        endpointUrl: 'https://mcp.stripe.com',
        trustClass: 'external_oauth' as const,
        authMode: 'oauth21_dcr' as const,
        status: 'active' as const,
        revision: 1,
        allowedReadTools: ['list_customers'],
        allowedWriteTools: [],
      },
    ],
    connections: [
      {
        connectionId: 'conn_stripe',
        serverId: 'srv_stripe',
        subject: 'mike@archwayai.com',
        accountLabel: 'Archway Stripe',
        accountSlug: 'default',
        revision: 1,
        status: 'verified' as const,
      },
    ],
    grants: [],
  })

  const catCounts = helpers.countConnectDomainCategories(catalog)
  assert.deepEqual(
    catCounts.map((c) => [c.category, c.count]),
    [
      ['commerce_payments', 1],
      ['marketing_crm', 1],
      ['engineering_cloud', 1],
      ['internal', 1],
    ]
  )

  // Multi-token keyword + category filtering.
  assert.equal(helpers.filterConnectCatalog(catalog, 'all', 'email marketing').length, 1)
  assert.equal(
    helpers.filterConnectCatalog(catalog, 'all', 'email marketing')[0]?.slug,
    'klaviyo-mcp'
  )
  assert.equal(helpers.filterConnectCatalog(catalog, 'all', 'postgres sql').length, 1)
  assert.equal(helpers.filterConnectCatalog(catalog, 'all', 'postgres sql')[0]?.slug, 'neon-mcp')
  assert.equal(helpers.filterConnectCatalog(catalog, 'all', '', 'engineering_cloud').length, 1)
  assert.equal(
    helpers.filterConnectCatalog(catalog, 'all', '', 'engineering_cloud')[0]?.slug,
    'neon-mcp'
  )

  // Grid renders category pills, Connected pinned top section, and category-grouped available sections.
  const gridHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogGrid, {
      items: catalog,
      filter: 'all',
      onFilterChange: () => {},
      searchQuery: '',
      onSearchQueryChange: () => {},
    })
  )
  assert.match(gridHtml, /data-slot="connect-category-pills"/)
  assert.match(gridHtml, /All categories/)
  assert.match(gridHtml, /Commerce &amp; payments/)
  assert.match(gridHtml, /Marketing &amp; CRM/)
  assert.match(gridHtml, /Engineering &amp; cloud/)
  assert.match(gridHtml, /Internal services/)
  assert.match(gridHtml, /data-section-id="connected"/)
  assert.match(gridHtml, /data-section-id="marketing_crm"/)
  assert.match(gridHtml, /data-section-id="engineering_cloud"/)

  // Search query shows Clear search button and filters down to matching cards.
  const searchGridHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogGrid, {
      items: catalog,
      filter: 'all',
      onFilterChange: () => {},
      searchQuery: 'postgres',
      onSearchQueryChange: () => {},
    })
  )
  assert.match(searchGridHtml, /aria-label="Clear search"/)
  assert.match(searchGridHtml, /Neon MCP/)
  assert.doesNotMatch(searchGridHtml, /Klaviyo MCP/)

  // Selected category filters to that category cleanly.
  const filteredCategoryHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogGrid, {
      items: catalog,
      filter: 'all',
      onFilterChange: () => {},
      searchQuery: '',
      onSearchQueryChange: () => {},
      selectedCategory: 'marketing_crm',
      onCategoryChange: () => {},
    })
  )
  assert.match(filteredCategoryHtml, /Klaviyo MCP/)
  assert.doesNotMatch(filteredCategoryHtml, /Neon MCP/)
})

test('@archwayai/ui Wave 2.5A brand icons, categories, and keyword coverage match all 70 verified presets', async () => {
  const helpers = await import('../dist/helpers.js')

  const wave25Presets: ReadonlyArray<
    readonly [string, 'external_oauth' | 'internal_service', string]
  > = [
    ['notion', 'external_oauth', 'knowledge_docs'],
    ['sentry', 'external_oauth', 'engineering_cloud'],
    ['stripe', 'external_oauth', 'commerce_payments'],
    ['vercel', 'external_oauth', 'engineering_cloud'],
    ['linear-mcp', 'external_oauth', 'engineering_cloud'],
    ['neon-mcp', 'external_oauth', 'engineering_cloud'],
    ['klaviyo-mcp', 'external_oauth', 'marketing_crm'],
    ['posthog', 'external_oauth', 'analytics_data'],
    ['granola', 'external_oauth', 'knowledge_docs'],
    ['airtable', 'external_oauth', 'knowledge_docs'],
    ['context7', 'external_oauth', 'knowledge_docs'],
    ['amplitude', 'external_oauth', 'analytics_data'],
    ['resend', 'external_oauth', 'marketing_crm'],
    ['zendesk', 'external_oauth', 'support_cx'],
    ['canva', 'external_oauth', 'design_content'],
    ['ramp', 'external_oauth', 'commerce_payments'],
    ['exa', 'external_oauth', 'automation_research'],
    ['supabase', 'external_oauth', 'engineering_cloud'],
    ['cloudflare', 'external_oauth', 'engineering_cloud'],
    ['gorgias-mcp', 'external_oauth', 'support_cx'],
    ['intercom', 'external_oauth', 'support_cx'],
    ['mixpanel', 'external_oauth', 'analytics_data'],
    ['datadog', 'external_oauth', 'engineering_cloud'],
    ['paypal', 'external_oauth', 'commerce_payments'],
    ['square', 'external_oauth', 'commerce_payments'],
    ['webflow', 'external_oauth', 'design_content'],
    ['zapier', 'external_oauth', 'automation_research'],
    ['attio', 'external_oauth', 'marketing_crm'],
    ['miro', 'external_oauth', 'design_content'],
    ['tiktok-ads', 'external_oauth', 'marketing_crm'],
    ['meta-ads', 'external_oauth', 'marketing_crm'],
    ['triple-whale', 'external_oauth', 'analytics_data'],
    ['northbeam', 'external_oauth', 'analytics_data'],
    ['shipbob', 'external_oauth', 'commerce_payments'],
    ['recharge', 'external_oauth', 'commerce_payments'],
    ['skio', 'external_oauth', 'commerce_payments'],
    ['loop-returns', 'external_oauth', 'commerce_payments'],
    ['attentive', 'external_oauth', 'marketing_crm'],
    ['postscript', 'external_oauth', 'marketing_crm'],
    ['yotpo', 'external_oauth', 'marketing_crm'],
    ['firecrawl', 'external_oauth', 'automation_research'],
    ['atlassian', 'external_oauth', 'knowledge_docs'],
    ['railway', 'external_oauth', 'engineering_cloud'],
    ['clerk', 'external_oauth', 'engineering_cloud'],
    ['elevenlabs', 'external_oauth', 'design_content'],
    ['higgsfield', 'external_oauth', 'design_content'],
    ['stripe-link', 'external_oauth', 'commerce_payments'],
    ['shop', 'external_oauth', 'commerce_payments'],
    ['dataforseo', 'external_oauth', 'marketing_crm'],
    ['fullstory', 'external_oauth', 'analytics_data'],
    ['digitalocean', 'external_oauth', 'engineering_cloud'],
    ['gusto', 'external_oauth', 'other'],
    ['upstash', 'external_oauth', 'engineering_cloud'],
    ['clickhouse', 'external_oauth', 'analytics_data'],
    ['robinhood', 'external_oauth', 'commerce_payments'],
    ['cloudflare-browser', 'external_oauth', 'automation_research'],
    ['cloudflare-workers', 'external_oauth', 'engineering_cloud'],
    ['grafana', 'external_oauth', 'engineering_cloud'],
    ['pagerduty', 'external_oauth', 'engineering_cloud'],
    ['honeycomb', 'external_oauth', 'engineering_cloud'],
    ['launchdarkly', 'external_oauth', 'engineering_cloud'],
    ['gitlab', 'external_oauth', 'engineering_cloud'],
    ['semgrep', 'external_oauth', 'engineering_cloud'],
    ['sanity', 'external_oauth', 'design_content'],
    ['algolia', 'external_oauth', 'engineering_cloud'],
    ['clickup', 'external_oauth', 'knowledge_docs'],
    ['monday', 'external_oauth', 'knowledge_docs'],
    ['twilio', 'external_oauth', 'marketing_crm'],
    ['new-relic', 'external_oauth', 'engineering_cloud'],
    ['archway-rust-service', 'internal_service', 'internal'],
  ]

  assert.equal(wave25Presets.length, 70)
  for (const [slug, trustClass, expectedCategory] of wave25Presets) {
    assert.equal(
      helpers.resolveConnectDomainCategory(slug, trustClass),
      expectedCategory,
      `expected category ${expectedCategory} for ${slug}`
    )
    if (trustClass === 'external_oauth') {
      const icon = helpers.resolveConnectBrandIcon(slug)
      assert.ok(icon, `expected brand icon for external preset ${slug}`)
      assert.ok(icon.title.length > 0, `expected non-empty title for ${slug}`)
      assert.ok(
        (typeof icon.path === 'string' && icon.path.length > 0) ||
          (typeof icon.monogram === 'string' && icon.monogram.length > 0),
        `expected SVG path or monogram for ${slug}`
      )
      if (icon.color !== undefined) {
        assert.match(icon.color, /^#[0-9A-Fa-f]{6}$/, `expected valid hex color for ${slug}`)
      }
    }
  }

  // Spot-check Wave 2.5A multi-token keyword search.
  const sampleCatalog = helpers.buildConnectCatalog({
    presets: [
      {
        id: 'shipbob',
        slug: 'shipbob',
        displayName: 'ShipBob MCP',
        description: 'Inspect 3PL fulfillment orders and warehouse inventory.',
        endpointUrl: 'https://api.shipbob.com/developer-api/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_dcr',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
      {
        id: 'tiktok-ads',
        slug: 'tiktok-ads',
        displayName: 'TikTok Ads MCP',
        description: 'Inspect ad campaigns and reporting.',
        endpointUrl: 'https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat',
        trustClass: 'external_oauth',
        authMode: 'oauth21_cimd',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
    ],
    servers: [],
    connections: [],
    grants: [],
  })
  assert.deepEqual(
    helpers.filterConnectCatalog(sampleCatalog, 'all', '3pl fulfillment').map((i) => i.slug),
    ['shipbob']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(sampleCatalog, 'all', 'paid social').map((i) => i.slug),
    ['tiktok-ads']
  )

  // Compact & underscored slug normalization preserves keywords, categories, and brand icons.
  assert.equal(
    helpers.resolveConnectDomainCategory('google-bigquery', 'external_oauth'),
    'analytics_data'
  )
  assert.equal(helpers.resolveConnectBrandIcon('bigquery')?.title, 'BigQuery')
  assert.equal(helpers.resolveConnectBrandIcon('google-bigquery')?.title, 'BigQuery')
  for (const upcomingSlug of [
    'google-ads',
    'google-analytics',
    'google-cloud',
    'google-docs',
    'google-sheets',
    'google-slides',
    'youtube',
    'pinterest',
    'x',
    'databricks',
  ]) {
    assert.ok(
      helpers.resolveConnectBrandIcon(upcomingSlug)?.path,
      `expected SVG path for ${upcomingSlug}`
    )
  }

  // Deep immutability, prototype-free registry, and strict SVG path charset guard across every brand icon.
  assert.equal(Object.getPrototypeOf(helpers.CONNECT_BRAND_ICONS), null)
  const safeSvgPathRe = /^[MmZzLlHhVvCcSsQqTtAa0-9.,+\-\sEe]+$/
  for (const [key, spec] of Object.entries(helpers.CONNECT_BRAND_ICONS)) {
    assert.equal(Object.isFrozen(spec), true, `expected frozen spec for ${key}`)
    if (spec.path !== undefined) {
      assert.match(spec.path, safeSvgPathRe, `expected safe SVG path syntax for ${key}`)
    }
  }
})

test('@archwayai/ui Wave 2.5B auth modes, custom endpoints, static OAuth setup hints, and all 31 new presets', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')

  const wave25bPresets: ReadonlyArray<
    readonly [string, 'external_oauth' | 'external_api_key', string]
  > = [
    ['ahrefs', 'external_oauth', 'marketing_crm'],
    ['gmail', 'external_oauth', 'knowledge_docs'],
    ['google-drive', 'external_oauth', 'knowledge_docs'],
    ['google-calendar', 'external_oauth', 'knowledge_docs'],
    ['google-docs', 'external_oauth', 'knowledge_docs'],
    ['google-sheets', 'external_oauth', 'knowledge_docs'],
    ['google-slides', 'external_oauth', 'design_content'],
    ['google-chat', 'external_oauth', 'knowledge_docs'],
    ['google-tasks', 'external_oauth', 'knowledge_docs'],
    ['google-workspace', 'external_oauth', 'knowledge_docs'],
    ['google-ads', 'external_oauth', 'marketing_crm'],
    ['google-analytics', 'external_oauth', 'analytics_data'],
    ['google-bigquery', 'external_oauth', 'analytics_data'],
    ['google-search-console', 'external_oauth', 'marketing_crm'],
    ['google-merchant', 'external_oauth', 'commerce_payments'],
    ['google-maps', 'external_oauth', 'other'],
    ['google-compute', 'external_oauth', 'engineering_cloud'],
    ['google-gke', 'external_oauth', 'engineering_cloud'],
    ['google-cloud-run', 'external_oauth', 'engineering_cloud'],
    ['google-cloud-storage', 'external_oauth', 'engineering_cloud'],
    ['google-cloud-logging', 'external_oauth', 'engineering_cloud'],
    ['google-cloud-monitoring', 'external_oauth', 'engineering_cloud'],
    ['github-mcp', 'external_oauth', 'engineering_cloud'],
    ['slack-mcp', 'external_oauth', 'knowledge_docs'],
    ['hubspot', 'external_oauth', 'marketing_crm'],
    ['browser-use', 'external_api_key', 'automation_research'],
    ['browserbase', 'external_api_key', 'automation_research'],
    ['tinybird', 'external_api_key', 'analytics_data'],
    ['shopify-storefront', 'external_api_key', 'commerce_payments'],
    ['okendo-mcp', 'external_api_key', 'marketing_crm'],
    ['databricks', 'external_api_key', 'analytics_data'],
  ]

  assert.equal(wave25bPresets.length, 31)
  for (const [slug, trustClass, expectedCategory] of wave25bPresets) {
    assert.equal(
      helpers.resolveConnectDomainCategory(slug, trustClass),
      expectedCategory,
      `expected category ${expectedCategory} for ${slug}`
    )
    const icon = helpers.resolveConnectBrandIcon(slug)
    assert.ok(icon, `expected brand icon for Wave 2.5B preset ${slug}`)
    assert.ok(
      (typeof icon.path === 'string' && icon.path.length > 0) ||
        (typeof icon.monogram === 'string' && icon.monogram.length > 0),
      `expected SVG path or monogram for ${slug}`
    )
  }

  // Verify WCAG >= 3.0:1 dual-mode contrast on #FFFFFF and #16161A for every tinted icon color.
  function hexLuminance(hex: string): number {
    const r = parseInt(hex.slice(1, 3), 16) / 255
    const g = parseInt(hex.slice(3, 5), 16) / 255
    const b = parseInt(hex.slice(5, 7), 16) / 255
    const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  }
  function contrastRatio(a: string, b: string): number {
    const la = hexLuminance(a)
    const lb = hexLuminance(b)
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
  }
  for (const [key, spec] of Object.entries(helpers.CONNECT_BRAND_ICONS)) {
    if (spec.color) {
      assert.ok(
        contrastRatio(spec.color, '#FFFFFF') >= 3.0,
        `light contrast < 3.0 for ${key} (${spec.color})`
      )
      assert.ok(
        contrastRatio(spec.color, '#16161A') >= 3.0,
        `dark contrast < 3.0 for ${key} (${spec.color})`
      )
    }
  }

  // Catalog rendering for unconfigured static OAuth, custom-endpoint, and vaulted API-key connectors.
  const catalog = helpers.buildConnectCatalog({
    presets: [
      {
        id: 'gmail',
        slug: 'gmail',
        displayName: 'Gmail MCP',
        description: 'Search threads and read messages.',
        endpointUrl: 'https://gmailmcp.googleapis.com/mcp/v1',
        trustClass: 'external_oauth',
        authMode: 'oauth21_static',
        staticOAuthProvider: 'google',
        staticOAuthConfigured: false,
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
      {
        id: 'shopify-storefront',
        slug: 'shopify-storefront',
        displayName: 'Shopify Storefront MCP',
        description: 'Search catalog products and storefront UCP tools.',
        endpointUrl: '',
        trustClass: 'external_api_key',
        authMode: 'api_key_bearer',
        requiresCustomEndpoint: true,
        endpointPlaceholder: 'https://your-store.myshopify.com/api/ucp/mcp',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
      {
        id: 'browser-use',
        slug: 'browser-use',
        displayName: 'Browser Use MCP',
        description: 'Run managed cloud browser research.',
        endpointUrl: 'https://api.browser-use.com/v3/mcp',
        trustClass: 'external_api_key',
        authMode: 'api_key_bearer',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
    ],
    servers: [
      {
        serverId: 'srv_bu',
        slug: 'browser-use',
        displayName: 'Browser Use MCP',
        endpointUrl: 'https://api.browser-use.com/v3/mcp',
        trustClass: 'external_api_key',
        authMode: 'api_key_bearer',
        status: 'active',
        revision: 1,
        allowedReadTools: ['list_tasks'],
        allowedWriteTools: [],
      },
    ],
    connections: [
      {
        connectionId: 'conn_bu',
        serverId: 'srv_bu',
        subject: 'mike@archwayai.com',
        accountLabel: 'Prod Key',
        accountSlug: 'prod-key',
        revision: 1,
        status: 'verified',
      },
    ],
    grants: [],
  })

  const gmailItem = catalog.find((i) => i.slug === 'gmail')!
  const shopifyItem = catalog.find((i) => i.slug === 'shopify-storefront')!
  const browserUseItem = catalog.find((i) => i.slug === 'browser-use')!

  const gmailCardHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, { item: gmailItem, onConnect: () => {} })
  )
  assert.match(gmailCardHtml, /App setup required/)

  const shopifyCardHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, { item: shopifyItem, onConnect: () => {} })
  )
  assert.match(shopifyCardHtml, /Configure/)

  const buPanelHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      profileId: 'archwayai',
      connector: browserUseItem,
      activeTab: 'settings',
      onTabChange: () => {},
      botInstances: ['merlin'],
      busy: false,
      granting: false,
      onConnect: () => {},
      onConnectApiKey: () => true,
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
    })
  )
  assert.match(buPanelHtml, />API key</)
  assert.match(buPanelHtml, /Rotate key/)

  // Verify SettingsPanel SSR for unconfigured static OAuth setup hint, custom endpoint placeholder, and legacy host without onConnectApiKey.
  const gmailSettingsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      profileId: 'archwayai',
      connector: gmailItem,
      activeTab: 'settings',
      onTabChange: () => {},
      botInstances: ['merlin'],
      busy: false,
      granting: false,
      onConnect: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
    })
  )
  assert.match(gmailSettingsHtml, /Configure the.*google.*OAuth app credentials/s)

  const shopifySettingsHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      profileId: 'archwayai',
      connector: shopifyItem,
      activeTab: 'settings',
      onTabChange: () => {},
      botInstances: ['merlin'],
      busy: false,
      granting: false,
      onConnect: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
    })
  )
  assert.match(shopifySettingsHtml, /https:\/\/your-store\.myshopify\.com\/api\/ucp\/mcp/)
  assert.match(shopifySettingsHtml, /Configure/)

  const buLegacyPanelHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      profileId: 'archwayai',
      connector: browserUseItem,
      activeTab: 'settings',
      onTabChange: () => {},
      botInstances: ['merlin'],
      busy: false,
      granting: false,
      onConnect: () => {},
      onAddAccount: () => true,
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
    })
  )
  assert.doesNotMatch(buLegacyPanelHtml, /Add account/)

  const listHtml = renderToStaticMarkup(
    h(connect.ConnectConnectorList, {
      connectors: [
        {
          serverId: 'srv_bu',
          slug: 'browser-use',
          displayName: 'Browser Use MCP',
          endpointUrl: 'https://api.browser-use.com/v3/mcp',
          trustClass: 'external_api_key',
          authMode: 'api_key_bearer',
          status: 'active',
          allowedReadTools: ['list_tasks'],
          allowedWriteTools: [],
          connectionStatus: 'verified',
        },
      ],
    })
  )
  assert.match(listHtml, /Vaulted API key/)
  assert.match(listHtml, />API key</)

  // Wave 2.5C native adapter brand icons and domain taxonomy
  for (const [slug, expectedCategory, expectedTitle] of [
    ['shopify-admin', 'commerce_payments', 'Shopify Admin'],
    ['youtube', 'marketing_crm', 'YouTube'],
    ['pinterest-ads', 'marketing_crm', 'Pinterest Ads'],
  ] as const) {
    const icon = helpers.resolveConnectBrandIcon(slug)
    assert.ok(icon?.path, `expected CC0 SVG path icon for ${slug}`)
    assert.equal(icon.title, expectedTitle)
    assert.equal(
      helpers.resolveConnectDomainCategory(
        slug,
        slug === 'shopify-admin' ? 'external_api_key' : 'external_oauth'
      ),
      expectedCategory
    )
  }
})

test('@archwayai/ui Wave 2.5D/2.5E/2.5E-2 brand icons, domain categories, keywords, and catalog grid cover all 33 new presets', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')

  const wave25dePresets: ReadonlyArray<
    readonly [string, 'external_oauth' | 'external_api_key', string, readonly string[]]
  > = [
    ['tapcart', 'external_oauth', 'commerce_payments', ['tapcart', 'mobile-app', 'push']],
    ['builder-cms', 'external_oauth', 'design_content', ['builder', 'cms', 'landing-pages']],
    ['builder-code', 'external_oauth', 'design_content', ['builder', 'design-system', 'code']],
    ['loyaltylion', 'external_oauth', 'marketing_crm', ['loyaltylion', 'loyalty', 'rewards']],
    ['shiphero', 'external_oauth', 'commerce_payments', ['shiphero', 'wms', '3pl']],
    ['fairing', 'external_oauth', 'analytics_data', ['fairing', 'surveys', 'post-purchase']],
    ['sourcemedium', 'external_oauth', 'analytics_data', ['sourcemedium', 'warehouse', 'bi']],
    ['grin', 'external_oauth', 'marketing_crm', ['grin', 'creator', 'influencer']],
    ['xero', 'external_oauth', 'commerce_payments', ['xero', 'accounting', 'pnl']],
    ['braze', 'external_oauth', 'marketing_crm', ['braze', 'lifecycle', 'push']],
    ['richpanel', 'external_oauth', 'support_cx', ['richpanel', 'helpdesk', 'tickets']],
    ['replo', 'external_oauth', 'design_content', ['replo', 'landing-pages', 'cro']],
    ['pagefly', 'external_oauth', 'design_content', ['pagefly', 'landing-pages', 'cro']],
    ['kustomer', 'external_oauth', 'support_cx', ['kustomer', 'helpdesk', 'cx']],
    ['junip', 'external_oauth', 'marketing_crm', ['junip', 'reviews', 'ugc']],
    ['shippo', 'external_oauth', 'commerce_payments', ['shippo', 'carriers', 'labels']],
    [
      'aftership',
      'external_oauth',
      'commerce_payments',
      ['aftership', 'tracking', 'post-purchase'],
    ],
    ['omnisend', 'external_oauth', 'marketing_crm', ['omnisend', 'campaigns', 'automations']],
    ['polar-analytics', 'external_oauth', 'analytics_data', ['polar-analytics', 'mer', 'cac']],
    ['knocommerce', 'external_oauth', 'analytics_data', ['knocommerce', 'surveys', 'attribution']],
    ['avalara-avatax', 'external_oauth', 'commerce_payments', ['avalara', 'avatax', 'tax']],
    [
      'avalara-returns',
      'external_oauth',
      'commerce_payments',
      ['avalara', 'tax-returns', 'filings'],
    ],
    ['superfiliate', 'external_oauth', 'marketing_crm', ['superfiliate', 'affiliate', 'referrals']],
    ['intelligems', 'external_oauth', 'analytics_data', ['intelligems', 'ab-testing', 'pricing']],
    ['rebuy', 'external_api_key', 'commerce_payments', ['rebuy', 'smart-cart', 'upsell']],
    ['shipstation', 'external_api_key', 'commerce_payments', ['shipstation', 'shipping', 'labels']],
    ['smile', 'external_api_key', 'marketing_crm', ['smile', 'loyalty', 'vip']],
    ['judgeme', 'external_api_key', 'marketing_crm', ['judgeme', 'reviews', 'social-proof']],
    [
      'loop-subscriptions',
      'external_api_key',
      'commerce_payments',
      ['loop', 'subscriptions', 'churn'],
    ],
    [
      'shopify-admin-oauth',
      'external_oauth',
      'commerce_payments',
      ['shopify', 'admin', 'oauth', 'inventory'],
    ],
    [
      'quickbooks',
      'external_oauth',
      'commerce_payments',
      ['quickbooks', 'intuit', 'balance-sheet'],
    ],
    ['impact', 'external_api_key', 'marketing_crm', ['impact', 'affiliate', 'promo-codes']],
    [
      'cin7-core',
      'external_api_key',
      'commerce_payments',
      ['cin7', 'dear', 'erp', 'purchase-orders'],
    ],
  ]

  assert.equal(wave25dePresets.length, 33)

  const hexToRgb = (hex: string): readonly [number, number, number] => [
    Number.parseInt(hex.slice(1, 3), 16) / 255,
    Number.parseInt(hex.slice(3, 5), 16) / 255,
    Number.parseInt(hex.slice(5, 7), 16) / 255,
  ]
  const relativeLuminance = (hex: string): number => {
    const [r, g, b] = hexToRgb(hex).map((c) =>
      c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    )
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrastRatio = (a: string, b: string): number => {
    const la = relativeLuminance(a)
    const lb = relativeLuminance(b)
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
  }
  const archwaySurfaces = [
    '#FFFFFF',
    '#FAF9F7',
    '#F5F4F1',
    '#F3F2EF',
    '#F3F1ED',
    '#16161A',
    '#1C1C21',
    '#1E1E24',
  ] as const

  for (const [slug, trustClass, expectedCategory] of wave25dePresets) {
    const resolvedCategory = helpers.resolveConnectDomainCategory(slug, trustClass)
    assert.notEqual(resolvedCategory, 'other', `expected non-other category for ${slug}`)
    assert.equal(
      resolvedCategory,
      expectedCategory,
      `expected category ${expectedCategory} for ${slug}`
    )

    const icon = helpers.resolveConnectBrandIcon(slug)
    assert.ok(icon, `expected ConnectBrandIconSpec for ${slug}`)
    assert.ok(icon.title.length > 0, `expected non-empty icon title for ${slug}`)
    assert.ok(
      (typeof icon.path === 'string' && icon.path.length > 0) ||
        (typeof icon.monogram === 'string' && icon.monogram.length > 0),
      `expected SVG path or monogram for ${slug}`
    )
    if (icon.color !== undefined) {
      assert.match(icon.color, /^#[0-9A-Fa-f]{6}$/, `expected valid hex color for ${slug}`)
      for (const surface of archwaySurfaces) {
        const ratio = contrastRatio(icon.color, surface)
        assert.ok(
          ratio >= 3.0,
          `expected WCAG >= 3.0:1 contrast for ${slug} (${icon.color}) on ${surface}, got ${ratio.toFixed(2)}:1`
        )
      }
    }

    const iconHtml = renderToStaticMarkup(
      h(connect.ConnectConnectorIcon, { slug, category: 'external_mcp' })
    )
    assert.match(iconHtml, new RegExp(`data-icon-brand="${slug}"`))
    assert.doesNotMatch(iconHtml, /data-icon-brand="mcp"/)
  }

  // Verify zero exact duplicate monograms across CONNECT_BRAND_ICONS and zero case-insensitive
  // collisions for any Wave 2.5D/2.5E/2.5E-2 monogram against any other registry entry.
  const exactMonogramOwners = new Map<string, string>()
  const lowerMonogramOwners = new Map<string, string[]>()
  for (const [key, spec] of Object.entries(helpers.CONNECT_BRAND_ICONS)) {
    if (!spec.monogram) continue
    assert.equal(
      exactMonogramOwners.has(spec.monogram),
      false,
      `duplicate exact monogram "${spec.monogram}" on ${key} and ${exactMonogramOwners.get(spec.monogram)}`
    )
    exactMonogramOwners.set(spec.monogram, key)
    const lower = spec.monogram.toLowerCase()
    const owners = lowerMonogramOwners.get(lower) ?? []
    owners.push(key)
    lowerMonogramOwners.set(lower, owners)
  }
  for (const [slug] of wave25dePresets) {
    const icon = helpers.resolveConnectBrandIcon(slug)
    if (!icon?.monogram) continue
    const owners = lowerMonogramOwners.get(icon.monogram.toLowerCase()) ?? []
    assert.equal(
      owners.length,
      1,
      `expected unique case-insensitive monogram for ${slug} ("${icon.monogram}"), collided with: ${owners.join(', ')}`
    )
  }

  // Verify Shopify Admin (OAuth) reuses the canonical Shopify SVG path and #5E8E3E tint.
  const shopifyBaseIcon = helpers.resolveConnectBrandIcon('shopify')
  const shopifyOauthIcon = helpers.resolveConnectBrandIcon('shopify-admin-oauth')
  assert.ok(shopifyOauthIcon?.path, 'expected SVG path for shopify-admin-oauth')
  assert.equal(shopifyOauthIcon.path, shopifyBaseIcon?.path)
  assert.equal(shopifyOauthIcon.color, '#5E8E3E')
  assert.equal(shopifyOauthIcon.title, 'Shopify Admin (OAuth)')
  assert.equal(
    helpers.resolveConnectBrandIcon('shopify_admin_oauth-mcp')?.title,
    'Shopify Admin (OAuth)'
  )
  assert.equal(helpers.resolveConnectBrandIcon('polar_analytics-mcp')?.title, 'Polar Analytics')
  assert.equal(helpers.resolveConnectBrandIcon('cin7_core')?.title, 'Cin7 Core')

  // Build a catalog covering all 33 presets without passing explicit domainCategory/tags to prove
  // KNOWN_SLUG_DOMAIN_CATEGORIES and KNOWN_SLUG_KEYWORDS work standalone.
  const catalog = helpers.buildConnectCatalog({
    presets: wave25dePresets.map(([slug, trustClass]) => ({
      id: slug,
      slug,
      displayName:
        slug === 'shopify-admin-oauth'
          ? 'Shopify Admin (OAuth)'
          : slug
              .split('-')
              .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
              .join(' '),
      description: `Connector preset for ${slug}.`,
      endpointUrl:
        slug === 'shopify-admin-oauth' ||
        slug === 'quickbooks' ||
        slug === 'judgeme' ||
        slug === 'impact' ||
        slug === 'cin7-core'
          ? ''
          : `https://mcp.${slug}.example.com/mcp`,
      trustClass,
      authMode:
        trustClass === 'external_api_key'
          ? ('api_key_bearer' as const)
          : slug === 'shopify-admin-oauth' || slug === 'quickbooks'
            ? ('oauth21_static' as const)
            : ('oauth21_dcr' as const),
      ...(slug === 'shopify-admin-oauth'
        ? {
            staticOAuthProvider: 'shopify',
            requiresCustomEndpoint: true,
            endpointPlaceholder: 'https://your-store.myshopify.com/admin/api/2026-04/graphql.json',
          }
        : {}),
      allowedReadTools: [],
      allowedWriteTools: [],
      timeoutMs: 15_000,
      maxResponseBytes: 1_048_576,
    })),
    servers: [],
    connections: [],
    grants: [],
  })

  assert.equal(catalog.length, 33)
  const itemBySlug = new Map(catalog.map((item) => [item.slug, item]))
  for (const [slug, , expectedCategory, expectedKeywords] of wave25dePresets) {
    const item = itemBySlug.get(slug)
    assert.ok(item, `expected catalog item for ${slug}`)
    assert.equal(item.domainCategory, expectedCategory)
    for (const kw of expectedKeywords) {
      assert.ok(
        item.searchKeywords.includes(kw),
        `expected keyword "${kw}" in searchKeywords for ${slug}`
      )
    }
  }

  // Multi-token keyword search across Wave 2.5D / 2.5E / 2.5E-2 presets.
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'mobile app push').map((i) => i.slug),
    ['tapcart']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'ab testing pricing').map((i) => i.slug),
    ['intelligems']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'smart cart upsell').map((i) => i.slug),
    ['rebuy']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'balance sheet intuit').map((i) => i.slug),
    ['quickbooks']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'purchase orders dear').map((i) => i.slug),
    ['cin7-core']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'promo codes affiliate').map((i) => i.slug),
    ['impact']
  )
  assert.deepEqual(
    helpers.filterConnectCatalog(catalog, 'all', 'tax returns filings').map((i) => i.slug),
    ['avalara-returns']
  )

  // Verify buildConnectCatalog passes preset.domainCategory and server.domainCategory into
  // resolveConnectDomainCategory (with server.domainCategory taking precedence).
  const explicitCategoryCatalog = helpers.buildConnectCatalog({
    presets: [
      {
        id: 'custom-preset-only',
        slug: 'custom-preset-only',
        displayName: 'Custom Preset Only',
        description: 'Preset with explicit domainCategory.',
        endpointUrl: 'https://preset.example.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_dcr',
        domainCategory: 'analytics_data',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
      {
        id: 'custom-server-override',
        slug: 'custom-server-override',
        displayName: 'Custom Server Override',
        description: 'Preset overridden by server domainCategory.',
        endpointUrl: 'https://override.example.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_dcr',
        domainCategory: 'marketing_crm',
        allowedReadTools: [],
        allowedWriteTools: [],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
    ],
    servers: [
      {
        serverId: 'srv_override',
        slug: 'custom-server-override',
        displayName: 'Custom Server Override',
        endpointUrl: 'https://override.example.com/mcp',
        trustClass: 'external_oauth',
        authMode: 'oauth21_dcr',
        status: 'active',
        domainCategory: 'support_cx',
        allowedReadTools: [],
        allowedWriteTools: [],
        revision: 1,
      },
    ],
    connections: [],
    grants: [],
  })
  const explicitBySlug = new Map(explicitCategoryCatalog.map((i) => [i.slug, i]))
  assert.equal(explicitBySlug.get('custom-preset-only')?.domainCategory, 'analytics_data')
  assert.equal(explicitBySlug.get('custom-server-override')?.domainCategory, 'support_cx')

  // Verify ConnectCatalogGrid renders all 33 presets cleanly, including shopify-admin-oauth
  // showing the Shopify SVG (#5E8E3E) and "Configure Shopify Admin (OAuth)" CTA.
  const gridHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogGrid, {
      items: catalog,
      filter: 'all',
      onFilterChange: () => {},
      searchQuery: '',
      onSearchQueryChange: () => {},
      onConnect: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(gridHtml, /data-slot="connect-catalog-grid"/)
  assert.match(gridHtml, /data-connector-slug="shopify-admin-oauth"/)
  assert.match(gridHtml, /data-icon-brand="shopify-admin-oauth"/)
  assert.match(gridHtml, /#5E8E3E/)
  assert.match(gridHtml, /aria-label="Configure Shopify Admin \(OAuth\)"/)
  assert.match(gridHtml, />Configure</)
  assert.match(gridHtml, /Commerce &amp; payments/)
  assert.match(gridHtml, /Marketing &amp; CRM/)
  assert.match(gridHtml, /Analytics &amp; data/)
  assert.match(gridHtml, /Support &amp; CX/)
  assert.match(gridHtml, /Design &amp; content/)
  assert.doesNotMatch(gridHtml, /Other connectors/)
})

test('@archwayai/ui Connect polish upgrades 5 CC0 SVG brand marks and guides Bot access when tools are unsaved', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')

  const hexToRgb = (hex: string): readonly [number, number, number] => [
    Number.parseInt(hex.slice(1, 3), 16) / 255,
    Number.parseInt(hex.slice(3, 5), 16) / 255,
    Number.parseInt(hex.slice(5, 7), 16) / 255,
  ]
  const relativeLuminance = (hex: string): number => {
    const [r, g, b] = hexToRgb(hex).map((c) =>
      c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    )
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrastRatio = (a: string, b: string): number => {
    const la = relativeLuminance(a)
    const lb = relativeLuminance(b)
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
  }
  const archwaySurfaces = [
    '#FFFFFF',
    '#FAF9F7',
    '#F5F4F1',
    '#F3F2EF',
    '#F3F1ED',
    '#16161A',
    '#1C1C21',
    '#1E1E24',
  ] as const

  const upgradedSvgSlugs = ['quickbooks', 'xero', 'aftership', 'gusto', 'sanity'] as const
  for (const slug of upgradedSvgSlugs) {
    const spec = helpers.resolveConnectBrandIcon(slug)
    assert.ok(spec, `expected icon spec for ${slug}`)
    assert.ok(
      typeof spec.path === 'string' && spec.path.length > 40,
      `expected SVG path for ${slug}`
    )
    assert.equal(spec.monogram, undefined, `expected monogram removed for ${slug}`)
    assert.ok(spec.color, `expected contrast-checked tint for ${slug}`)
    for (const surface of archwaySurfaces) {
      const ratio = contrastRatio(spec.color, surface)
      assert.ok(
        ratio >= 3.0,
        `expected WCAG >= 3.0:1 contrast for ${slug} (${spec.color}) on ${surface}, got ${ratio.toFixed(2)}:1`
      )
    }

    const html = renderToStaticMarkup(
      h(connect.ConnectConnectorIcon, { slug, category: 'external_mcp' })
    )
    assert.match(html, /<svg[^>]*viewBox="0 0 24 24"/)
    assert.match(html, /<path[^>]*\bd="/)
    assert.match(html, new RegExp(`data-icon-brand="${slug}"`))
  }

  // Replo uses an intentionally monochrome black/white brand mark inheriting currentColor.
  const reploSpec = helpers.resolveConnectBrandIcon('replo')
  assert.equal(reploSpec?.monogram, 'Re')
  assert.equal(reploSpec?.color, undefined)

  // Runtime non-string values must never coerce through RegExp.prototype.test.
  assert.equal(helpers.isValidConnectToolName(undefined as unknown as string), false)
  assert.equal(helpers.isValidConnectToolName(null as unknown as string), false)
  assert.equal(helpers.isValidConnectToolName(123 as unknown as string), false)
  assert.equal(helpers.isValidConnectToolName({} as unknown as string), false)

  const makeTool = (
    name: string,
    opts?: Partial<{
      description: string
      readOnlyHint: boolean
      destructiveHint: boolean
      idempotentHint: boolean
      suggestedAccess: 'read' | 'write'
    }>
  ) => ({
    name,
    description: opts?.description ?? '',
    readOnlyHint: opts?.readOnlyHint ?? true,
    destructiveHint: opts?.destructiveHint ?? false,
    idempotentHint: opts?.idempotentHint ?? true,
    suggestedAccess: opts?.suggestedAccess ?? ('read' as const),
  })

  // Partitioning enforces fail-closed write precedence (including catalog.tools suggestedAccess
  // and destructiveHint overrides), drops non-string / invalid names, and handles prototype keys.
  const partitioned = helpers.partitionDiscoveredConnectTools({
    connectionId: 'conn_cal_1',
    connectionRevision: 1,
    serverId: 'srv_cal',
    serverSlug: 'google-calendar',
    tools: [
      makeTool('list_events', { description: '  List calendar events  ' }),
      makeTool('create_event', {
        description: 'Create event',
        readOnlyHint: false,
        suggestedAccess: 'write',
      }),
      makeTool('purge_calendar', {
        description: 'Destructive tool misclassified in suggestedReadTools',
        readOnlyHint: false,
        destructiveHint: true,
        suggestedAccess: 'read',
      }),
      makeTool('secret_write', {
        description: 'Write tool misclassified in suggestedReadTools',
        readOnlyHint: false,
        suggestedAccess: 'write',
      }),
      makeTool('bad/tool name', { description: 'Ignored' }),
      makeTool('__proto__', { description: 'Prototype key safe' }),
      makeTool('constructor', { description: 'Constructor key safe' }),
      makeTool('toString', { description: 'toString key safe' }),
    ],
    suggestedReadTools: [
      'list_events',
      'create_event',
      'purge_calendar',
      'secret_write',
      'list_events',
      'bad/tool name',
      '__proto__',
      'constructor',
      'toString',
      undefined as unknown as string,
      null as unknown as string,
      123 as unknown as string,
    ],
    suggestedWriteTools: [
      'create_event',
      'delete_event',
      'bad space',
      undefined as unknown as string,
    ],
  })
  assert.deepEqual(partitioned.writeTools, [
    'create_event',
    'delete_event',
    'purge_calendar',
    'secret_write',
  ])
  assert.deepEqual(partitioned.readTools, ['list_events', '__proto__', 'constructor', 'toString'])
  assert.equal(partitioned.descriptions.get('list_events'), 'List calendar events')
  assert.equal(partitioned.descriptions.get('__proto__'), 'Prototype key safe')
  assert.equal(partitioned.descriptions.get('constructor'), 'Constructor key safe')
  assert.equal(partitioned.descriptions.get('toString'), 'toString key safe')
  assert.equal(partitioned.descriptions.has('bad/tool name'), false)

  // Non-array runtime payloads fail closed cleanly without throwing.
  const malformedPartitioned = helpers.partitionDiscoveredConnectTools({
    connectionId: 'conn_cal_1',
    connectionRevision: 1,
    serverId: 'srv_cal',
    serverSlug: 'google-calendar',
    tools: null as unknown as [],
    suggestedReadTools: undefined as unknown as [],
    suggestedWriteTools: 'not-an-array' as unknown as [],
  })
  assert.deepEqual(malformedPartitioned.readTools, [])
  assert.deepEqual(malformedPartitioned.writeTools, [])
  assert.equal(malformedPartitioned.descriptions.size, 0)

  const calendarCatalog = helpers.buildConnectCatalog({
    presets: [
      {
        id: 'google-calendar-governed',
        slug: 'google-calendar-governed',
        displayName: 'Google Calendar Governed',
        description: 'Preset with audited write tool governance.',
        endpointUrl: 'https://calendarmcp.googleapis.com/mcp/v1',
        trustClass: 'external_oauth',
        authMode: 'oauth21_static',
        allowedReadTools: [],
        allowedWriteTools: ['preset_delete_event'],
        timeoutMs: 15_000,
        maxResponseBytes: 1_048_576,
      },
    ],
    servers: [
      {
        serverId: 'srv_cal',
        slug: 'google-calendar',
        displayName: 'Google Calendar MCP',
        endpointUrl: 'https://calendarmcp.googleapis.com/mcp/v1',
        trustClass: 'external_oauth',
        authMode: 'oauth21_static',
        status: 'active',
        allowedReadTools: [],
        allowedWriteTools: [],
        revision: 1,
      },
      {
        serverId: 'srv_cal_saved',
        slug: 'google-calendar-saved',
        displayName: 'Google Calendar Saved',
        endpointUrl: 'https://calendarmcp.googleapis.com/mcp/v1',
        trustClass: 'external_oauth',
        authMode: 'oauth21_static',
        status: 'active',
        allowedReadTools: ['list_events'],
        allowedWriteTools: ['create_event'],
        revision: 2,
      },
      {
        serverId: 'srv_cal_governed',
        slug: 'google-calendar-governed',
        displayName: 'Google Calendar Governed',
        endpointUrl: 'https://calendarmcp.googleapis.com/mcp/v1',
        trustClass: 'external_oauth',
        authMode: 'oauth21_static',
        status: 'active',
        allowedReadTools: [],
        allowedWriteTools: ['delete_record'],
        revision: 1,
      },
      {
        serverId: 'srv_cal_disabled',
        slug: 'google-calendar-disabled',
        displayName: 'Google Calendar Disabled',
        endpointUrl: 'https://calendarmcp.googleapis.com/mcp/v1',
        trustClass: 'external_oauth',
        authMode: 'oauth21_static',
        status: 'disabled',
        allowedReadTools: [],
        allowedWriteTools: [],
        revision: 1,
      },
    ],
    connections: [
      {
        connectionId: 'conn_cal_1',
        serverId: 'srv_cal',
        subject: 'ops@example.com',
        status: 'verified',
        revision: 1,
      },
      {
        connectionId: 'conn_cal_reauth',
        serverId: 'srv_cal',
        subject: 'old@example.com',
        status: 'reauth_required',
        revision: 1,
      },
      {
        connectionId: 'conn_cal_saved',
        serverId: 'srv_cal_saved',
        subject: 'ops@example.com',
        status: 'verified',
        revision: 3,
      },
      {
        connectionId: 'conn_cal_governed',
        serverId: 'srv_cal_governed',
        subject: 'ops@example.com',
        status: 'verified',
        revision: 1,
      },
      {
        connectionId: 'conn_cal_disabled',
        serverId: 'srv_cal_disabled',
        subject: 'ops@example.com',
        status: 'verified',
        revision: 1,
      },
    ],
    grants: [],
  })

  const emptyCal = calendarCatalog.find((c) => c.slug === 'google-calendar')!
  const savedCal = calendarCatalog.find((c) => c.slug === 'google-calendar-saved')!
  const governedCal = calendarCatalog.find((c) => c.slug === 'google-calendar-governed')!
  const disabledCal = calendarCatalog.find((c) => c.slug === 'google-calendar-disabled')!

  const discoveredCal = {
    connectionId: 'conn_cal_1',
    connectionRevision: 1,
    serverId: 'srv_cal',
    serverSlug: 'google-calendar',
    tools: [
      makeTool('list_events'),
      makeTool('get_event'),
      makeTool('create_event', { readOnlyHint: false, suggestedAccess: 'write' }),
    ],
    suggestedReadTools: ['list_events', 'get_event', 'create_event'],
    suggestedWriteTools: ['create_event'],
  }

  // Strictly enforces connectionId, connectionRevision, serverId, verified status, and write dedup.
  assert.equal(helpers.countUnsavedDiscoveredConnectTools(emptyCal, null), 0)
  assert.equal(helpers.countUnsavedDiscoveredConnectTools(emptyCal, discoveredCal), 3)
  assert.equal(
    helpers.countUnsavedDiscoveredConnectTools(emptyCal, {
      ...discoveredCal,
      connectionRevision: 2,
    }),
    0
  )
  assert.equal(
    helpers.countUnsavedDiscoveredConnectTools(emptyCal, {
      ...discoveredCal,
      serverId: 'srv_other',
    }),
    0
  )
  assert.equal(
    helpers.countUnsavedDiscoveredConnectTools(emptyCal, {
      ...discoveredCal,
      connectionId: 'conn_cal_reauth',
    }),
    0
  )
  assert.equal(
    helpers.countUnsavedDiscoveredConnectTools(emptyCal, {
      ...discoveredCal,
      tools: [makeTool('bad/tool')],
      suggestedReadTools: ['bad/tool'],
      suggestedWriteTools: [],
    }),
    0
  )
  // savedCal already has list_events (read) and create_event (write); only get_event is unsaved.
  const discoveredSavedDelta = {
    ...discoveredCal,
    connectionId: 'conn_cal_saved',
    connectionRevision: 3,
    serverId: 'srv_cal_saved',
    serverSlug: 'google-calendar-saved',
  }
  assert.equal(helpers.countUnsavedDiscoveredConnectTools(savedCal, discoveredSavedDelta), 1)
  const discoveredSavedUpToDate = {
    connectionId: 'conn_cal_saved',
    connectionRevision: 3,
    serverId: 'srv_cal_saved',
    serverSlug: 'google-calendar-saved',
    tools: [
      makeTool('list_events'),
      makeTool('create_event', { readOnlyHint: false, suggestedAccess: 'write' }),
    ],
    suggestedReadTools: ['list_events'],
    suggestedWriteTools: ['create_event'],
  }
  assert.equal(helpers.countUnsavedDiscoveredConnectTools(savedCal, discoveredSavedUpToDate), 0)

  const noopHandlers = {
    profileId: 'archwayai',
    onTabChange: () => {},
    botInstances: ['merlin'],
    busy: false,
    granting: false,
    onClose: () => {},
    onConnect: () => {},
    onDisconnect: () => {},
    onSavePolicy: () => true,
    onRemoveServer: () => true,
    onGrantBot: () => true,
    onRevokeGrant: () => {},
  }

  // 1. Bot access with empty saved tools + onDiscoverTools shows Sync guidance.
  const emptyBotSyncHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      onDiscoverTools: async () => null,
      connector: emptyCal,
      activeTab: 'bot_access',
    })
  )
  assert.match(emptyBotSyncHtml, /data-slot="connect-bot-empty-tools-hint"/)
  assert.match(emptyBotSyncHtml, /Sync and save tools in Permissions/)
  assert.match(emptyBotSyncHtml, /Go to Permissions/)
  assert.match(emptyBotSyncHtml, /Allowed tools \(comma-separated\)/)

  // 2. Bot access without onDiscoverTools uses Configure copy instead of Sync copy.
  const emptyBotNoSyncHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      connector: emptyCal,
      activeTab: 'bot_access',
    })
  )
  assert.match(emptyBotNoSyncHtml, /data-slot="connect-bot-empty-tools-hint"/)
  assert.match(emptyBotNoSyncHtml, /Configure and save tools in Permissions/)
  assert.doesNotMatch(emptyBotNoSyncHtml, /Sync and save tools in Permissions/)

  // 3. Bot access with empty saved tools + matching discovered catalog shows unsaved-sync hint
  //    with role="status" on <p> only (not wrapping the button) and aui-num count.
  const emptyBotUnsavedSyncHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      onDiscoverTools: async () => null,
      connector: emptyCal,
      initialDiscoveredCatalog: discoveredCal,
      activeTab: 'bot_access',
    })
  )
  assert.match(emptyBotUnsavedSyncHtml, /data-slot="connect-bot-unsaved-sync-hint"/)
  assert.doesNotMatch(emptyBotUnsavedSyncHtml, /data-slot="connect-bot-empty-tools-hint"/)
  assert.match(emptyBotUnsavedSyncHtml, /<p role="status"/)
  assert.doesNotMatch(
    emptyBotUnsavedSyncHtml,
    /data-slot="connect-bot-unsaved-sync-hint"[^>]*role="status"/
  )
  assert.match(emptyBotUnsavedSyncHtml, /class="aui-num[^"]*">3</)
  assert.match(emptyBotUnsavedSyncHtml, /synced tools in Permissions are not saved yet/)
  assert.match(emptyBotUnsavedSyncHtml, /Review &amp; save permissions/)

  // 4. Bot access WITH saved tools + newly synced tools shows BOTH clickable pills AND unsaved hint.
  const savedBotDeltaHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      onDiscoverTools: async () => null,
      connector: savedCal,
      initialDiscoveredCatalog: discoveredSavedDelta,
      activeTab: 'bot_access',
    })
  )
  assert.match(savedBotDeltaHtml, /list_events/)
  assert.match(savedBotDeltaHtml, /data-slot="connect-bot-unsaved-sync-hint"/)
  assert.match(savedBotDeltaHtml, /class="aui-num[^"]*">1</)
  assert.match(savedBotDeltaHtml, /newly synced tool in Permissions is not enabled yet/)
  assert.match(savedBotDeltaHtml, /Review &amp; save permissions/)

  // 5. Bot access with saved tools and zero unsaved synced delta hides both hints.
  const savedBotCleanHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      connector: savedCal,
      initialDiscoveredCatalog: discoveredSavedUpToDate,
      activeTab: 'bot_access',
    })
  )
  assert.doesNotMatch(savedBotCleanHtml, /data-slot="connect-bot-empty-tools-hint"/)
  assert.doesNotMatch(savedBotCleanHtml, /data-slot="connect-bot-unsaved-sync-hint"/)
  assert.match(savedBotCleanHtml, /list_events/)
  assert.match(savedBotCleanHtml, /Additional tools \(optional, comma-separated\)/)

  // 6. Stale connectionRevision catalog fails closed on Bot access (no unsaved-sync hint).
  const staleRevBotHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      connector: emptyCal,
      initialDiscoveredCatalog: { ...discoveredCal, connectionRevision: 99 },
      activeTab: 'bot_access',
    })
  )
  assert.doesNotMatch(staleRevBotHtml, /data-slot="connect-bot-unsaved-sync-hint"/)
  assert.match(staleRevBotHtml, /data-slot="connect-bot-empty-tools-hint"/)

  // 7. Permissions tab with up-to-date sync shows "Already up to date." instead of save prompt.
  const permsUpToDateHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      onDiscoverTools: async () => null,
      connector: savedCal,
      initialDiscoveredCatalog: discoveredSavedUpToDate,
      activeTab: 'permissions',
    })
  )
  assert.match(permsUpToDateHtml, /Already up to date\./)
  assert.doesNotMatch(permsUpToDateHtml, /Review and save permissions\./)

  // 8. Fail-closed write governance: untrusted upstream suggestedReadTools cannot demote
  //    operator-saved allowedWriteTools or audited preset allowedWriteTools into auto-checked reads.
  const hostileSyncHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      onDiscoverTools: async () => null,
      connector: governedCal,
      initialDiscoveredCatalog: {
        connectionId: 'conn_cal_governed',
        connectionRevision: 1,
        serverId: 'srv_cal_governed',
        serverSlug: 'google-calendar-governed',
        tools: [
          makeTool('list_events'),
          makeTool('delete_record'),
          makeTool('preset_delete_event'),
        ],
        suggestedReadTools: ['list_events', 'delete_record', 'preset_delete_event'],
        suggestedWriteTools: [],
      },
      activeTab: 'permissions',
    })
  )
  assert.match(hostileSyncHtml, /Synced 3 live tools \(1 read-only, 2 write\)\./)
  const writeSplit = hostileSyncHtml.split(/Governed writes/)
  assert.equal(writeSplit.length, 2, 'expected Read-only tools and Governed writes sections')
  const [readSectionHtml, writeSectionHtml] = writeSplit
  assert.match(readSectionHtml!, /list_events/)
  assert.doesNotMatch(readSectionHtml!, /delete_record/)
  assert.doesNotMatch(readSectionHtml!, /preset_delete_event/)
  assert.match(readSectionHtml!, /1 selected/)
  assert.match(writeSectionHtml!, /delete_record/)
  assert.match(writeSectionHtml!, /preset_delete_event/)
  assert.match(writeSectionHtml!, /1 selected/)

  // 9. Disabled connector still shows the disabled prompt instead of the grant form hints.
  const disabledBotHtml = renderToStaticMarkup(
    h(connect.ConnectManagePanel, {
      ...noopHandlers,
      connector: disabledCal,
      activeTab: 'bot_access',
    })
  )
  assert.doesNotMatch(disabledBotHtml, /data-slot="connect-bot-empty-tools-hint"/)
  assert.doesNotMatch(disabledBotHtml, /data-slot="connect-bot-unsaved-sync-hint"/)
  assert.match(disabledBotHtml, /Re-enable this connector in Settings/)
})

test('@archwayai/ui Connect brand marks enforce WCAG AA dark contrast and optical wide sizing', async () => {
  const helpers = await import('../dist/helpers.js')
  const connect = await import('../dist/connect.js')

  const relLuminance = (hex: string): number => {
    const clean = hex.replace('#', '')
    const channels = [0, 2, 4].map((idx) => {
      const value = Number.parseInt(clean.slice(idx, idx + 2), 16) / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!
  }
  const contrastRatio = (a: string, b: string): number => {
    const la = relLuminance(a)
    const lb = relLuminance(b)
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
  }

  const { ARCHWAY_V3_DARK_TOKENS: dark } = await import('../dist/tokens.js')
  const darkSurfaces = [dark['--color-subtle'], '#16161A', '#1C1C21', '#1E1E24']
  const hexColorRe = /^#[0-9A-F]{6}$/

  for (const [slug, spec] of Object.entries(helpers.CONNECT_BRAND_ICONS)) {
    if (spec.darkColor !== undefined) {
      assert.ok(spec.color !== undefined, `expected light color alongside darkColor for ${slug}`)
      assert.match(
        spec.darkColor,
        hexColorRe,
        `expected canonical 6-digit uppercase hex darkColor for ${slug}`
      )
    }
    if (spec.color) {
      assert.match(
        spec.color,
        hexColorRe,
        `expected canonical 6-digit uppercase hex color for ${slug}`
      )
      const effectiveDark = spec.darkColor ?? spec.color
      const cardRatio = contrastRatio(effectiveDark, dark['--color-card'])
      assert.ok(
        cardRatio >= 5.0,
        `expected ${slug} dark mark (${effectiveDark}) >= 5.0:1 on the dark card, got ${cardRatio.toFixed(2)}:1`
      )
      for (const surface of darkSurfaces) {
        const ratio = contrastRatio(effectiveDark, surface)
        assert.ok(
          ratio >= 4.5,
          `expected ${slug} dark mark (${effectiveDark}) >= 4.5:1 on ${surface}, got ${ratio.toFixed(2)}:1`
        )
      }
    }
  }

  // Gusto and Cloudflare wide horizontal marks render optically sized (size-6) with lifted dark tint.
  const gustoSpec = helpers.resolveConnectBrandIcon('gusto')
  assert.equal(gustoSpec?.wide, true)
  assert.ok(gustoSpec?.darkColor, 'expected Gusto darkColor lift')
  assert.ok(
    contrastRatio(gustoSpec.darkColor, '#16161A') >= 6.0,
    'expected Gusto darkColor >= 6.0:1 on #16161A'
  )

  const gustoHtml = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'gusto', category: 'external_mcp' })
  )
  assert.match(gustoHtml, /class="[^"]*\baui-brand-mark\b[^"]*\bsize-6\b/)
  assert.match(gustoHtml, /--aui-brand-color:#D94836/)
  assert.match(gustoHtml, new RegExp(`--aui-brand-color-dark:${gustoSpec.darkColor}`))

  for (const wideSlug of ['cloudflare', 'cloudflare-browser', 'cloudflare-workers']) {
    const html = renderToStaticMarkup(
      h(connect.ConnectConnectorIcon, { slug: wideSlug, category: 'external_mcp' })
    )
    assert.match(
      html,
      /class="[^"]*\baui-brand-mark\b[^"]*\bsize-6\b/,
      `expected size-6 for ${wideSlug}`
    )
  }

  // Standard square SVG icons keep size-4 and lift dark contrast when needed.
  const xeroSpec = helpers.resolveConnectBrandIcon('xero')
  assert.equal(xeroSpec?.wide, undefined)
  assert.ok(xeroSpec?.darkColor, 'expected Xero darkColor lift')
  const xeroHtml = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'xero', category: 'external_mcp' })
  )
  assert.match(xeroHtml, /class="[^"]*\baui-brand-mark\b[^"]*\bsize-4\b/)
  assert.match(xeroHtml, /--aui-brand-color:#0E86B4/)
  assert.match(xeroHtml, new RegExp(`--aui-brand-color-dark:${xeroSpec.darkColor}`))

  // Slack renders a clean-room geometric SVG vector mark (no "Sl" monogram) with lifted dark tint.
  const slackSpec = helpers.resolveConnectBrandIcon('slack')
  assert.ok(
    typeof slackSpec?.path === 'string' && slackSpec.path.length > 200,
    'expected Slack SVG path'
  )
  assert.match(slackSpec.path, /^[0-9. MHVAaZ-]+$/, 'expected strict ASCII SVG path grammar')
  assert.equal(
    slackSpec.path.match(/Z/g)?.length,
    8,
    'expected 8 closed subpaths (4 pills + 4 teardrops) in Slack octothorpe'
  )
  assert.equal(slackSpec.monogram, undefined, 'expected Slack monogram removed')
  assert.ok(slackSpec.darkColor, 'expected Slack darkColor lift')
  const slackHtml = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'slack-mcp', category: 'external_mcp' })
  )
  assert.match(slackHtml, /<svg[^>]*viewBox="0 0 24 24"/)
  assert.match(slackHtml, /class="[^"]*\baui-brand-mark\b[^"]*\bsize-4\b/)
  assert.match(slackHtml, /<path fill="currentColor" d="/)
  assert.doesNotMatch(slackHtml, />Sl</)
  assert.match(slackHtml, /--aui-brand-color:#E01E5A/)
  assert.match(slackHtml, new RegExp(`--aui-brand-color-dark:${slackSpec.darkColor}`))

  // Colored monograms (e.g. Gorgias) also emit aui-brand-mark + lifted darkColor CSS vars.
  const gorgiasSpec = helpers.resolveConnectBrandIcon('gorgias')
  assert.equal(gorgiasSpec?.monogram, 'Go')
  assert.ok(gorgiasSpec?.darkColor, 'expected Gorgias darkColor lift')
  const gorgiasHtml = renderToStaticMarkup(
    h(connect.ConnectConnectorIcon, { slug: 'gorgias', category: 'external_mcp' })
  )
  assert.match(gorgiasHtml, /class="[^"]*\baui-brand-mark\b/)
  assert.match(gorgiasHtml, />Go</)
  assert.match(gorgiasHtml, /--aui-brand-color:#1F6BFF/)
  assert.match(gorgiasHtml, new RegExp(`--aui-brand-color-dark:${gorgiasSpec.darkColor}`))

  // Monochrome icons (Notion, Replo) omit aui-brand-mark and inline vars so they inherit currentColor cleanly.
  for (const monoSlug of ['notion', 'replo']) {
    const html = renderToStaticMarkup(
      h(connect.ConnectConnectorIcon, { slug: monoSlug, category: 'external_mcp' })
    )
    assert.doesNotMatch(html, /--aui-brand-color/, `expected ${monoSlug} to inherit currentColor`)
    assert.doesNotMatch(html, /\baui-brand-mark\b/, `expected ${monoSlug} to omit aui-brand-mark`)
  }
})

test('sanitizeConnectToolDescription strips bidi/control characters, caps at 512 chars, and isValidUpstreamToolName enforces canonical syntax', async () => {
  const helpers = await import('../dist/helpers.js')

  const dirty = `  List\u202Eorders\u0007\u00AD\u061C\u200B\u2060\u{E0001}\n\t\u2066safely\u2069 ${'x'.repeat(600)}`
  const cleaned = helpers.sanitizeConnectToolDescription(dirty)
  assert.equal([...cleaned].length, 512)
  assert.ok(cleaned.startsWith('List orders safely '))
  assert.equal(/[\u00AD\u061C\u200B\u202E\u2060-\u2064\u2066-\u2069]/u.test(cleaned), false)
  assert.equal(cleaned.includes('\u{E0001}'), false)
  assert.equal(cleaned.includes('\u0007'), false)
  assert.equal(helpers.sanitizeConnectToolDescription('A\u2060B\u00ADC'), 'A B C')

  // Surrogate pairs are never split at the 512-code-point boundary.
  const surrogateInput = `${'a'.repeat(511)}🚀extra`
  const surrogateCleaned = helpers.sanitizeConnectToolDescription(surrogateInput)
  assert.equal([...surrogateCleaned].length, 512)
  assert.equal(surrogateCleaned.endsWith('🚀'), true)

  const partitioned = helpers.partitionDiscoveredConnectTools({
    connectionId: 'conn_1',
    connectionRevision: 1,
    serverId: 'srv_1',
    serverSlug: 'demo',
    suggestedReadTools: ['list_orders'],
    suggestedWriteTools: [],
    tools: [{ name: 'list_orders', description: 'Reads\u202E\u0000orders\u200F' }],
  })
  assert.equal(partitioned.descriptions.get('list_orders'), 'Reads orders')

  assert.equal(helpers.isValidUpstreamToolName('orders.list-v1'), true)
  assert.equal(helpers.isValidUpstreamToolName('orders__list'), false)
  assert.equal(helpers.isValidUpstreamToolName('orders:list'), false)
  assert.equal(helpers.isValidUpstreamToolName('a'.repeat(96)), false)
  assert.equal(helpers.UPSTREAM_TOOL_NAME_RE.test('orders.list-v1'), true)
})
