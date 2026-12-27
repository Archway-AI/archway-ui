'use client'

import { createContext, useContext } from 'react'
import type { ArchwayShellLink, ArchwayShellLinkProps } from './shell.js'

export const PageLinkContext = createContext<ArchwayShellLink | undefined>(undefined)

export function PageLink({
  LinkComponent,
  ...props
}: ArchwayShellLinkProps & { LinkComponent?: ArchwayShellLink }) {
  const inherited = useContext(PageLinkContext)
  const Link = LinkComponent ?? inherited ?? 'a'
  return <Link {...props} />
}
