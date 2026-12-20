import { performance } from 'node:perf_hooks'
import { buildConnectCatalog } from '../dist/helpers.js'

const REFERENCE_NOW = '2026-12-20T00:00:00.000Z'
const FUTURE_EXPIRY = '2027-06-01T00:00:00.000Z'
const PAST_EXPIRY = '2026-12-01T00:00:00.000Z'

function makeFixture(itemCount, grantCount) {
  const presets = []
  const servers = []
  const connections = []
  for (let i = 0; i < itemCount; i += 1) {
    const slug = `bench-connector-${String(i).padStart(4, '0')}`
    const serverId = `srv_${String(i).padStart(4, '0')}`
    presets.push({
      id: `preset_${slug}`,
      slug,
      displayName: `Bench Connector ${i}`,
      description: `Synthetic benchmark preset ${i}.`,
      endpointUrl: `https://mcp-${i}.example.test/mcp`,
      trustClass: 'external_oauth',
      authMode: 'oauth21_cimd',
      allowedReadTools: [`read_${i}`],
      allowedWriteTools: [],
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    })
    servers.push({
      serverId,
      slug,
      displayName: `Bench Connector ${i}`,
      endpointUrl: `https://mcp-${i}.example.test/mcp`,
      trustClass: 'external_oauth',
      authMode: 'oauth21_cimd',
      status: 'active',
      allowedReadTools: [`read_${i}`],
      allowedWriteTools: [],
      revision: 1,
      timeoutMs: 15_000,
      maxResponseBytes: 262_144,
    })
    connections.push({
      connectionId: `conn_${String(i).padStart(4, '0')}`,
      serverId,
      subject: `acct-${i}@example.test`,
      accountLabel: `Account ${i}`,
      accountSlug: `acct-${i}`,
      revision: 2,
      status: 'verified',
    })
  }
  const grants = []
  for (let g = 0; g < grantCount; g += 1) {
    const conn = connections[g % Math.max(1, connections.length)]
    grants.push({
      grantId: `grant_${String(g).padStart(5, '0')}`,
      botInstanceId: `bot_${String(g).padStart(5, '0')}`,
      connectionId: conn.connectionId,
      connectionRevision: g % 20 === 0 ? 1 : 2,
      allowedTools: [`read_${g % Math.max(1, itemCount)}`],
      revision: 1,
      revoked: g % 25 === 0,
      expiresAt: g % 19 === 0 ? PAST_EXPIRY : FUTURE_EXPIRY,
    })
  }
  return { presets, servers, connections, grants }
}

const scenarios = [
  { label: 'control (100 items / 0 grants)', items: 100, grants: 0 },
  { label: 'small (10 items / 100 grants)', items: 10, grants: 100 },
  { label: 'typical (100 items / 500 grants)', items: 100, grants: 500 },
  { label: 'stress (500 items / 5,000 grants)', items: 500, grants: 5_000 },
]

const trials = 7
const results = []

for (const scenario of scenarios) {
  const fixture = makeFixture(scenario.items, scenario.grants)
  const coldStart = performance.now()
  const coldCatalog = buildConnectCatalog(fixture, { now: REFERENCE_NOW })
  const coldMs = performance.now() - coldStart
  let coldGrants = 0
  for (const item of coldCatalog) coldGrants += item.grants.length

  const warmSamples = []
  for (let t = 0; t < trials; t += 1) {
    const start = performance.now()
    const catalog = buildConnectCatalog(fixture, { now: REFERENCE_NOW })
    const elapsedMs = performance.now() - start
    let totalGrants = 0
    for (const item of catalog) totalGrants += item.grants.length
    if (catalog.length !== scenario.items || totalGrants !== coldGrants) {
      throw new Error(`Parity mismatch on ${scenario.label}`)
    }
    warmSamples.push(Number(elapsedMs.toFixed(3)))
  }
  const sorted = [...warmSamples].sort((a, b) => a - b)
  results.push({
    scenario: scenario.label,
    items: scenario.items,
    grants: scenario.grants,
    matchedNonRevokedGrants: coldGrants,
    coldMs: Number(coldMs.toFixed(3)),
    warmMedianMs: sorted[Math.floor(sorted.length / 2)],
    warmMinMs: sorted[0],
    warmMaxMs: sorted[sorted.length - 1],
    warmSamplesMs: warmSamples,
  })
}

console.log(JSON.stringify({ runtime: `node ${process.version}`, trials, results }, null, 2))
