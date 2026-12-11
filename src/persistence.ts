/**
 * Clean-room Apache-2.0 pre-paint persistence scripts for `@archwayai/ui`.
 * Zero imports so hosts may either import directly or evaluate the module text at build time
 * to emit external same-origin pre-paint assets and strict CSP SHA-256 hashes.
 */
export const SIDEBAR_STORAGE_KEY = 'archway-shell:sidebar'
export const THEME_STORAGE_KEY = 'archway-shell:theme'

export const sidebarPrePaintScript =
  "try{var v=localStorage.getItem('archway-shell:sidebar');document.documentElement.setAttribute('data-sidebar',v==='collapsed'?'collapsed':'expanded')}catch{document.documentElement.setAttribute('data-sidebar','expanded')}"

export const themePrePaintScript =
  "try{var t=localStorage.getItem('archway-shell:theme');var m=t==='light'||t==='dark'?t:(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');document.documentElement.setAttribute('data-ds-mode',m)}catch{document.documentElement.setAttribute('data-ds-mode','light')}"

export const sidebarPrePaintScriptSha256 = 'WDAlbQSfUaI8l1Y7aSwV3nyJOxa6WDOMt6axtaN4FFI='
export const themePrePaintScriptSha256 = 'BaGJnjYdzDOZki/SESXQNJDHl1uFBm8Vgy6oHCxrtlA='
