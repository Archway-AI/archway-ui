import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ArchwayMark } from '@archwayai/ui/brand'
import {
  AutonomyLadderBadge,
  DecisionCard,
  DeclineReasonPicker,
  EvidenceThumb,
  ExecutiveAwarenessList,
} from '@archwayai/ui/decision'
import { initialsOf, isCurrent } from '@archwayai/ui/helpers'
import {
  sidebarPrePaintScript,
  sidebarPrePaintScriptSha256,
  themePrePaintScript,
  themePrePaintScriptSha256,
} from '@archwayai/ui/persistence'

// 1. Strict CSP header using verified SHA-256 hashes (no 'unsafe-inline' needed)
const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${sidebarPrePaintScriptSha256}' 'sha256-${themePrePaintScriptSha256}'`,
].join('; ')

// 2. Render pure RSC-safe brand mark + human-in-the-loop Decision UI primitives
const html = renderToStaticMarkup(
  createElement(
    'main',
    { 'data-ds-mode': 'light', 'data-ds-preset': 'ink' },
    createElement(
      'header',
      null,
      createElement(ArchwayMark, { size: 24, title: 'Archway' }),
      createElement('span', { 'data-initials': initialsOf('Alex Morgan') }, 'Alex Morgan'),
      createElement('span', { 'data-active': String(isCurrent('/decisions', '/decisions')) })
    ),
    createElement(AutonomyLadderBadge, { rung: 'human_approved', acceptanceRatePct: 96 }),
    createElement(DecisionCard, {
      eyebrow: 'CX · DAMAGED IN TRANSIT',
      headline: 'Approve $84 replacement order for #48219',
      trustLine: 'Policy match: carrier photo verified · within 30-day window',
      artifact: createElement(EvidenceThumb, {
        src: '/evidence/claim-48219.jpg',
        alt: 'Damaged stoneware mug',
        mode: 'inline',
        badge: 'EXIF stripped',
        detailsHref: '/decisions/dec_48219',
      }),
      primaryLabel: 'Approve replacement',
      declineLabel: 'Decline',
      detailsHref: '/decisions/dec_48219',
    }),
    createElement(EvidenceThumb, {
      src: '/evidence/sensitive-id.jpg',
      alt: 'Sensitive proof omitted on chat surface',
      mode: 'omit_link_only',
      detailsHref: '/decisions/dec_48220',
    }),
    createElement(DeclineReasonPicker, { selected: 'missing_business_rule' }),
    createElement(ExecutiveAwarenessList, {
      rows: [
        {
          id: 'evt_1',
          timeLabel: '14:10',
          actorLabel: 'CX Lead',
          summary: 'Approved replacement #48219 ($84) under damaged-in-transit policy',
          inspectHref: '/receipts/rcpt_48219',
        },
      ],
    })
  )
)

console.log(
  JSON.stringify(
    {
      cspHeader,
      prePaintScriptsCount: [sidebarPrePaintScript, themePrePaintScript].filter(Boolean).length,
      htmlLength: html.length,
      hasDecisionCard: html.includes('Approve $84 replacement order for #48219'),
      omittedEvidenceHasNoImg: !html.includes('/evidence/sensitive-id.jpg'),
      hasReadOnlyExecutiveList: html.includes('data-read-only="true"'),
      hasBrandMark: html.includes('viewBox="0 0 32 32"'),
    },
    null,
    2
  )
)
