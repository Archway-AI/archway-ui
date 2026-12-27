'use client'

import { PageLink } from './page-link.js'

import {
  Fragment,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  CircleAlert,
  Inbox,
  Search,
} from 'lucide-react'
import type { ArchwayShellLink } from './shell.js'
import { safeShellHref } from './helpers.js'
import { Button, Checkbox, EmptyState, Input } from './ui.js'

export interface DataTableColumn<T> {
  readonly id: string
  readonly label: string
  readonly cell: (row: T) => ReactNode
  readonly detail?: (row: T) => ReactNode
  readonly align?: 'left' | 'right'
  readonly width?: CSSProperties['width']
  /** Mark this column sortable. Compare loaded rows unless the caller handles onSort. */
  readonly sort?: (a: T, b: T) => number
  /** The two left and two right positions in a narrow table. */
  readonly phone?: 'primary' | 'secondary' | 'value' | 'state' | 'extra'
}

export interface DataTableProps<T> {
  readonly label: string
  readonly rows: readonly T[]
  readonly columns: readonly DataTableColumn<T>[]
  /** Data column IDs to keep at intermediate widths. The record opener always stays. */
  readonly compactColumns?: readonly string[]
  readonly rowId: (row: T) => string
  /** The accessible name for opening or selecting a row. Defaults to the primary cell text. */
  readonly rowLabel?: (row: T) => string
  /** The primary cell becomes a link, or a button when using onOpen. */
  readonly rowHref?: (row: T) => string
  readonly LinkComponent?: ArchwayShellLink
  readonly onOpen?: (row: T) => void
  readonly currentId?: string
  /** Give the table one row tab stop and enable J/K, arrows, X and Enter. */
  readonly keyboardNavigation?: boolean
  /** Read-only children in the same columns, or a full-width detail. */
  readonly rowExpansion?: (row: T) => { rows: readonly T[] } | { content: ReactNode } | null
  /** App-supplied values by column ID. */
  readonly totals?: {
    readonly scope: 'all' | 'page'
    readonly cells: Readonly<Record<string, ReactNode>>
  }
  readonly rowActions?: (row: T) => ReactNode
  /** Providing actions enables selection. The rows passed here belong to this page. */
  readonly selectionActions?: (rows: readonly T[], clear: () => void) => ReactNode
  readonly defaultSelectedIds?: readonly string[]
  /** Change this key for a new page or filter, keep it for Show more. */
  readonly pageKey?: string | number
  /** Use controlled selection to retain IDs across pages. The header toggles this page only. */
  readonly selection?: {
    readonly ids: readonly string[]
    readonly onChange: (ids: readonly string[]) => void
  }
  readonly total?: number
  /** The column and direction shown on the first render. */
  readonly initialSort?: Sort
  /** Request a sorted page from the app. Supplied rows retain their server order. */
  readonly onSort?: (sort: Sort) => void
  readonly onShowMore?: () => void
  readonly loadingMore?: boolean
  /** Keep the real header and reserve this many rows while loading. */
  readonly loadingRows?: number
  readonly state?: 'ready' | 'loading' | 'empty' | 'nothing' | 'failed'
  readonly message?: ReactNode
  readonly onRetry?: () => void
}

const positions = ['primary', 'secondary', 'value', 'state'] as const

type Sort = { id: string; direction: 'ascending' | 'descending' }

function LoadingRows({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="sr-only">Loading {label}</span>
      {Array.from({ length: 9 }, (_, index) => (
        <div key={index} className="aui-table__skeleton" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  )
}

// Only make a destination focusable for a requested move. A permanent tabIndex
// lets a click on plain cell text focus the row, table or surrounding group.
function focusDestination(node: HTMLElement, options?: FocusOptions) {
  function release() {
    node.removeEventListener('pointerdown', release)
    node.removeEventListener('blur', release)
    node.removeAttribute('tabindex')
  }
  node.tabIndex = -1
  node.addEventListener('blur', release)
  node.addEventListener('pointerdown', release)
  node.focus(options)
}

function keyboardRows(body: HTMLElement) {
  return Array.from(body.querySelectorAll<HTMLTableRowElement>(':scope > tr[data-row-id]'))
}

// A row ref detaches before removal, while the row still has focus and a position.
function keepRowFocus(row: HTMLTableRowElement | null) {
  if (!row) return
  return () => {
    const doc = row.ownerDocument
    if (doc.activeElement !== row || !row.parentElement) return
    const root = row.closest<HTMLElement>('[data-slot="data-table"]')
    if (!root) return
    const index = keyboardRows(row.parentElement).indexOf(row)
    queueMicrotask(() => {
      if (row.isConnected || !root.isConnected || doc.activeElement !== doc.body) return
      const body = root.querySelector<HTMLElement>(':scope > table > tbody')
      const rows = body ? keyboardRows(body) : []
      const next = rows[index] ?? rows.at(-1)
      if (next) next.focus()
      else focusDestination(root, { preventScroll: true })
    })
  }
}

export function DataTable<T>({
  label,
  rows,
  columns,
  compactColumns,
  rowId,
  rowLabel,
  LinkComponent,
  rowHref,
  onOpen,
  currentId,
  keyboardNavigation,
  rowExpansion,
  totals,
  rowActions,
  selectionActions,
  selection,
  defaultSelectedIds = [],
  pageKey,
  total,
  initialSort,
  onSort,
  onShowMore,
  loadingMore,
  loadingRows,
  state = 'ready',
  message,
  onRetry,
}: DataTableProps<T>) {
  const [expanded, setExpanded] = useState(() => ({ pageKey, ids: new Set<string>() }))
  if (!Object.is(expanded.pageKey, pageKey)) setExpanded({ pageKey, ids: new Set() })
  function toggleDetails(id: string) {
    const ids = new Set(expanded.ids)
    if (ids.has(id)) ids.delete(id)
    else ids.add(id)
    setExpanded({ pageKey, ids })
  }
  const [focusedId, setFocusedId] = useState<string>()
  const [sort, setSort] = useState<Sort | undefined>(initialSort)
  const [local, setLocal] = useState({ pageKey, ids: defaultSelectedIds })
  const [selectAll, setSelectAll] = useState<HTMLButtonElement | null>(null)
  const selectAllId = useId()
  const sortNoteId = useId()
  const selectable = Boolean(selectionActions || selection)
  const pageIds = new Set(rows.map(rowId))
  const partial = total === undefined ? Boolean(onShowMore) : rows.length < total
  const showMore = partial ? onShowMore : undefined
  const localSort = partial && !onSort && columns.some((column) => column.sort)
  const container = useRef<HTMLDivElement>(null)
  const pending = useRef<Set<string> | 'retry' | null>(null)
  // Keep focus in the table while its button is replaced. Leave it alone if the user moves.
  function load(next: Set<string> | 'retry', request: () => void) {
    pending.current = next
    if (container.current) focusDestination(container.current, { preventScroll: true })
    request()
  }
  useLayoutEffect(() => {
    const root = container.current
    const before = pending.current
    if (!root || !before) return
    if (root.ownerDocument.activeElement !== root) {
      pending.current = null
      return
    }
    if (state === 'loading' || loadingMore) return
    const table = root.querySelector<HTMLTableElement>(':scope > table')
    if (!table) return
    const added =
      before === 'retry'
        ? undefined
        : Array.from(table.tBodies[0].rows).find(
            (row) => row.dataset.rowId !== undefined && !before.has(row.dataset.rowId)
          )
    if (before !== 'retry' && !added && showMore) return
    pending.current = null
    if (added && keyboardNavigation) added.focus()
    else focusDestination(added ?? table)
  })
  // Drop departed rows before rendering actions, even when a page reuses the same IDs.
  const newPage = !Object.is(local.pageKey, pageKey)
  if (!selection && newPage) {
    setLocal({ pageKey, ids: [] })
  } else if (
    !selection &&
    state === 'ready' &&
    rows.length &&
    local.ids.some((id) => !pageIds.has(id))
  ) {
    setLocal({ pageKey, ids: local.ids.filter((id) => pageIds.has(id)) })
  }
  const selected = new Set(selection?.ids ?? (newPage ? [] : local.ids))
  function update(ids: readonly string[]) {
    if (selection) selection.onChange(ids)
    else setLocal({ pageKey, ids })
  }
  function toggle(ids: Iterable<string>, checked: boolean) {
    const next = new Set(selected)
    for (const id of ids) {
      if (checked) next.add(id)
      else next.delete(id)
    }
    update([...next])
  }
  function clear() {
    selectAll?.focus()
    update([])
  }

  const placeholders =
    state === 'loading' && columns.length && loadingRows && Number.isFinite(loadingRows)
      ? Math.max(0, Math.floor(loadingRows))
      : 0
  if (!placeholders && (state !== 'ready' || !rows.length)) {
    const failed = state === 'failed'
    const nothing = state === 'nothing'
    const noun = label.toLowerCase()
    return (
      <div
        ref={container}
        role="group"
        aria-label={label}
        data-slot="data-table"
        data-state={state === 'ready' ? 'empty' : state}
      >
        {state === 'loading' ? (
          <LoadingRows label={label} />
        ) : (
          <EmptyState
            role={failed ? 'alert' : 'status'}
            className="border-0 px-4"
            icon={failed ? <CircleAlert /> : nothing ? <Search /> : <Inbox />}
            title={
              failed
                ? 'Could not load ' + noun
                : nothing
                  ? 'No matching ' + noun
                  : 'No ' + noun + ' yet'
            }
            description={
              message ?? (nothing ? 'Check the spelling or remove a filter.' : undefined)
            }
            secondaryLabel={
              onRetry && failed ? 'Try again' : onRetry && nothing ? 'Clear search' : undefined
            }
            onSecondary={onRetry ? () => load('retry', onRetry) : undefined}
          />
        )}
      </div>
    )
  }

  const comparator = !onSort && columns.find((column) => column.id === sort?.id)?.sort
  const ordered = placeholders
    ? []
    : comparator
      ? [...rows].sort((a, b) =>
          sort?.direction === 'descending' ? comparator(b, a) : comparator(a, b)
        )
      : rows
  const tabStop =
    focusedId !== undefined && pageIds.has(focusedId)
      ? focusedId
      : ordered.length
        ? rowId(ordered[0])
        : undefined
  function rowKey(event: KeyboardEvent<HTMLTableRowElement>, id: string) {
    const row = event.currentTarget
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.target !== row
    )
      return
    const key = event.key.toLowerCase()
    if (key === 'j' || key === 'k' || key === 'arrowup' || key === 'arrowdown') {
      event.preventDefault()
      const rows = keyboardRows(row.parentElement!)
      const delta = key === 'j' || key === 'arrowdown' ? 1 : -1
      const next = rows[rows.indexOf(row) + delta]
      next?.focus({ preventScroll: true })
      next?.scrollIntoView({ block: 'nearest' })
    } else if (key === 'x' && selectable && !event.repeat) {
      event.preventDefault()
      toggle([id], !selected.has(id))
    } else if (key === 'enter' && !event.repeat) {
      const open =
        row.querySelector<HTMLElement>('[data-slot="table-open"]') ??
        row.querySelector<HTMLElement>('.aui-table__expand > button')
      if (open) {
        event.preventDefault()
        open.click()
      }
    }
  }
  const chosen = ordered.filter((row) => selected.has(rowId(row)))
  const marked = !chosen.length ? false : chosen.length === ordered.length ? true : 'indeterminate'
  const primary = columns.find((column) => column.phone === 'primary') ?? columns[0]
  const customLayout = columns.some((column) => column.phone)
  const compact = compactColumns
    ? columns.filter(
        (column) =>
          compactColumns.includes(column.id) ||
          (column === primary && (onOpen || rowHref || rowExpansion || totals))
      )
    : columns
  const keepColumns = compact.length > 0 && compact.length <= 4
  function hiddenWhenCompact(column: DataTableColumn<T>) {
    return (keepColumns && !compact.includes(column)) || undefined
  }
  function phonePosition(column: DataTableColumn<T>, index: number) {
    return column === primary ? 'primary' : customLayout ? column.phone : positions[index]
  }
  function orderBy(id: string) {
    const next: Sort = {
      id,
      direction: sort?.id === id && sort.direction === 'ascending' ? 'descending' : 'ascending',
    }
    setSort(next)
    onSort?.(next)
  }

  return (
    <div
      ref={container}
      role="group"
      aria-label={label}
      data-slot="data-table"
      data-state={state}
      data-wide={!keepColumns || undefined}
    >
      {keyboardNavigation && selectable && (
        <span className="sr-only" role="status" aria-atomic="true">
          {selected.size} selected
        </span>
      )}
      {selectionActions && chosen.length > 0 ? (
        <div data-slot="table-selection" role="group" aria-label="Selection actions">
          <span
            role={keyboardNavigation ? undefined : 'status'}
            aria-hidden={keyboardNavigation || undefined}
          >
            {chosen.length} selected
          </span>
          {selectionActions(chosen, clear)}
          <Button size="sm" variant="ghost" onClick={clear}>
            Clear selection
          </Button>
        </div>
      ) : null}
      {placeholders > 0 && (
        <span role="status" className="sr-only">
          Loading {label}
        </span>
      )}
      <table
        aria-busy={placeholders > 0 || undefined}
        aria-label={label}
        role="table"
        className="aui-table"
        data-detail={columns.some((column) => column.detail) || undefined}
      >
        {localSort ? <caption id={sortNoteId}>Sorts the loaded rows</caption> : null}
        <colgroup>
          {selectable ? <col className="aui-table__check" /> : null}
          {columns.map((column) => (
            <col
              key={column.id}
              data-compact-hidden={hiddenWhenCompact(column)}
              style={{ width: column.width }}
            />
          ))}
          {rowActions ? <col className="aui-table__actions" /> : null}
        </colgroup>
        <thead role="rowgroup">
          <tr role="row">
            {selectable ? (
              <th role="columnheader" scope="col">
                <Checkbox
                  ref={setSelectAll}
                  id={selectAllId}
                  disabled={!ordered.length}
                  aria-label="Select all rows"
                  checked={marked}
                  onCheckedChange={(checked) => toggle(pageIds, checked === true)}
                />
                <label className="aui-table__select-all" htmlFor={selectAllId} aria-hidden="true">
                  Select all
                </label>
              </th>
            ) : null}
            {columns.map((column, index) => {
              const { id, label, sort: sortable, align } = column
              const direction = sort?.id === id ? sort.direction : undefined
              const Icon =
                direction === 'ascending'
                  ? ArrowUp
                  : direction === 'descending'
                    ? ArrowDown
                    : ArrowUpDown
              return (
                <th
                  role="columnheader"
                  key={id}
                  scope="col"
                  aria-sort={direction}
                  data-align={align}
                  data-compact-hidden={hiddenWhenCompact(column)}
                  data-phone-hidden={!phonePosition(column, index) || undefined}
                >
                  {sortable ? (
                    <button
                      type="button"
                      className="aui-table__sort"
                      aria-describedby={localSort ? sortNoteId : undefined}
                      disabled={placeholders > 0}
                      onClick={() => orderBy(id)}
                    >
                      {label}
                      <Icon aria-hidden="true" size={12} />
                    </button>
                  ) : (
                    label
                  )}
                </th>
              )
            })}
            {rowActions ? (
              <th role="columnheader" scope="col">
                <span className="sr-only">Actions</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {Array.from({ length: placeholders }, (_, i) => (
            <tr key={i} aria-hidden="true" className="aui-table__loading">
              {selectable && (
                <td data-phone="check">
                  <span />
                </td>
              )}
              {columns.map((column, index) => (
                <td
                  key={column.id}
                  data-compact-hidden={hiddenWhenCompact(column)}
                  data-phone={phonePosition(column, index)}
                  data-align={column.align}
                >
                  <span />
                  {column.detail && (
                    <div className="aui-table__detail">
                      <span />
                    </div>
                  )}
                </td>
              ))}
              {rowActions && (
                <td data-phone="actions">
                  <span />
                </td>
              )}
            </tr>
          ))}
          {ordered.map((row, rowIndex) => {
            const id = rowId(row)
            const expansion = rowExpansion?.(row)
            const canExpand =
              expansion &&
              ('rows' in expansion ? expansion.rows.length > 0 : expansion.content != null)
            const open = canExpand && expanded.ids.has(id)
            const checked = selected.has(id)
            const title = rowLabel?.(row)
            const cellId = selectAllId + '-row-' + rowIndex
            return (
              <Fragment key={id}>
                <tr
                  role="row"
                  ref={keyboardNavigation ? keepRowFocus : undefined}
                  data-row-id={id}
                  tabIndex={keyboardNavigation ? (id === tabStop ? 0 : -1) : undefined}
                  onFocus={keyboardNavigation ? () => setFocusedId(id) : undefined}
                  onKeyDown={keyboardNavigation ? (event) => rowKey(event, id) : undefined}
                  data-selected={checked || undefined}
                  aria-current={id === currentId || undefined}
                >
                  {selectable ? (
                    <td role="cell" data-phone="check">
                      <Checkbox
                        id={cellId + '-select'}
                        aria-label={title ? 'Select ' + title : 'Select'}
                        aria-labelledby={title ? undefined : cellId + '-select ' + cellId}
                        checked={checked}
                        onCheckedChange={(value) => toggle([id], value === true)}
                      />
                    </td>
                  ) : null}
                  {columns.map((column, index) => {
                    const cell = column.cell(row)
                    const phone = phonePosition(column, index)
                    const opens = column === primary && (rowHref || onOpen)
                    const value =
                      opens && rowHref ? (
                        <PageLink
                          LinkComponent={LinkComponent}
                          data-slot="table-open"
                          href={safeShellHref(rowHref(row))}
                          aria-label={title ? 'Open ' + title : undefined}
                        >
                          {cell}
                        </PageLink>
                      ) : opens && onOpen ? (
                        <button
                          type="button"
                          data-slot="table-open"
                          onClick={() => onOpen(row)}
                          aria-label={title ? 'Open ' + title : undefined}
                        >
                          {cell}
                        </button>
                      ) : (
                        cell
                      )
                    return (
                      <td
                        role="cell"
                        key={column.id}
                        id={
                          selectable && !title && column === primary && !canExpand
                            ? cellId
                            : undefined
                        }
                        data-compact-hidden={hiddenWhenCompact(column)}
                        data-align={column.align}
                        data-phone={phone}
                      >
                        {phone === 'extra' && (
                          <span className="aui-table__extra-label">{column.label}</span>
                        )}
                        {column === primary && canExpand ? (
                          <div className="aui-table__expand">
                            <button
                              type="button"
                              aria-expanded={!!open}
                              aria-labelledby={cellId}
                              onClick={() => toggleDetails(id)}
                            >
                              <ChevronRight aria-hidden="true" size={14} />
                            </button>
                            <div id={cellId}>{value}</div>
                          </div>
                        ) : (
                          value
                        )}
                        {column.detail ? (
                          <div className="aui-table__detail">{column.detail(row)}</div>
                        ) : null}
                      </td>
                    )
                  })}
                  {rowActions ? (
                    <td role="cell" data-phone="actions" data-align="right">
                      <div>{rowActions(row)}</div>
                    </td>
                  ) : null}
                </tr>
                {open &&
                  expansion &&
                  ('rows' in expansion ? (
                    expansion.rows.map((child) => (
                      <tr key={rowId(child)} role="row" data-child="">
                        {selectable && <td role="cell" />}
                        {columns.map((column, index) => (
                          <td
                            role="cell"
                            key={column.id}
                            data-phone={phonePosition(column, index)}
                            data-align={column.align}
                            data-compact-hidden={hiddenWhenCompact(column)}
                          >
                            {phonePosition(column, index) === 'extra' && (
                              <span className="aui-table__extra-label">{column.label}</span>
                            )}
                            {column.cell(child)}
                            {column.detail && (
                              <div className="aui-table__detail">{column.detail(child)}</div>
                            )}
                          </td>
                        ))}
                        {rowActions && <td role="cell" />}
                      </tr>
                    ))
                  ) : (
                    <tr role="row" data-expanded-content="">
                      <td
                        role="cell"
                        data-phone="content"
                        colSpan={columns.length + Number(selectable) + Number(Boolean(rowActions))}
                      >
                        {expansion.content}
                      </td>
                    </tr>
                  ))}
              </Fragment>
            )
          })}
        </tbody>
        {!placeholders && totals && (
          <tfoot role="rowgroup">
            <tr role="row">
              {selectable && <td role="cell" />}
              {columns.map((column) => {
                const value = totals.cells[column.id]
                const isLabel = column === primary
                return (
                  <td
                    role={isLabel ? 'rowheader' : 'cell'}
                    key={column.id}
                    data-total={isLabel ? 'label' : value != null ? 'value' : undefined}
                    data-align={column.align}
                    data-compact-hidden={hiddenWhenCompact(column)}
                  >
                    {isLabel ? (
                      <div>
                        {totals.scope === 'all' ? 'Total for all rows' : 'Total for these rows'}
                      </div>
                    ) : (
                      value != null && <span>{column.label}</span>
                    )}
                    {value != null && <span>{value}</span>}
                  </td>
                )
              })}
              {rowActions && <td role="cell" />}
            </tr>
          </tfoot>
        )}
      </table>
      {!placeholders && (total !== undefined || showMore) ? (
        <div className="aui-table__footer">
          <span role="status">
            {rows.length.toLocaleString('en-US')}
            {total !== undefined ? ' of ' + total.toLocaleString('en-US') : ''}{' '}
            {label.toLowerCase()}
          </span>
          {showMore ? (
            <Button
              size="sm"
              data-slot="table-more"
              disabled={loadingMore}
              onClick={() => load(pageIds, showMore)}
            >
              {loadingMore ? 'Loading…' : 'Show more'}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function EditableCell({
  label,
  value,
  onSave,
  labels = {},
}: {
  readonly label: string
  readonly value: string
  readonly labels?: { edit?: string; save?: string; cancel?: string; error?: string }
  readonly onSave: (draft: string) => void | Promise<void>
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const errorId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const editing = draft !== null
  const restore = useRef(false)
  const submitting = useRef(false)
  const editLabel = labels.edit ?? 'Edit'
  useLayoutEffect(
    () => () => {
      const editor = field.current?.parentElement
      if (!editor?.contains(document.activeElement)) return
      const container = editor.closest<HTMLElement>('[data-slot="data-table"]')
      // A successful save can filter this row out, including the last row.
      queueMicrotask(() => {
        if (container?.isConnected && document.activeElement === document.body)
          focusDestination(container.querySelector('table') ?? container, { preventScroll: true })
      })
    },
    []
  )
  useLayoutEffect(() => {
    if (editing) field.current?.focus()
    else if (restore.current) {
      trigger.current?.focus()
      restore.current = false
    }
  }, [editing, error, saving])
  function close() {
    restore.current = true
    setDraft(null)
    setError('')
  }
  async function save() {
    if (submitting.current || draft === null) return
    submitting.current = true
    setSaving(true)
    try {
      await onSave(draft)
      close()
    } catch (reason) {
      setError((reason instanceof Error && reason.message) || (labels.error ?? 'Could not save.'))
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }
  if (!editing)
    return (
      <Button
        type="button"
        size="sm"
        variant="ghost"
        ref={trigger}
        aria-label={editLabel + ' ' + label + (value ? ', ' + value : '')}
        onClick={() => setDraft(value)}
      >
        {value || editLabel}
      </Button>
    )
  return (
    <div className="flex flex-wrap gap-1">
      <Input
        ref={field}
        aria-label={label}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        value={draft}
        readOnly={saving}
        onChange={(event) => {
          setDraft(event.target.value)
          setError('')
        }}
        onKeyDown={(event) => {
          if (
            event.nativeEvent.isComposing ||
            event.nativeEvent.keyCode === 229 ||
            !['Enter', 'Escape'].includes(event.key)
          )
            return
          event.preventDefault()
          event.stopPropagation()
          if (saving) return
          if (event.key === 'Escape') close()
          else void save()
        }}
      />
      {error && (
        <div className="w-full" id={errorId} role="alert">
          {error}
        </div>
      )}
      <Button type="button" size="sm" disabled={saving} onClick={save}>
        {labels.save ?? 'Save'}
      </Button>
      <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={close}>
        {labels.cancel ?? 'Cancel'}
      </Button>
    </div>
  )
}
