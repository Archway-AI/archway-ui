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
  assert.match(listHtml, /2 read tools · 1 governed write/)
  assert.match(listHtml, /2 active bot grants/)
  assert.match(listHtml, /Account: ops@archwayai\.com/)
  assert.match(listHtml, /Internal Rust rmcp/)
  assert.match(listHtml, /aria-label="Connect Commerce Replay Service"/)
  assert.match(listHtml, /1 read tool · Read-only/)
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
  assert.match(pickerHtml, /20s timeout · 512 KiB cap/)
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
  assert.match(connectedHtml, /Connected/)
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
  assert.match(reauthHtml, /Reconnect needed/)
  assert.match(reauthHtml, /aria-label="Reconnect Sentry MCP"/)
  assert.match(reauthHtml, />Reconnect</)

  const needsAuthHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: bySlug.get('figma')!,
      onConnect: () => {},
      onOpenDrawer: () => {},
    })
  )
  assert.match(needsAuthHtml, /Not connected/)
  assert.doesNotMatch(needsAuthHtml, /Registered/)
  assert.match(needsAuthHtml, /aria-label="Connect Figma MCP"/)

  const disabledHtml = renderToStaticMarkup(
    h(connect.ConnectCatalogCard, {
      item: bySlug.get('stripe')!,
      onOpenDrawer: () => {},
    })
  )
  assert.match(disabledHtml, /Disabled/)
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
  assert.match(groupedGridHtml, /External MCP/)
  assert.match(groupedGridHtml, /Internal services/)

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
  assert.match(permissionsHtml, /OAuth 2\.1 · CIMD/)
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
  assert.match(botAccessHtml, /Expired Jan 1, 2026/)
  assert.match(botAccessHtml, /aria-label="Revoke grant for ops-bot"/)
  assert.match(botAccessHtml, /aria-label="Revoke grant for stale-bot"/)
  assert.match(botAccessHtml, /aria-label="Revoke grant for expired-bot"/)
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
  assert.match(disabledSettingsHtml, /Re-enable this connector below to manage its connection\./)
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

  // Registry is frozen and every colored icon meets >= 3.0:1 graphical contrast on light (#FFFFFF) and dark (#1C1917).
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
        contrastRatio(spec.color, '#1C1917') >= 3.0,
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
