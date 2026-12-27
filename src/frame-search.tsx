'use client'

import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { AssistantBadge } from './brand.js'

type Scope = 'app' | 'everywhere'

export interface FrameSearchResult {
  readonly id: string
  readonly label: string
  readonly detail?: string | undefined
  readonly group?: string | undefined
  readonly hint?: string | undefined
  /** A decorative icon or initials beside the result. */
  readonly icon?: ReactNode
  readonly onSelect: () => void
}

interface SearchOptions {
  readonly label: string
  /** Show a noninteractive app label when there is only one search scope. */
  readonly showScope?: boolean
  /** Known totals for this query. Omit counts the app has not loaded. */
  readonly scopeCounts?: {
    readonly query: string
    readonly app?: number
    readonly everywhere?: number
  }
  readonly shortcut?: string | undefined
  /** An empty query can return recent items or actions. */
  readonly onSearch?:
    | ((
        query: string,
        scope: Scope,
        signal: AbortSignal
      ) => readonly FrameSearchResult[] | Promise<readonly FrameSearchResult[]>)
    | undefined
  readonly initialQuery?: string | undefined
  readonly onAsk?: ((query: string) => void) | undefined
}

// Keep the original callback callable for consumers that name this interface.
export interface FrameSearch extends SearchOptions {
  readonly onOpen: () => void
}

export interface FrameSearchProvider extends SearchOptions {
  readonly onSearch: NonNullable<SearchOptions['onSearch']>
  readonly onOpen?: (() => void) | undefined
}

// The existing onSearch callback accepts both scopes. A host with only local
// results can supply this narrower provider without advertising other apps.
export interface AppSearch extends SearchOptions {
  readonly onSearch?: never
  readonly onOpen?: never
  readonly onSearchApp: (
    query: string,
    signal: AbortSignal
  ) => ReturnType<FrameSearchProvider['onSearch']>
}

export interface GroupedSearch extends SearchOptions {
  readonly onSearch?: never
  readonly onOpen?: never
  readonly groups: readonly {
    readonly heading: string
    readonly onSearchApp: AppSearch['onSearchApp']
  }[]
}

type Source = { heading?: string; load: FrameSearchProvider['onSearch'] }

function SearchIcon() {
  return (
    <svg
      className="aui-frame-glyph"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </svg>
  )
}

// A native panel and a popover can be open without blocking the page. Radix
// modals also hide the trigger's ancestors from assistive technology.
const SHORTCUT_BLOCKERS = [
  'dialog:modal',
  '[role="menu"][data-state="open"]',
  ':is([role="dialog"], [role="alertdialog"])[aria-modal="true"]',
].join(', ')

export function FrameSearchControl({
  appName,
  contextKey = appName,
  search,
  defaultOpen = false,
  onAsk,
  disabled,
}: {
  readonly appName: string
  readonly contextKey?: string
  readonly search: FrameSearch | FrameSearchProvider | AppSearch | GroupedSearch
  readonly defaultOpen?: boolean
  readonly onAsk?: ((query: string) => void) | undefined
  readonly disabled?: boolean | undefined
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const appOnly = 'onSearchApp' in search || 'groups' in search
  const sources: Source[] =
    'groups' in search
      ? search.groups.map(({ heading, onSearchApp }) => ({
          heading,
          load: (q, _, signal) => onSearchApp(q, signal),
        }))
      : 'onSearchApp' in search
        ? [{ load: (q, _, signal) => search.onSearchApp(q, signal) }]
        : search.onSearch
          ? [{ load: search.onSearch }]
          : []
  const groupedKey = JSON.stringify([contextKey, sources.map((source) => source.heading)])
  const onOpen = search.onOpen
  const canSearch = sources.length > 0
  const [open, setOpen] = useState(defaultOpen && canSearch)
  const { label, shortcut = canSearch ? '⌘K' : undefined } = search
  const show = useMemo(() => (canSearch ? () => setOpen(true) : onOpen), [canSearch, onOpen])

  useEffect(() => {
    if (disabled || !show || open) return
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k' ||
        trigger.current?.closest('[inert], [aria-hidden="true"]') ||
        document.querySelector(SHORTCUT_BLOCKERS)
      )
        return
      event.preventDefault()
      if (!event.repeat) show?.()
    }
    // Let an existing app shortcut claim the key before the frame's fallback.
    const listener = new AbortController()
    queueMicrotask(() => window.addEventListener('keydown', onKeyDown, { signal: listener.signal }))
    return () => listener.abort()
  }, [show, disabled, open])

  if (!show) return null
  return (
    <>
      <button
        type="button"
        className="aui-frame__search"
        ref={trigger}
        disabled={disabled}
        aria-label={label}
        aria-keyshortcuts="Meta+K Control+K"
        aria-haspopup={canSearch ? 'dialog' : undefined}
        aria-expanded={canSearch ? open && !disabled : undefined}
        onClick={show}
      >
        <SearchIcon />
        <span className="aui-frame__search-label">{label}</span>
        {shortcut ? (
          <kbd className="aui-frame__search-keys" aria-hidden="true">
            {shortcut}
          </kbd>
        ) : null}
      </button>
      {open && !disabled && canSearch ? (
        <SearchPanel
          contextKey={groupedKey}
          appOnly={appOnly}
          showScope={search.showScope}
          scopeCounts={search.scopeCounts}
          label={label}
          appName={appName}
          initialQuery={search.initialQuery ?? ''}
          sources={sources}
          onAsk={search.onAsk ?? onAsk}
          onClose={() => {
            setOpen(false)
            if (document.activeElement === document.body)
              trigger.current?.focus({ preventScroll: true })
          }}
        />
      ) : null}
    </>
  )
}

type Request = { query: string; scope: Scope; contextKey: string }
type Reply = {
  request: Request
  results: (readonly FrameSearchResult[] | null | undefined)[]
}

function matchCount(sources: readonly Source[], results: Reply['results']) {
  const matches = new Set<string>()
  const originals = new Set<string>()
  const recent = new Set<string>()
  results.forEach((items, source) => {
    for (const { id, label, group } of items ?? []) {
      const pair = JSON.stringify([id, label])
      if (sources[source].heading === 'Recent' || group === 'Recent') {
        recent.add(pair)
      } else {
        matches.add(JSON.stringify([source, group, id]))
        originals.add(pair)
      }
    }
  })
  let count = matches.size
  for (const pair of recent) if (!originals.has(pair)) count++
  return count
}

function SearchPanel({
  appOnly,
  showScope,
  scopeCounts,
  label,
  appName,
  contextKey,
  initialQuery,
  sources,
  onAsk,
  onClose,
}: {
  readonly appOnly: boolean
  readonly showScope: SearchOptions['showScope']
  readonly scopeCounts: SearchOptions['scopeCounts']
  readonly label: string
  readonly appName: string
  readonly contextKey: string
  readonly initialQuery: string
  readonly sources: Source[]
  readonly onAsk: FrameSearch['onAsk']
  readonly onClose: () => void
}) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [request, setRequest] = useState<Request>({ query: initialQuery, scope: 'app', contextKey })
  const { query, scope } = request
  const [reply, setReply] = useState<Reply>()
  const [cursor, setCursor] = useState<string | null>(null)
  const retrySource = useRef<(index: number) => void>(null)
  // Drop stale choices before paint, keeping the same query, scope and focused input.
  const changed = request.contextKey !== contextKey || (appOnly && scope === 'everywhere')
  if (changed) {
    setRequest({ ...request, contextKey, scope: appOnly ? 'app' : scope })
    setCursor(null)
  }
  const results = !changed && reply?.request === request ? reply.results : []
  const grouped = sources[0].heading !== undefined
  const pending = sources.some((_, i) => results[i] === undefined)
  const failed = sources.every((_, index) => results[index] === null)
  // Position within a source survives late arrivals and shared result objects.
  const rows = results.flatMap(
    (items, source) => items?.map((result, index) => ({ key: source + '-' + index, result })) ?? []
  )
  const totals = query.trim() && scopeCounts?.query === query ? scopeCounts : undefined
  const matches = totals?.[scope] ?? matchCount(sources, results)
  const hasFailure = results.includes(null)
  const partial = totals?.[scope] === undefined && (pending || hasFailure)
  function emptyStatus() {
    if (failed) return 'Search failed.'
    if (hasFailure) return 'No results so far. Part of the search could not load.'
    return pending ? 'Searching…' : 'No results found.'
  }
  const count = rows.length + (onAsk ? 1 : 0)
  if (cursor === null && rows.length) setCursor(rows[0].key)
  const active = cursor === 'ask' ? rows.length : rows.findIndex((row) => row.key === cursor)
  const activeId = cursor === null ? undefined : id + '-row-' + cursor

  useEffect(() => {
    dialog.current?.showModal()
    input.current?.focus()
  }, [])

  // The app can update state during a search and pass a fresh function on every render.
  const provider = useRef(sources)
  useEffect(() => {
    provider.current = sources
  }, [sources])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    function record(index: number, result: Reply['results'][number]) {
      if (signal.aborted) return
      setReply((previous) => {
        const results = previous?.request === request ? [...previous.results] : []
        results[index] = result
        return { request, results }
      })
    }
    async function search(index: number) {
      try {
        record(index, await provider.current[index].load(request.query, request.scope, signal))
      } catch {
        record(index, null)
      }
    }
    provider.current.forEach((_, index) => void search(index))
    retrySource.current = (index) => {
      record(index, undefined)
      void search(index)
      input.current?.focus()
    }
    return () => {
      controller.abort()
      retrySource.current = null
    }
  }, [request])

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [activeId, reply])

  function run(nextQuery: string, nextScope: Scope, retry = false) {
    if (retry || nextQuery !== query || nextScope !== scope) {
      setCursor(null)
      setRequest({ query: nextQuery, scope: nextScope, contextKey })
    }
  }

  function scopeCount(tab: Scope) {
    if (!query.trim()) return null
    if (tab !== scope) return totals?.[tab] ?? null
    if (partial) return matches ? matches + '+' : null
    return matches
  }

  function scopeTotal(tab: Scope) {
    const value = scopeCount(tab)
    return value === null ? null : <span aria-hidden="true"> {value}</span>
  }

  function close() {
    dialog.current?.close()
    onClose()
  }

  function choose(index: number) {
    const result = rows[index]?.result
    if (result) {
      close()
      result.onSelect()
    } else if (index === rows.length && onAsk) {
      close()
      onAsk(query.trim())
    }
  }

  function keys(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || event.altKey) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      input.current?.focus()
    } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      if (onAsk) choose(rows.length)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      input.current?.focus()
      if (!count) return
      const next =
        event.key === 'ArrowDown' ? (active + 1) % count : (active > 0 ? active : count) - 1
      setCursor(next === rows.length ? 'ask' : rows[next].key)
    } else if (event.target === input.current && event.key === 'Enter') {
      event.preventDefault()
      choose(active)
    }
  }

  return (
    <dialog
      ref={dialog}
      role="dialog"
      className="aui-frame-search"
      aria-label={label}
      aria-modal="true"
      onKeyDown={keys}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="aui-frame-search__field">
        <SearchIcon />
        <input
          ref={input}
          className="aui-frame-search__input"
          role="combobox"
          aria-label={label}
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={id}
          aria-activedescendant={activeId}
          autoComplete="off"
          placeholder={scope === 'app' ? label : 'Search everywhere'}
          value={query}
          onChange={(event) => run(event.currentTarget.value, scope)}
        />
        <button
          className="aui-frame-search__close"
          type="button"
          aria-label="Close search"
          onClick={close}
        >
          <kbd>esc</kbd>
          <span aria-hidden="true">×</span>
        </button>
      </div>
      {appOnly && showScope && (
        <div className="aui-frame-search__scopes">
          <span className="aui-frame-search__scope">
            {appName} {scopeCount('app')}
          </span>
        </div>
      )}
      {!appOnly && (
        <div role="tablist" aria-label="Search scope" className="aui-frame-search__scopes">
          {(['app', 'everywhere'] as const).map((tab) => (
            <button
              key={tab}
              id={`${id}-${tab}`}
              type="button"
              role="tab"
              data-scope={tab}
              aria-controls={`${id}-panel`}
              aria-selected={scope === tab}
              tabIndex={scope === tab ? 0 : -1}
              className="aui-frame-search__scope"
              onClick={() => {
                run(query, tab)
                input.current?.focus()
              }}
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
                event.preventDefault()
                const next =
                  event.key === 'Home' || (event.key !== 'End' && tab === 'everywhere')
                    ? 'app'
                    : 'everywhere'
                run(query, next)
                document.getElementById(`${id}-${next}`)?.focus()
              }}
            >
              {tab === 'app' ? appName : 'Everywhere'}
              {scopeTotal(tab)}
            </button>
          ))}
        </div>
      )}
      <div
        role={appOnly ? undefined : 'tabpanel'}
        id={`${id}-panel`}
        aria-labelledby={appOnly ? undefined : `${id}-${scope}`}
        className="aui-frame-search__panel"
      >
        <div
          className={
            (grouped && !failed) || rows.length ? 'aui-frame-sr' : 'aui-frame-search__status'
          }
          role="status"
        >
          {rows.length
            ? `${partial ? 'At least ' : ''}${matches} ${matches === 1 ? 'result' : 'results'}`
            : emptyStatus()}
          {!grouped && failed ? (
            <button
              className="aui-frame-search__retry"
              type="button"
              onClick={() => {
                run(query, scope, true)
                input.current?.focus()
              }}
            >
              Try again
            </button>
          ) : null}
        </div>
        {grouped && (
          <div className="aui-frame-search__states">
            {sources.map(({ heading }, index) => {
              const items = results[index]
              if (items?.length) return null
              return (
                <div key={index} className="aui-frame-search__status">
                  <span role="status">
                    {heading}{' '}
                    {items === undefined
                      ? 'Searching…'
                      : items === null
                        ? 'Could not load'
                        : 'No results found.'}
                  </span>
                  {items === null && (
                    <button
                      className="aui-frame-search__retry"
                      type="button"
                      aria-label={'Retry ' + heading}
                      onClick={() => retrySource.current?.(index)}
                    >
                      Retry
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
        <div
          role="listbox"
          className="aui-frame-search__results"
          id={id}
          aria-label="Search results"
          aria-busy={!grouped && pending}
        >
          <div role="presentation" className="aui-frame-search__scroll">
            {sources.map(({ heading }, sourceIndex) => {
              const items = results[sourceIndex]
              if (!items?.length) return null
              const offset = results
                .slice(0, sourceIndex)
                .reduce((n, list) => n + (list?.length ?? 0), 0)
              const choices = items.map((row, i) => {
                const index = offset + i
                return (
                  <Fragment key={JSON.stringify([row.group, row.id])}>
                    {row.group && row.group !== rows[index - 1]?.result.group ? (
                      <div className="aui-frame-search__group" aria-hidden="true">
                        {row.group}
                      </div>
                    ) : null}
                    <button
                      type="button"
                      role="option"
                      tabIndex={-1}
                      id={`${id}-row-${rows[index].key}`}
                      aria-selected={active === index}
                      className="aui-frame-search__row"
                      onClick={() => choose(index)}
                    >
                      {row.icon ? (
                        <span className="aui-frame-search__icon" aria-hidden="true">
                          {row.icon}
                        </span>
                      ) : null}
                      <span className="aui-frame-search__words">
                        {row.label}
                        {row.detail ? (
                          <span className="aui-frame-search__detail">{row.detail}</span>
                        ) : null}
                      </span>
                      {row.hint ? <span className="aui-frame-search__hint">{row.hint}</span> : null}
                    </button>
                  </Fragment>
                )
              })
              if (heading === undefined) return <Fragment key={sourceIndex}>{choices}</Fragment>
              const headingId = id + '-heading-' + sourceIndex
              return (
                <div role="group" aria-labelledby={headingId} key={sourceIndex}>
                  <div aria-hidden="true" id={headingId} className="aui-frame-search__group">
                    {heading}
                  </div>
                  {choices}
                </div>
              )
            })}
          </div>
          {onAsk ? (
            <div role="presentation" className="aui-frame-search__last">
              <button
                type="button"
                role="option"
                tabIndex={-1}
                id={`${id}-row-ask`}
                aria-selected={active === rows.length}
                className="aui-frame-search__row aui-frame-search__ask"
                onClick={() => choose(rows.length)}
              >
                <AssistantBadge size={20} decorative />
                <span className="aui-frame-search__words">
                  Ask the assistant about {query.trim() ? `“${query.trim()}”` : appName}
                </span>
                <kbd aria-hidden="true">⌘↵</kbd>
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <div aria-hidden="true" className="aui-frame-search__keys">
        <kbd>↑</kbd>
        <kbd>↓</kbd> Move <kbd>↵</kbd> Open
        <kbd>/</kbd> Find in this list
      </div>
    </dialog>
  )
}
