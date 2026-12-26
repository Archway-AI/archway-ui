import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

export type ArchwaySurface = 'app' | 'docs' | 'marketing'
export type ArchwayPreset = 'teal' | 'ink' | 'violet'
export type ArchwayMode = 'light' | 'dark'

export const ARCHWAY_V3_LIGHT_TOKENS = Object.freeze({
  '--color-paper': '#FFFFFF',
  '--color-paper-2': '#F5F5F4',
  '--color-ground': '#FFFFFF',
  '--color-rail': '#FAFAF9',
  '--color-subtle': '#F5F5F4',
  '--color-hover': '#F1F0ED',
  '--color-selected': '#EDEDEB',
  '--color-card': '#FFFFFF',
  '--color-ink': '#1C1917',
  '--color-muted': '#57534E',
  '--color-dim': '#6C6661',
  '--color-rule': 'rgb(28 25 23 / 9%)',
  '--color-rule-2': '#8C8782',
  '--color-accent': '#1C1917',
  '--color-accent-soft': '#F5F5F4',
  '--color-chart-teal': '#0F766E',
  '--color-ok': '#156032',
  '--color-ok-soft': '#ECF6EF',
  '--color-warn': '#8A4B08',
  '--color-warn-soft': '#FDF4E5',
  '--color-err': '#B42318',
  '--color-err-soft': '#FDF0EF',
  '--color-agent': '#1D4ED8',
  '--color-agent-soft': '#F5F5F4',
  '--font-sans': '"Instrument Sans"',
  '--font-mono': '"Geist Mono"',
  '--font-serif': '"Instrument Serif"',
  '--radius-sm': '6px',
  '--radius-md': '12px',
  '--radius-lg': '16px',
})

export const ARCHWAY_V3_DARK_TOKENS = Object.freeze({
  '--color-paper': '#0D0C0B',
  '--color-paper-2': '#171614',
  '--color-ground': '#0D0C0B',
  '--color-rail': '#131210',
  '--color-card': '#171614',
  '--color-subtle': '#1F1E1C',
  '--color-hover': '#2B2927',
  '--color-selected': '#343230',
  '--color-ink': '#FAFAF9',
  '--color-muted': '#D6D3D1',
  '--color-dim': '#AAA6A1',
  '--color-rule': 'rgb(250 250 249 / 10%)',
  '--color-rule-2': '#8C8782',
  '--color-accent': '#FAFAF9',
  '--color-accent-soft': 'rgb(250 250 249 / 12%)',
  '--color-chart-teal': '#5EEAD4',
  '--color-ok': '#86EFAC',
  '--color-ok-soft': 'rgb(134 239 172 / 14%)',
  '--color-warn': '#FCD34D',
  '--color-warn-soft': 'rgb(252 211 77 / 14%)',
  '--color-err': '#FDA4AF',
  '--color-err-soft': 'rgb(253 164 175 / 14%)',
  '--color-agent': '#93C5FD',
  '--color-agent-soft': '#1F1E1C',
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
      preset: 'ink',
      mode: 'light',
      tokens: ARCHWAY_V3_LIGHT_TOKENS,
    },
    dark: {
      schemaVersion: 1,
      designSystem: 'archway-new-v3',
      preset: 'ink',
      mode: 'dark',
      tokens: ARCHWAY_V3_DARK_TOKENS,
    },
  },
})
