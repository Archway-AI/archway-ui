'use client'

import { useId, useRef, useState, type ReactNode } from 'react'
import { Filter, Search, X } from 'lucide-react'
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
