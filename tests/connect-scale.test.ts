import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type {
  ConnectCanaryPreset,
  ConnectCatalogInput,
  ConnectConnectionRecord,
  ConnectGrantRecord,
  ConnectProfileRecord,
  ConnectServerRecord,
} from '../dist/helpers.js'

const REFERENCE_NOW = '2026-12-20T00:00:00.000Z'
const FUTURE_EXPIRY = '2027-06-01T00:00:00.000Z'
const PAST_EXPIRY = '2026-12-01T00:00:00.000Z'

interface SyntheticCatalogFixture {
  readonly input: ConnectCatalogInput
  readonly expectedGrantIdsBySlug: ReadonlyMap<string, readonly string[]>
  readonly expectedActiveCountBySlug: ReadonlyMap<string, number>
  readonly getConnectionIdReads: () => number
}

function buildSyntheticCatalogFixture(
  itemCount: number,
  grantCount: number
): SyntheticCatalogFixture {
  const presets: ConnectCanaryPreset[] = []
  const servers: ConnectServerRecord[] = []
  const connections: ConnectConnectionRecord[] = []
  const activeConnections: Array<{
    readonly slug: string
    readonly conn: ConnectConnectionRecord
  }> = []
  const expectedGrantIdsBySlug = new Map<string, string[]>()
  const expectedActiveCountBySlug = new Map<string, number>()

  for (let i = 0; i < itemCount; i += 1) {
    const slug = `synthetic-connector-${String(i).padStart(4, '0')}`
    const serverId = `srv_${String(i).padStart(4, '0')}`
    presets.push({
      id: `preset_${slug}`,
      slug,
      displayName: `Synthetic Connector ${i}`,
      description: `Synthetic benchmark preset ${i}.`,
      endpointUrl: `https://mcp-${i}.example.test/mcp`,
      trustClass: 'external_oauth',
      authMode: 'oauth21_cimd',
      allowedReadTools: [`tool_read_${i}`],
      allowedWriteTools: [`tool_write_${i}`],
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    })
    servers.push({
      serverId,
      slug,
      displayName: `Synthetic Connector ${i}`,
      endpointUrl: `https://mcp-${i}.example.test/mcp`,
      trustClass: 'external_oauth',
      authMode: 'oauth21_cimd',
      status: 'active',
      allowedReadTools: [`tool_read_${i}`],
      allowedWriteTools: [`tool_write_${i}`],
      revision: 1,
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    })
    const primaryConn: ConnectConnectionRecord = {
      connectionId: `conn_${String(i).padStart(4, '0')}_a`,
      serverId,
      subject: `acct-${i}-a@example.test`,
      accountLabel: `Account ${i} A`,
      accountSlug: `acct-${i}-a`,
      revision: 2,
      status: 'verified',
    }
    connections.push(primaryConn)
    activeConnections.push({ slug, conn: primaryConn })
    expectedGrantIdsBySlug.set(slug, [])
    expectedActiveCountBySlug.set(slug, 0)

    if (i === 0) {
      const secondaryConn: ConnectConnectionRecord = {
        connectionId: `conn_${String(i).padStart(4, '0')}_b`,
        serverId,
        subject: `acct-${i}-b@example.test`,
        accountLabel: `Account ${i} B`,
        accountSlug: `acct-${i}-b`,
        revision: 3,
        status: 'verified',
      }
      const revokedConn: ConnectConnectionRecord = {
        connectionId: `conn_${String(i).padStart(4, '0')}_revoked`,
        serverId,
        subject: `acct-${i}-revoked@example.test`,
        accountLabel: `Account ${i} Revoked`,
        accountSlug: `acct-${i}-revoked`,
        revision: 1,
        status: 'revoked',
      }
      connections.push(secondaryConn, revokedConn)
      activeConnections.push({ slug, conn: secondaryConn })
    }
  }

  let connectionIdReads = 0
  const grants: ConnectGrantRecord[] = []

  for (let g = 0; g < grantCount; g += 1) {
    const grantId = `grant_${String(g).padStart(5, '0')}`
    const botInstanceId = `bot_${String(g).padStart(5, '0')}`
    const bucket = g % 25
    const revoked = bucket === 24
    const targetsRevokedConn = !revoked && bucket === 23 && itemCount > 0
    const target = activeConnections[g % activeConnections.length]!
    const rawConnectionId = targetsRevokedConn ? 'conn_0000_revoked' : target.conn.connectionId
    const isExpired = !revoked && !targetsRevokedConn && bucket === 22
    const isStale = !revoked && !targetsRevokedConn && bucket === 21
    const connectionRevision = targetsRevokedConn
      ? 1
      : isStale
        ? target.conn.revision - 1
        : target.conn.revision
    const expiresAt = isExpired ? PAST_EXPIRY : FUTURE_EXPIRY

    if (!revoked && !targetsRevokedConn) {
      expectedGrantIdsBySlug.get(target.slug)!.push(grantId)
      if (!isExpired && !isStale) {
        expectedActiveCountBySlug.set(
          target.slug,
          (expectedActiveCountBySlug.get(target.slug) ?? 0) + 1
        )
      }
    }

    const grant = {
      grantId,
      botInstanceId,
      connectionRevision,
      allowedTools: [`tool_read_${g % Math.max(1, itemCount)}`],
      revision: 1,
      revoked,
      expiresAt,
    } as { -readonly [K in keyof ConnectGrantRecord]: ConnectGrantRecord[K] }

    Object.defineProperty(grant, 'connectionId', {
      enumerable: true,
      get() {
        connectionIdReads += 1
        return rawConnectionId
      },
    })

    grants.push(grant)
  }

  return {
    input: { presets, servers, connections, grants },
    expectedGrantIdsBySlug,
    expectedActiveCountBySlug,
    getConnectionIdReads: () => connectionIdReads,
  }
}

test('Estate scaling benchmark B1: buildConnectCatalog scales linearly with grant count across synthetic sizes and zero-grant control', async () => {
  const { buildConnectCatalog } = await import('../dist/helpers.js')

  const cases: ReadonlyArray<{
    readonly label: string
    readonly itemCount: number
    readonly grantCount: number
  }> = [
    { label: 'zero-grant control (100 items / 0 grants)', itemCount: 100, grantCount: 0 },
    { label: 'small synthetic (10 items / 100 grants)', itemCount: 10, grantCount: 100 },
    { label: 'typical synthetic (100 items / 500 grants)', itemCount: 100, grantCount: 500 },
    { label: 'stress synthetic (500 items / 5,000 grants)', itemCount: 500, grantCount: 5_000 },
  ]

  for (const scenario of cases) {
    const fixture = buildSyntheticCatalogFixture(scenario.itemCount, scenario.grantCount)
    const catalog = buildConnectCatalog(fixture.input, { now: REFERENCE_NOW })
    const readsDuringBuild = fixture.getConnectionIdReads()
    const ceiling = 8 * scenario.grantCount + 4 * scenario.itemCount + 32

    assert.equal(
      catalog.length,
      scenario.itemCount,
      `${scenario.label}: expected ${scenario.itemCount} catalog items`
    )

    let totalObservedGrants = 0
    let totalExpectedGrants = 0
    for (const item of catalog) {
      const expectedIds = fixture.expectedGrantIdsBySlug.get(item.slug)
      assert.ok(expectedIds, `${scenario.label}: unexpected slug ${item.slug}`)
      assert.deepEqual(
        item.grants.map((g) => g.grantId),
        expectedIds,
        `${scenario.label}: grant order/membership mismatch for ${item.slug}`
      )
      assert.equal(
        item.activeGrantCount,
        fixture.expectedActiveCountBySlug.get(item.slug),
        `${scenario.label}: activeGrantCount mismatch for ${item.slug}`
      )
      assert.equal(
        item.grants.some((g) => g.revoked),
        false,
        `${scenario.label}: revoked grant leaked into ${item.slug}`
      )
      totalObservedGrants += item.grants.length
      totalExpectedGrants += expectedIds.length
    }
    assert.equal(totalObservedGrants, totalExpectedGrants)

    if (scenario.grantCount === 0) {
      assert.equal(
        readsDuringBuild,
        0,
        `${scenario.label}: zero-grant control must perform 0 reads`
      )
    }

    assert.ok(
      readsDuringBuild <= ceiling,
      `${scenario.label}: connectionId reads ${readsDuringBuild} exceeded linear ceiling ${ceiling} (8*G + 4*C + 32)`
    )
  }
})

test('ConnectManagePanel and ConnectProfilePanel window lists above 200 items while leaving small lists unchanged', async () => {
  const { buildConnectCatalog } = await import('../dist/helpers.js')
  const { ConnectManagePanel, ConnectProfilePanel } = await import('../dist/connect.js')

  const makeCatalogItemWithGrants = (count: number) => {
    const grants: ConnectGrantRecord[] = Array.from({ length: count }, (_, idx) => ({
      grantId: `grant_${idx}`,
      botInstanceId: `bot_instance_${idx}`,
      connectionId: 'conn_scale_1',
      connectionRevision: 1,
      allowedTools: ['read_orders'],
      revision: 1,
      revoked: false,
      expiresAt: FUTURE_EXPIRY,
    }))
    const [item] = buildConnectCatalog(
      {
        presets: [],
        servers: [
          {
            serverId: 'srv_scale',
            slug: 'scale-mcp',
            displayName: 'Scale MCP',
            endpointUrl: 'https://mcp.scale.example/mcp',
            trustClass: 'external_oauth',
            authMode: 'oauth21_cimd',
            status: 'active',
            allowedReadTools: ['read_orders'],
            allowedWriteTools: [],
            revision: 1,
          },
        ],
        connections: [
          {
            connectionId: 'conn_scale_1',
            serverId: 'srv_scale',
            subject: 'ops@scale.example',
            accountLabel: 'Primary',
            accountSlug: 'primary',
            revision: 1,
            status: 'verified',
          },
        ],
        grants,
      },
      { now: REFERENCE_NOW }
    )
    return item!
  }

  const smallHtml = renderToStaticMarkup(
    h(ConnectManagePanel, {
      profileId: 'prof_1',
      connector: makeCatalogItemWithGrants(200),
      activeTab: 'bot_access',
      onTabChange: () => {},
      botInstances: ['bot_instance_0'],
      busy: false,
      granting: false,
      now: REFERENCE_NOW,
      onConnect: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
    })
  )
  assert.match(smallHtml, /bot_instance_0/)
  assert.match(smallHtml, /bot_instance_199/)
  assert.doesNotMatch(smallHtml, /data-slot="connect-grants-pagination"/)
  assert.doesNotMatch(smallHtml, /Show \d+ more/)

  const largeHtml = renderToStaticMarkup(
    h(ConnectManagePanel, {
      profileId: 'prof_1',
      connector: makeCatalogItemWithGrants(5_000),
      activeTab: 'bot_access',
      onTabChange: () => {},
      botInstances: ['bot_instance_0'],
      busy: false,
      granting: false,
      now: REFERENCE_NOW,
      onConnect: () => {},
      onDisconnect: () => {},
      onSavePolicy: () => true,
      onRemoveServer: () => true,
      onGrantBot: () => true,
      onRevokeGrant: () => {},
    })
  )
  assert.match(largeHtml, /bot_instance_0/)
  assert.match(largeHtml, /bot_instance_199/)
  assert.doesNotMatch(largeHtml, /bot_instance_200/)
  assert.doesNotMatch(largeHtml, /bot_instance_4999/)
  assert.match(largeHtml, /data-slot="connect-grants-pagination"/)
  assert.match(largeHtml, /Showing 200 of 5000 grants/)
  assert.match(largeHtml, /Show 200 more/)

  const makeProfileWithAssignments = (count: number): ConnectProfileRecord => ({
    connectorProfileId: 'cprof_scale',
    slug: 'scale-profile',
    displayName: 'Scale Profile',
    description: 'Large assignment list test',
    revision: 1,
    status: 'active',
    bindings: [],
    assignments: Array.from({ length: count }, (_, idx) => ({
      assignmentId: `assign_${idx}`,
      connectorProfileId: 'cprof_scale',
      principalType: 'bot_instance',
      principalId: `principal_${idx}`,
      revision: 1,
      revoked: false,
      expiresAt: null,
    })),
  })

  const smallProfileHtml = renderToStaticMarkup(
    h(ConnectProfilePanel, {
      profile: makeProfileWithAssignments(5),
      activeTab: 'assignments',
      onTabChange: () => {},
      availableConnections: [],
      botInstances: [],
      busy: false,
      now: REFERENCE_NOW,
      onSaveProfile: () => true,
    })
  )
  assert.match(smallProfileHtml, /principal_4/)
  assert.doesNotMatch(smallProfileHtml, /data-slot="connect-assignments-pagination"/)

  const largeProfileHtml = renderToStaticMarkup(
    h(ConnectProfilePanel, {
      profile: makeProfileWithAssignments(350),
      activeTab: 'assignments',
      onTabChange: () => {},
      availableConnections: [],
      botInstances: [],
      busy: false,
      now: REFERENCE_NOW,
      onSaveProfile: () => true,
    })
  )
  assert.match(largeProfileHtml, /principal_0/)
  assert.match(largeProfileHtml, /principal_199/)
  assert.doesNotMatch(largeProfileHtml, /principal_200/)
  assert.doesNotMatch(largeProfileHtml, /principal_349/)
  assert.match(largeProfileHtml, /data-slot="connect-assignments-pagination"/)
  assert.match(largeProfileHtml, /Showing 200 of 350 assignments/)
  assert.match(largeProfileHtml, /Show 150 more/)
})
