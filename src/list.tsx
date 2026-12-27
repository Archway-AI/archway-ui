'use client'

import { useLayoutEffect, useId, useRef, useState, type ReactNode } from 'react'
import { GripVertical, Filter, Search, X } from 'lucide-react'
import { Button, Input, SelectField } from './ui.js'
import { SidePanel } from './page.js'
import { describePageRange, hasNextPage, hasPreviousPage, type PageWindow } from './helpers.js'

export interface AppliedFilter {
  readonly id: string
  readonly label: string
  readonly onRemove: () => void
}

export interface ListControlsProps {
  readonly children?: ReactNode
  readonly label: string
  readonly placeholder?: string
  readonly query: string
  readonly onSearch: (value: string) => void
  readonly filters?: ReactNode
  readonly appliedFilters?: readonly AppliedFilter[]
}

export function ListControls({
  children,
  label,
  placeholder,
  query,
  onSearch,
  filters,
  appliedFilters,
}: ListControlsProps) {
  const [open, setOpen] = useState(false)
  const filterButton = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  return (
    <div
      className="flex min-w-0 flex-wrap items-center justify-between gap-3"
      data-slot="list-controls"
    >
      {children}
      <div className="ml-auto flex min-w-0 flex-1 basis-64 items-center gap-2 sm:max-w-96">
        <label className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ds-dim"
            aria-hidden="true"
          />
          <Input
            ref={search}
            type="search"
            aria-label={label}
            className="w-full pl-9"
            placeholder={placeholder}
            value={query}
            onChange={(event) => onSearch(event.currentTarget.value)}
          />
        </label>
        {filters != null && (
          <Button
            size="sm"
            ref={filterButton}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Filter className="size-3.5" aria-hidden="true" />
            Filter
          </Button>
        )}
      </div>
      {appliedFilters?.length ? (
        <div role="group" aria-label="Applied filters" className="flex w-full flex-wrap gap-2">
          {appliedFilters.map((filter) => (
            <Button
              key={filter.id}
              size="sm"
              aria-label={`Remove ${filter.label}`}
              onClick={({ currentTarget }) => {
                const sibling =
                  currentTarget.nextElementSibling ?? currentTarget.previousElementSibling
                const target =
                  sibling instanceof HTMLElement
                    ? sibling
                    : (filterButton.current ?? search.current)
                target?.focus()
                filter.onRemove()
              }}
            >
              {filter.label}
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          ))}
        </div>
      ) : null}
      {open && filters != null && (
        <SidePanel
          title="Filter"
          onClose={() => setOpen(false)}
          footer={<Button onClick={() => setOpen(false)}>Done</Button>}
        >
          {filters}
        </SidePanel>
      )}
    </div>
  )
}

export interface TablePaginationProps extends PageWindow {
  readonly pageSize: number
  readonly pageSizes?: readonly number[]
  readonly loading?: boolean
  readonly onOffsetChange: (offset: number) => void
  readonly onPageSizeChange?: (size: number) => void
}

/** Offsets are zero-based. The app owns the request, page data and size limits. */
export function TablePagination({
  offset,
  rowCount,
  total,
  pageSize,
  pageSizes,
  loading = false,
  onOffsetChange,
  onPageSizeChange,
}: TablePaginationProps) {
  const id = useId()
  const page = { offset, rowCount, total }
  return (
    <nav
      aria-label="Pagination"
      className="flex min-w-0 flex-wrap items-center justify-between gap-3 text-xs text-ds-muted"
    >
      <span className="aui-num" aria-live="polite">
        {describePageRange(page)}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        {onPageSizeChange && pageSizes?.length ? (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={id}>Rows per page</label>
            <SelectField
              id={id}
              className="w-20"
              value={String(pageSize)}
              onValueChange={(value) => onPageSizeChange(Number(value))}
              options={pageSizes.map((size) => ({ label: String(size), value: String(size) }))}
            />
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            disabled={loading || !hasPreviousPage(offset)}
            onClick={() => onOffsetChange(Math.max(0, offset - pageSize))}
          >
            Previous
          </Button>
          <Button
            size="sm"
            disabled={loading || !hasNextPage(page)}
            onClick={() => onOffsetChange(offset + pageSize)}
          >
            Next
          </Button>
        </div>
      </div>
    </nav>
  )
}

export interface ReorderableListProps<Item> {
  readonly label: string
  readonly items: readonly Item[]
  readonly getId: (item: Item) => string
  readonly getLabel: (item: Item) => string
  readonly renderItem?: (item: Item) => ReactNode
  readonly onReorder: (items: Item[]) => void
}

export function ReorderableList<Item>({
  label,
  items,
  getId,
  getLabel,
  renderItem,
  onReorder,
}: ReorderableListProps<Item>) {
  const list = useRef<HTMLOListElement>(null)
  const [drag, setDrag] = useState<{ id: string; over: number } | null>(null)
  const [announcement, announce] = useState('')
  const pending = useRef<{ id: string; from: number; to: number; focus: HTMLElement } | null>(null)

  useLayoutEffect(() => {
    const move = pending.current
    if (!move) return
    // Inline callbacks can change while the app is still saving the old order.
    const original = items[move.from]
    if (original !== undefined && getId(original) === move.id) return
    pending.current = null
    const item = items[move.to]
    if (item === undefined || getId(item) !== move.id) return
    const doc = move.focus.ownerDocument
    if (doc.activeElement === doc.body) move.focus.focus()
    announce(`${getLabel(item)} moved to position ${move.to + 1} of ${items.length}.`)
  }, [items, getId, getLabel])

  function move(from: number, to: number, focus: HTMLElement) {
    if (from === to || to < 0 || to >= items.length) return
    const ordered = [...items]
    const [item] = ordered.splice(from, 1)
    if (item === undefined) return
    ordered.splice(to, 0, item)
    pending.current = { id: getId(item), from, to, focus }
    onReorder(ordered)
  }

  function target(x: number, y: number) {
    const row = document.elementFromPoint(x, y)?.closest('[data-reorder-row]')
    if (!list.current || !row || row.parentElement !== list.current) return -1
    return Array.from(list.current.children).indexOf(row)
  }

  return (
    <>
      <ol ref={list} data-slot="reorderable-list" aria-label={label}>
        {items.map((item, index) => {
          const name = getLabel(item)
          const id = getId(item)
          return (
            <li
              key={id}
              tabIndex={-1}
              data-reorder-row=""
              aria-label={name}
              className="flex flex-wrap items-center gap-2 border-b border-ds-line py-2 focus-visible:outline-2"
              data-drop={drag?.over === index && drag.id !== id ? 'true' : undefined}
            >
              <span
                aria-hidden="true"
                data-slot="drag-handle"
                className="inline-flex size-11 touch-none cursor-grab items-center justify-center text-ds-muted select-none active:cursor-grabbing"
                onPointerDown={(event) => {
                  if (!event.isPrimary || event.button !== 0) return
                  event.currentTarget.setPointerCapture(event.pointerId)
                  setDrag({ id, over: index })
                }}
                onPointerMove={(event) => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
                  const over = target(event.clientX, event.clientY)
                  if (over !== drag?.over) setDrag({ id, over })
                }}
                onPointerUp={(event) => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
                  setDrag(null)
                  move(
                    index,
                    target(event.clientX, event.clientY),
                    event.currentTarget.parentElement!
                  )
                }}
                onLostPointerCapture={() => setDrag(null)}
              >
                <GripVertical size={16} />
              </span>
              <div className="min-w-0 flex-1 basis-32 wrap-anywhere">
                {renderItem ? renderItem(item) : name}
              </div>
              <div className="ml-auto flex flex-wrap gap-2">
                <Button
                  size="sm"
                  aria-label={`Move ${name} up`}
                  aria-disabled={index === 0}
                  onClick={(event) => move(index, index - 1, event.currentTarget)}
                >
                  Move up
                </Button>
                <Button
                  size="sm"
                  aria-label={`Move ${name} down`}
                  aria-disabled={index === items.length - 1}
                  onClick={(event) => move(index, index + 1, event.currentTarget)}
                >
                  Move down
                </Button>
              </div>
            </li>
          )
        })}
      </ol>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </>
  )
}
