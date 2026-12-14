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
