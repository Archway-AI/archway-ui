import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const ROOT = join(import.meta.dirname, '..')

test('@archwayai/ui builds cleanly with Apache-2.0 metadata, export integrity, and token JSON exports', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  assert.equal(pkg.name, '@archwayai/ui')
  assert.equal(pkg.version, '0.14.0')
  assert.equal(pkg.license, 'Apache-2.0')
  assert.equal(pkg.publishConfig?.access, 'public')

  const apacheCompatibleLicenses = new Set([
    'Apache-2.0',
    'MIT',
    'ISC',
    'BSD-2-Clause',
    'BSD-3-Clause',
  ])
  for (const depName of Object.keys((pkg.dependencies ?? {}) as Record<string, string>)) {
    const depPkgPath = join(ROOT, 'node_modules', ...depName.split('/'), 'package.json')
    assert.ok(existsSync(depPkgPath), `missing installed dependency package.json for ${depName}`)
    const depPkg = JSON.parse(readFileSync(depPkgPath, 'utf8')) as { license?: unknown }
    assert.ok(
      typeof depPkg.license === 'string' && apacheCompatibleLicenses.has(depPkg.license),
      `runtime dependency ${depName} license "${String(depPkg.license)}" must be Apache-2.0 compatible`
    )
  }

  const releaseWorkflow = readFileSync(join(ROOT, '.github/workflows/release.yml'), 'utf8')
  assert.match(releaseWorkflow, /id-token:\s*write/)
  assert.doesNotMatch(releaseWorkflow, /\bregistry-url\s*:/)

  for (const requiredFile of ['LICENSE', 'NOTICE', 'README.md', 'CHANGELOG.md']) {
    assert.ok(existsSync(join(ROOT, requiredFile)), `missing ${requiredFile}`)
    assert.ok(pkg.files.includes(requiredFile), `${requiredFile} missing from package.json files`)
  }
  const notice = readFileSync(join(ROOT, 'NOTICE'), 'utf8')
  assert.match(notice, /https:\/\/archwayai\.com/)

  // Verify every declared package.json export resolves to a real built file.
  const collectTargets = (val: unknown): string[] => {
    if (typeof val === 'string') return [val]
    if (val && typeof val === 'object') {
      return Object.values(val as Record<string, unknown>).flatMap(collectTargets)
    }
    return []
  }
  for (const [subpath, target] of Object.entries(pkg.exports as Record<string, unknown>)) {
    for (const rel of collectTargets(target)) {
      const resolvedPaths = rel.includes('*')
        ? [rel.replace('*', 'archway.light'), rel.replace('*', 'archway.dark')]
        : [rel]
      for (const resolved of resolvedPaths) {
        assert.ok(
          existsSync(join(ROOT, resolved)),
          `export "${subpath}" points to missing file "${resolved}"`
        )
      }
    }
  }

  // Verify RSC client/server boundaries on built ESM outputs.
  for (const clientModule of [
    'dist/ui.js',
    'dist/shell.js',
    'dist/decision.js',
    'dist/connect.js',
    'dist/connect-drawer.js',
    'dist/connect-profiles.js',
    'dist/commerce.js',
    'dist/frame.js',
  ]) {
    const firstLine = readFileSync(join(ROOT, clientModule), 'utf8').split('\n')[0]
    assert.match(
      firstLine,
      /^['"]use client['"];?$/,
      `${clientModule} must start with 'use client'`
    )
  }
  for (const serverSafeModule of [
    'dist/tokens.js',
    'dist/helpers.js',
    'dist/brand.js',
    'dist/persistence.js',
    'dist/connect-catalog.js',
    'dist/connect-icons.js',
  ]) {
    const content = readFileSync(join(ROOT, serverSafeModule), 'utf8')
    assert.doesNotMatch(
      content,
      /['"]use client['"]/,
      `${serverSafeModule} must remain Server-Component-safe`
    )
  }

  for (const pureModule of [
    'dist/helpers.js',
    'dist/connect-catalog.js',
    'dist/connect-icons.js',
  ]) {
    const content = readFileSync(join(ROOT, pureModule), 'utf8')
    assert.doesNotMatch(
      content,
      /from\s+['"](?:react(?:\/[^'"]*)?|lucide-react|radix-ui)['"]/,
      `${pureModule} must not import React, lucide-react, or radix-ui`
    )
  }

  // Enforce 200% browser zoom compliance: zero px font sizes anywhere in src/ or styles/.
  const pxTypeRe =
    /\btext-\[\d+(?:\.\d+)?px\]|font-size:\s*\d+(?:\.\d+)?px|\bfont:\s*\d+(?:\.\d+)?px/
  for (const dir of ['src', 'styles']) {
    for (const file of readdirSync(join(ROOT, dir))) {
      const text = readFileSync(join(ROOT, dir, file), 'utf8')
      assert.doesNotMatch(text, pxTypeRe, `${dir}/${file} must use rem font sizes (no px)`)
    }
  }

  const stylesCss = readFileSync(join(ROOT, 'dist/styles.css'), 'utf8')
  assert.match(stylesCss, /\[data-ds-preset='ink'\][\s\S]*--ds-accent-soft:\s*#f5f5f4/)
  assert.match(
    stylesCss,
    /\[data-ds-mode='dark'\]\[data-ds-preset='ink'\][\s\S]*--ds-brand:\s*#fafaf9/
  )
  assert.match(stylesCss, /\.aui-drawer-sheet\s*\{/)
  assert.match(stylesCss, /@keyframes\s+aui-sheet-in\s*\{/)
  assert.match(stylesCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  assert.match(
    stylesCss,
    /\.aui-brand-mark\s*\{\s*color:\s*var\(--aui-brand-color,\s*currentColor\);/
  )
  assert.match(
    stylesCss,
    /\[data-ds-mode='dark'\]\s+\.aui-brand-mark\s*\{\s*color:\s*var\(--aui-brand-color-dark,\s*var\(--aui-brand-color,\s*currentColor\)\);/
  )
  assert.match(
    stylesCss,
    /\[data-ds-mode='dark'\]\s+\[data-ds-mode='light'\]\s+\.aui-brand-mark\s*\{\s*color:\s*var\(--aui-brand-color,\s*currentColor\);/
  )
  assert.doesNotMatch(
    stylesCss,
    /@media\s*\(prefers-color-scheme:\s*dark\)/,
    'styles.css must align dark brand marks strictly with [data-ds-mode=dark] surfaces'
  )

  const darkBlockMatch = stylesCss.match(/\[data-ds-mode='dark'\]\s*\{([^}]*)\}/)
  assert.ok(darkBlockMatch, "missing [data-ds-mode='dark'] block in dist/styles.css")
  const darkBlock = darkBlockMatch[1]!
  assert.match(darkBlock, /--ds-ground:\s*#09090b/)
  assert.match(darkBlock, /--ds-rail:\s*#111114/)
  assert.match(darkBlock, /--ds-card:\s*#16161a/)
  assert.match(darkBlock, /--ds-line:\s*rgb\(250 250 249 \/ 0\.1\)/)
  assert.match(darkBlock, /--ds-line-strong:\s*#70707a/)
  assert.doesNotMatch(
    darkBlock,
    /#(?:0c0a09|141210|1c1917|24211f|292524|3f3f46|857d77)/i,
    'dark mode surfaces must use neutral Obsidian / Carbon tokens (never brownish Stone-900)'
  )

  const light = JSON.parse(readFileSync(join(ROOT, 'dist/tokens/archway.light.json'), 'utf8'))
  const dark = JSON.parse(readFileSync(join(ROOT, 'dist/tokens/archway.dark.json'), 'utf8'))
  assert.equal(light.designSystem, 'archway-new-v3')
  assert.equal(light.tokens['--color-ink'], '#1C1917')
  assert.equal(light.tokens['--color-accent'], '#0F766E')
  assert.equal(dark.tokens['--color-ground'], '#09090B')
  assert.equal(dark.tokens['--color-rail'], '#111114')
  assert.equal(dark.tokens['--color-card'], '#16161A')
  assert.equal(dark.tokens['--color-muted'], '#D4D4D8')
  assert.equal(dark.tokens['--color-dim'], '#A1A1AA')
  assert.equal(dark.tokens['--color-rule'], 'rgb(250 250 249 / 10%)')
  assert.equal(dark.tokens['--color-rule-2'], '#70707A')
  assert.equal(dark.tokens['--color-accent'], '#5EEAD4')
})

test('@archwayai/ui server-safe ./tokens and ./helpers work without React or DOM', async () => {
  const tokens = await import('../dist/tokens.js')
  const helpers = await import('../dist/helpers.js')

  assert.equal(tokens.cn('px-2', 'px-4', undefined, false, null), 'px-4')
  assert.equal(tokens.ARCHWAY_V3_LIGHT_TOKENS['--color-accent'], '#0F766E')
  assert.equal(tokens.ARCHWAY_V3_DARK_TOKENS['--color-accent'], '#5EEAD4')

  assert.equal(helpers.initialsOf('Pilot Org'), 'PO')
  assert.equal(helpers.initialsOf('Archway'), 'AR')
  assert.equal(helpers.initialsOf('   '), '?')
  assert.equal(helpers.initialsOf('Storybook (Shadow)'), 'ST')
  assert.equal(helpers.initialsOf('Storybook Press (Shadow)'), 'SP')
  assert.equal(helpers.initialsOf('(Shadow)'), 'SH')
  assert.equal(helpers.initialsOf('---'), '?')
  assert.equal(helpers.isCurrent('/requests/', '/requests'), true)
  assert.equal(helpers.isWithin('/orders', '/orders/123'), true)
  assert.equal(helpers.isWithin('/', '/orders'), false)

  const brand = await import('../dist/brand.js')
  assert.equal(brand.BRAND_BOX, 32)
  assert.equal(brand.BRAND_VIEW_BOX, '0 0 32 32')
  assert.equal(brand.ARCHWAY_MARK_PATH, 'M13 4h6l9 24h-6L15 10l-3 8-3-7ZM8 13l6 15H8L4 19Z')
  const decorativeSvg = renderToStaticMarkup(h(brand.ArchwayMark, { size: 20 }))
  assert.match(decorativeSvg, /aria-hidden="true"/)
  assert.match(decorativeSvg, /viewBox="0 0 32 32"/)
  assert.match(decorativeSvg, /data-ds-brand-mark="archway"/)

  const titledSvg = renderToStaticMarkup(h(brand.ArchwayMark, { title: 'Archway' }))
  assert.match(titledSvg, /role="img"/)
  assert.match(titledSvg, /aria-label="Archway"/)
  assert.match(titledSvg, /<title>Archway<\/title>/)
})

test('@archwayai/ui DecisionCard, EvidenceThumb disclosure modes, and ExecutiveAwarenessList render cleanly', async () => {
  const decision = await import('../dist/decision.js')
  const shell = await import('../dist/shell.js')

  const cardHtml = renderToStaticMarkup(
    h(decision.DecisionCard, {
      eyebrow: 'Support · Ana Ruiz',
      urgencyLabel: 'Due in 38m',
      headline: 'Refund $24.00 and update address',
      trustLine: 'Sam Kerr approved · Delivered Dec 6',
      primaryLabel: 'Approve & send',
      secondaryLabel: 'Edit',
      declineLabel: 'Decline',
      detailsHref: '/approvals/req_1',
      artifact: h(decision.EvidenceThumb, {
        src: '/assets/cracked-mug.jpg',
        alt: 'Cracked sage mug',
        mode: 'inline',
      }),
    })
  )
  assert.match(cardHtml, /Refund \$24\.00 and update address/)
  assert.match(cardHtml, /View details →/)
  assert.match(cardHtml, /<img[^>]+cracked-mug\.jpg/)

  // The one main button has the app's color, at every risk. The urgency label carries the warning.
  const riskyHtml = renderToStaticMarkup(
    h(decision.DecisionCard, {
      eyebrow: 'Support · Ana Ruiz',
      urgencyLabel: 'High risk',
      highRisk: true,
      headline: 'Refund $2,400.00',
      trustLine: 'Sam Kerr approved',
      primaryLabel: 'Approve & send',
    })
  )
  assert.match(riskyHtml, /data-variant="primary"[^>]*>Approve &amp; send</)
  assert.match(riskyHtml, /text-ds-danger[^>]*>.*High risk/)

  // Fail-closed: omit_link_only must NEVER render an <img> tag.
  const omittedHtml = renderToStaticMarkup(
    h(decision.EvidenceThumb, {
      src: '/assets/customer-id.jpg',
      alt: 'ID document',
      mode: 'omit_link_only',
      detailsHref: '/approvals/req_2',
    })
  )
  assert.doesNotMatch(omittedHtml, /<img\b/)
  assert.match(omittedHtml, /Evidence hidden on this surface/)

  // Auto-blur: blur_with_details_link must add blur class + details overlay.
  const blurredHtml = renderToStaticMarkup(
    h(decision.EvidenceThumb, {
      src: '/assets/shipping-label.jpg',
      alt: 'Shipping label',
      mode: 'blur_with_details_link',
      detailsHref: '/approvals/req_3',
    })
  )
  assert.match(blurredHtml, /aui-evidence-blur/)
  assert.match(blurredHtml, /Sensitive detail blurred/)

  // Pre-approval ImpactPreview slots cleanly into DecisionCard and stays quiet on 0 exceptions.
  const quietImpactHtml = renderToStaticMarkup(
    h(decision.DecisionCard, {
      eyebrow: 'Subscriptions · Pricing Simulation',
      headline: 'Increase Standard Plan from $39 to $42',
      trustLine: 'Deterministic replay verified across active contracts',
      primaryLabel: 'Approve plan update',
      declineLabel: 'Decline',
      detailsHref: '/approvals/req_sub_1',
      artifact: h(decision.ImpactPreview, {
        scopeLabel: '8,412 subscriptions · 421 excluded',
        metrics: [
          { label: 'Current monthly revenue', value: '$324,100' },
          {
            label: 'Projected monthly revenue',
            value: '$356,510',
            delta: '+$32,410',
            tone: 'positive',
          },
        ],
        exceptionsCount: 0,
        notice: 'Customer notification required before next renewal.',
      }),
    })
  )
  assert.match(quietImpactHtml, /data-slot="impact-preview"/)
  assert.match(quietImpactHtml, /8,412 subscriptions · 421 excluded/)
  assert.match(quietImpactHtml, /\$356,510/)
  assert.match(quietImpactHtml, /\+\$32,410/)
  assert.match(quietImpactHtml, /text-ds-success/)
  assert.match(quietImpactHtml, /Customer notification required/)
  assert.doesNotMatch(quietImpactHtml, /data-slot="impact-preview-exceptions"/)

  const flaggedImpactHtml = renderToStaticMarkup(
    h(decision.ImpactPreview, {
      metrics: [{ label: 'Inventory shortfall', value: '14 units', tone: 'danger' }],
      exceptionsCount: 8,
    })
  )
  assert.match(flaggedImpactHtml, /text-ds-danger/)
  assert.match(flaggedImpactHtml, /data-slot="impact-preview-exceptions"/)
  assert.match(flaggedImpactHtml, /8 unresolved exceptions/)

  // ExecutiveAwarenessList is strictly read-only (no approval buttons).
  const briefHtml = renderToStaticMarkup(
    h(decision.ExecutiveAwarenessList, {
      rows: [
        {
          id: 'r1',
          timeLabel: '09:42',
          actorLabel: 'Growth Manager · Marcus Vance',
          summary: 'Approved $400/day Meta -> Google PMax shift.',
          inspectHref: '/receipts/rc_1',
        },
      ],
    })
  )
  assert.match(briefHtml, /data-read-only="true"/)
  assert.doesNotMatch(briefHtml, /<button\b/)
  assert.match(briefHtml, /Inspect →/)

  // Clean-room AppShell renders skip link, nav landmark, and data-ds-surface="app".
  const shellHtml = renderToStaticMarkup(
    h(shell.ArchwayAppShell, {
      productName: 'Archway Test Store',
      activeId: 'needs-you',
      nav: [
        { id: 'needs-you', label: 'Needs you', href: '/needs-you', count: 18 },
        { id: 'brief', label: 'Executive brief', href: '/brief' },
      ],
      children: h('p', null, 'Canvas'),
    })
  )
  assert.match(shellHtml, /data-ds-surface="app"/)
  assert.match(shellHtml, /aria-current="page"/)
  assert.match(shellHtml, /Skip to main content/)

  // DeclineReasonPicker and AutonomyLadderBadge render cleanly for human-to-agent feedback loops.
  const feedbackHtml = renderToStaticMarkup(
    h(decision.DeclineReasonPicker, {
      selected: 'missing_business_rule',
      noteValue: 'Final-sale stoneware receives store credit only.',
    })
  )
  assert.match(feedbackHtml, /Missing business rule/)
  assert.match(feedbackHtml, /Brain drafts a new Knowledge Vault rule/)
  assert.match(feedbackHtml, /Save &amp; teach Brain/)

  const rungHtml = renderToStaticMarkup(
    h(decision.AutonomyLadderBadge, {
      rung: 'policy_autonomous_capped',
      acceptanceRatePct: 96,
    })
  )
  assert.match(rungHtml, /Autonomous \(capped\)/)
  assert.match(rungHtml, /96% clean/)
})

test('@archwayai/ui persistence exports matching SHA-256 hashes and evaluates cleanly in vm', async () => {
  const { createHash } = await import('node:crypto')
  const { runInNewContext } = await import('node:vm')
  const persistence = await import('../dist/persistence.js')

  const sidebarSha = createHash('sha256').update(persistence.sidebarPrePaintScript).digest('base64')
  const themeSha = createHash('sha256').update(persistence.themePrePaintScript).digest('base64')
  assert.equal(persistence.sidebarPrePaintScriptSha256, sidebarSha)
  assert.equal(persistence.themePrePaintScriptSha256, themeSha)

  // Verify host build-time evaluation pattern (strip `export ` and run in empty vm context).
  const raw = readFileSync(join(ROOT, 'dist/persistence.js'), 'utf8')
  const evaluated = runInNewContext(
    `${raw.replace(/^export /gm, '')}\n({ sidebarPrePaintScript, themePrePaintScript });`,
    {}
  ) as { sidebarPrePaintScript: string; themePrePaintScript: string }
  assert.equal(evaluated.sidebarPrePaintScript, persistence.sidebarPrePaintScript)
  assert.equal(evaluated.themePrePaintScript, persistence.themePrePaintScript)
})

test('@archwayai/ui composable AppShell, OrgSwitcher, NavUser, and nav helpers work cleanly', async () => {
  const shell = await import('../dist/shell.js')

  assert.equal(shell.initialsOf('Pilot Org'), 'PO')
  assert.equal(shell.initialsOf('Archway'), 'AR')
  assert.equal(shell.isCurrent('/requests/', '/requests'), true)
  assert.equal(shell.isWithin('/orders', '/orders/123'), true)
  assert.equal(shell.isWithin('/', '/orders'), false)

  const nav = [
    {
      group: 'Store',
      items: [
        { id: 'home', label: 'Home', href: '/' },
        {
          id: 'orders',
          label: 'Orders',
          href: '/orders',
          children: [{ id: 'returns', label: 'Returns', href: '/returns' }],
        },
      ],
    },
  ]
  assert.equal(shell.findActiveEntry(nav, '/returns', { homeHref: '/' })?.id, 'returns')
  assert.equal(shell.findActiveEntry(nav, '/', { homeHref: '/' })?.id, 'home')

  const html = renderToStaticMarkup(
    h(shell.AppShell, {
      product: { name: 'Archway', homeHref: '/requests' },
      principal: { name: 'Ana Ruiz', email: 'ana@example.test' },
      orgs: [
        { id: 'org_1', name: 'Pilot Org', roleLabel: 'Owner', href: '/requests', active: true },
      ],
      nav: [
        {
          group: 'Approvals',
          items: [
            {
              id: 'req',
              label: 'Waiting requests',
              href: '/requests',
              children: [{ id: 'history', label: 'History', href: '/requests/history' }],
            },
          ],
        },
      ],
      breadcrumbs: [{ label: 'Waiting requests', href: '/requests' }, { label: 'Add a note' }],
      commands: [{ id: 'cmd_1', label: 'Go to ledger', href: '/ledger', group: 'Quick jump' }],
      signOutAction: '/v1/session/sign-out',
      mainId: 'main',
      utilities: { search: true, theme: true },
      currentPath: '/requests/history',
      children: h('main', { id: 'main' }, 'Workspace content'),
    })
  )
  assert.match(html, /data-archway-shell=""/)
  // SSR omits data-rail so html[data-sidebar="collapsed"] takes effect before hydration.
  assert.doesNotMatch(html, /data-rail=/)
  assert.match(html, /data-nav-glyph=/)
  assert.match(html, /href="\/requests\/history"[^>]*aria-current="page"/)
  assert.match(html, /aria-label="Search"/)
  assert.match(html, /data-slot="org-current"/)
  assert.match(html, /Pilot Org/)
  assert.match(html, /Owner/)
  assert.match(html, /action="\/v1\/session\/sign-out"/)
  assert.match(html, /Toggle sidebar/)

  const roleHtml = renderToStaticMarkup(
    h(shell.RolePerspectiveSwitch, {
      activeRoleId: 'cx',
      options: [
        { id: 'founder', label: 'Founder', count: 12 },
        { id: 'cx', label: 'CX Manager', count: 5 },
      ],
    })
  )
  assert.match(roleHtml, /role="tab"[^>]*aria-selected="false"[^>]*tabindex="-1"/)
  assert.match(roleHtml, /role="tab"[^>]*aria-selected="true"[^>]*tabindex="0"/)

  const unsafeShellHtml = renderToStaticMarkup(
    h(shell.AppShell, {
      product: { name: 'Archway', homeHref: 'javascript:alert(1)' },
      principal: { name: 'Ana Ruiz' },
      orgs: [
        { id: 'org_1', name: 'Pilot Org', href: 'data:text/html,evil', active: true },
        { id: 'org_2', name: 'Second Org', href: '//evil.example/phish' },
      ],
      orgSwitcher: { add: { label: 'Add org', href: 'javascript:void(0)' } },
      nav: [
        {
          group: 'Main',
          items: [
            {
              id: 'bad',
              label: 'Bad link',
              href: 'javascript:alert(2)',
              children: [{ id: 'bad_child', label: 'Bad child', href: 'vbscript:msgbox(1)' }],
            },
          ],
        },
      ],
      breadcrumbs: [{ label: 'Root', href: '//evil.example' }, { label: 'Current' }],
      commands: [{ id: 'cmd_bad', label: 'Bad cmd', href: 'javascript:alert(3)' }],
      signOutAction: 'javascript:alert(4)',
      currentPath: '/',
      children: h('main', { id: 'main-content' }, 'Content'),
    })
  )
  assert.doesNotMatch(unsafeShellHtml, /javascript:/i)
  assert.doesNotMatch(unsafeShellHtml, /vbscript:/i)
  assert.doesNotMatch(unsafeShellHtml, /data:text\/html/i)
  assert.doesNotMatch(unsafeShellHtml, /href="\/\/evil\.example/i)
  assert.doesNotMatch(unsafeShellHtml, /<form[^>]*action="#"/)

  const unsafeLegacyShellHtml = renderToStaticMarkup(
    h(shell.ArchwayAppShell, {
      productName: 'Archway',
      nav: [{ id: 'bad', label: 'Bad', href: 'javascript:alert(9)' }],
      activeId: 'bad',
      children: h('main', null, 'Body'),
    })
  )
  assert.doesNotMatch(unsafeLegacyShellHtml, /javascript:/i)
  assert.match(unsafeLegacyShellHtml, /href="#"/)

  const maxFragment = `#${'a'.repeat(2047)}`
  const oversizedFragment = `#${'a'.repeat(2048)}`
  const fragmentLegacyShellHtml = renderToStaticMarkup(
    h(shell.ArchwayAppShell, {
      productName: 'Archway Reviews',
      mainId: 'main\ncontent',
      nav: [
        { id: 'qa', label: 'Q&A', href: '#qa' },
        { id: 'feeds', label: 'Feeds', href: '#feeds' },
        { id: 'hash-route', label: 'Orders', href: '#/orders?tab=open' },
        { id: 'abs-https', label: 'Docs', href: 'https://archwayai.com/docs' },
        { id: 'abs-http', label: 'Local', href: 'http://localhost:3000/preview' },
        { id: 'max-frag', label: 'Max', href: maxFragment },
        { id: 'over-frag', label: 'Over', href: oversizedFragment },
        { id: 'bad-frag', label: 'Bad fragment', href: '#qa\njavascript:alert(1)' },
        { id: 'bad-crlf', label: 'Bad CRLF', href: '#bad\r\n' },
        { id: 'bad-nul', label: 'Bad NUL', href: '#bad\0' },
        { id: 'bad-space', label: 'Bad space', href: ' #qa' },
        { id: 'bad-trail', label: 'Bad trail', href: '#qa ' },
        { id: 'bad-homograph', label: 'Bad homograph', href: '#q\u0430' },
        { id: 'bad-bidi', label: 'Bad bidi', href: '#qa\u202E' },
        {
          id: 'bad-nonstring',
          label: 'Bad nonstring',
          href: { toString: () => '#qa' } as unknown as string,
        },
      ],
      activeId: 'qa',
      children: h('main', null, 'Body'),
    })
  )
  assert.match(fragmentLegacyShellHtml, /class="aui-shell__skip" href="#"/)
  assert.match(fragmentLegacyShellHtml, /href="#qa"[^>]*aria-current="page"/)
  assert.match(fragmentLegacyShellHtml, /href="#feeds"/)
  assert.match(fragmentLegacyShellHtml, /href="#\/orders\?tab=open"/)
  assert.match(fragmentLegacyShellHtml, /href="https:\/\/archwayai\.com\/docs"/)
  assert.match(fragmentLegacyShellHtml, /href="http:\/\/localhost:3000\/preview"/)
  assert.ok(fragmentLegacyShellHtml.includes(`href="${maxFragment}"`))
  assert.ok(!fragmentLegacyShellHtml.includes(`href="${oversizedFragment}"`))
  assert.doesNotMatch(fragmentLegacyShellHtml, /javascript:/i)
  assert.doesNotMatch(fragmentLegacyShellHtml, /href=" #qa"/)
  assert.doesNotMatch(fragmentLegacyShellHtml, /href="#qa "/)
  const fallbackAnchors = fragmentLegacyShellHtml.match(/href="#"/g) ?? []
  // 1 malformed skip link + 9 rejected nav hrefs = 10 collapsed href="#" anchors
  assert.equal(fallbackAnchors.length, 10)

  const fragmentNav = [
    {
      group: 'Reviews',
      items: [
        { id: 'qa', label: 'Q&A', href: '#qa' },
        { id: 'feeds', label: 'Feeds', href: '#feeds' },
        {
          id: 'orders',
          label: 'Orders',
          href: '#/orders',
          children: [{ id: 'open', label: 'Open', href: '#/orders/open' }],
        },
      ],
    },
  ]
  assert.equal(shell.isCurrent('#qa', '#qa'), true)
  assert.equal(shell.isCurrent('#qa', '/reviews#qa'), true)
  assert.equal(shell.isCurrent('#qa', '#feeds'), false)
  assert.equal(shell.isCurrent('#qa', '/'), false)
  assert.equal(shell.isCurrent('/', '#qa'), false)
  assert.equal(shell.isCurrent(null as unknown as string, '/'), false)
  assert.equal(shell.isWithin('#/orders', '#/orders/open'), true)
  assert.equal(shell.isWithin('#/orders', '#/settings'), false)
  assert.equal(shell.isWithin('#qa', '/'), false)
  assert.equal(shell.isWithin('/', '#qa'), false)
  assert.equal(shell.findActiveEntry(fragmentNav, '#feeds')?.id, 'feeds')
  assert.equal(shell.findActiveEntry(fragmentNav, '/reviews#qa')?.id, 'qa')
  assert.equal(shell.findActiveEntry(fragmentNav, '#/orders/open')?.id, 'open')
  assert.equal(shell.findActiveEntry(fragmentNav, '/'), undefined)

  const fragmentAppShellHtml = renderToStaticMarkup(
    h(shell.AppShell, {
      product: { name: 'Archway Reviews', homeHref: '#qa' },
      principal: { name: 'Ana Ruiz' },
      orgs: [{ id: 'org_1', name: 'Pilot Org', href: '#qa', active: true }],
      nav: fragmentNav,
      breadcrumbs: [
        { label: 'Q&A', href: '#qa' },
        { label: 'Unsafe', href: '#bad\n' },
        { label: 'Feeds' },
      ],
      signOutAction: '#qa',
      currentPath: '/reviews#feeds',
      children: h('main', { id: 'main' }, 'Reviews content'),
    })
  )
  assert.match(fragmentAppShellHtml, /href="#qa"/)
  assert.match(fragmentAppShellHtml, /href="#feeds"[^>]*aria-current="page"/)
  assert.equal((fragmentAppShellHtml.match(/aria-current="page"/g) ?? []).length, 2)
  assert.match(fragmentAppShellHtml, /<a href="#"[^>]*>Unsafe<\/a>/)
  assert.doesNotMatch(fragmentAppShellHtml, /<form/)

  const rootFragmentShellHtml = renderToStaticMarkup(
    h(shell.AppShell, {
      product: { name: 'Archway Reviews', homeHref: '/' },
      principal: { name: 'Ana Ruiz' },
      orgs: [{ id: 'org_1', name: 'Pilot Org', href: '/', active: true }],
      nav: fragmentNav,
      breadcrumbs: [],
      signOutAction: '/v1/session/sign-out',
      currentPath: '/',
      children: h('main', { id: 'main' }, 'Root content'),
    })
  )
  assert.doesNotMatch(rootFragmentShellHtml, /aria-current="page"/)

  const fragmentSignOutHtml = renderToStaticMarkup(
    h(shell.NavUser, {
      principal: { name: 'Ana Ruiz' },
      signOutAction: '#qa',
    })
  )
  assert.doesNotMatch(fragmentSignOutHtml, /<form/)
})

test('@archwayai/ui DecisionCard without an eyebrow draws no label row', async () => {
  const decision = await import('../dist/decision.js')
  const bare = renderToStaticMarkup(
    h(decision.DecisionCard, {
      headline: 'Refund $24.00',
      trustLine: 'Sam Kerr approved',
      primaryLabel: 'Approve & send',
    })
  )
  assert.match(bare, /<div class="flex flex-col gap-2"><h2/)

  const urgentOnly = renderToStaticMarkup(
    h(decision.DecisionCard, {
      urgencyLabel: 'Due in 38m',
      headline: 'Refund $24.00',
      trustLine: 'Sam Kerr approved',
      primaryLabel: 'Approve & send',
    })
  )
  assert.match(urgentOnly, /Due in 38m/)
  assert.doesNotMatch(urgentOnly, /<span><\/span>/)
})

test('@archwayai/ui ReceiptAuditSection uses monospace for IDs and digests only', async () => {
  const decision = await import('../dist/decision.js')
  const html = renderToStaticMarkup(
    h(decision.ReceiptAuditSection, {
      audit: {
        requestId: 'req_1',
        revision: 3,
        previewDigest: 'sha256:abc',
        policyBundle: 'policy-v3',
      },
    })
  )
  assert.match(html, /<dd class="aui-mono[^"]*">req_1</)
  assert.match(html, /<dd class="aui-mono[^"]*">sha256:abc</)
  assert.match(html, /<dd class="aui-num[^"]*">3 \(frozen\)</)
})
