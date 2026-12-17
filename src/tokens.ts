import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

export type ArchwaySurface = 'app' | 'docs' | 'marketing'
export type ArchwayPreset = 'teal' | 'ink' | 'violet'
export type ArchwayMode = 'light' | 'dark'

export const ARCHWAY_V3_LIGHT_TOKENS = Object.freeze({
  '--color-paper': '#FAFAF9',
  '--color-paper-2': '#F5F5F4',
  '--color-ground': '#F8F7F5',
  '--color-rail': '#F3F2EF',
  '--color-card': '#FFFFFF',
  '--color-ink': '#1C1917',
  '--color-muted': '#57534E',
  '--color-dim': '#78716C',
  '--color-rule': 'rgb(28 25 23 / 9%)',
  '--color-accent': '#0F766E',
  '--color-accent-soft': '#EEF9F7',
  '--color-ok': '#156032',
  '--color-ok-soft': '#ECF6EF',
  '--color-warn': '#8A4B08',
  '--color-warn-soft': '#FDF4E5',
  '--color-err': '#B42318',
  '--color-err-soft': '#FDF0EF',
  '--color-agent': '#1D4ED8',
  '--color-agent-soft': '#F2F6FF',
  '--font-sans': '"Instrument Sans"',
  '--font-mono': '"Geist Mono"',
  '--font-serif': '"Instrument Serif"',
  '--radius-sm': '6px',
  '--radius-md': '12px',
  '--radius-lg': '16px',
})

export const ARCHWAY_V3_DARK_TOKENS = Object.freeze({
  '--color-paper': '#09090B',
  '--color-paper-2': '#16161A',
  '--color-ground': '#09090B',
  '--color-rail': '#111114',
  '--color-card': '#16161A',
  '--color-subtle': '#1C1C21',
  '--color-hover': '#24242B',
  '--color-ink': '#FAFAF9',
  '--color-muted': '#D4D4D8',
  '--color-dim': '#A1A1AA',
  '--color-rule': 'rgb(250 250 249 / 10%)',
  '--color-rule-2': '#70707A',
  '--color-accent': '#5EEAD4',
  '--color-accent-soft': 'rgb(94 234 212 / 14%)',
  '--color-ok': '#86EFAC',
  '--color-ok-soft': 'rgb(134 239 172 / 14%)',
  '--color-warn': '#FCD34D',
  '--color-warn-soft': 'rgb(252 211 77 / 14%)',
  '--color-err': '#FDA4AF',
  '--color-err-soft': 'rgb(253 164 175 / 14%)',
  '--color-agent': '#93C5FD',
  '--color-agent-soft': 'rgb(147 197 253 / 14%)',
  '--font-sans': '"Instrument Sans"',
  '--font-mono': '"Geist Mono"',
  '--font-serif': '"Instrument Serif"',
  '--radius-sm': '6px',
  '--radius-md': '12px',
  '--radius-lg': '16px',
})

export const ARCHWAY_V3_PAPER_EXPORTS = Object.freeze({
  archway: {
    light: {
      schemaVersion: 1,
      designSystem: 'archway-new-v3',
      preset: 'teal',
      mode: 'light',
      tokens: ARCHWAY_V3_LIGHT_TOKENS,
    },
    dark: {
      schemaVersion: 1,
      designSystem: 'archway-new-v3',
      preset: 'teal',
      mode: 'dark',
      tokens: ARCHWAY_V3_DARK_TOKENS,
    },
  },
})
