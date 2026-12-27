'use client'

import { DismissableLayer, useComposedRefs } from 'radix-ui/internal'
import { watchButton } from './button-target.js'
import { ActiveToaster, ToastAccess } from './toast-focus.js'
import { PageLink } from './page-link.js'

import type { ArchwayShellLink } from './shell.js'
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import {
  Checkbox as RadixCheckbox,
  Dialog as RadixDialog,
  Portal,
  Label as RadixLabel,
  Popover as RadixPopover,
  ScrollArea as RadixScrollArea,
  Select as RadixSelect,
  Separator as RadixSeparator,
  Switch as RadixSwitch,
  Tabs as RadixTabs,
  Tooltip as RadixTooltip,
} from 'radix-ui'
import { Check, ChevronDown, Minus, X } from 'lucide-react'
import { isSafeNavigationHref } from './helpers.js'
import { AssistantBadge } from './brand.js'
import { cn } from './tokens.js'

export { AssistantBadge, type AssistantBadgeProps } from './brand.js'
export {
  type SidePanelProps,
  SidePanel,
  type LonePageProps,
  LonePage,
  type DisclosureProps,
  Disclosure,
} from './page.js'
export {
  type SettingRowProps,
  SettingRow,
  Textarea,
  type RadioGroupProps,
  RadioGroup,
  type UnsavedChangesHandle,
  type UnsavedChangesProps,
  UnsavedChanges,
  CodeBlock,
  type SecretOnceProps,
  SecretOnce,
} from './forms.js'
export {
  type RangePlotProps,
  RangePlot,
  type DevicePreviewProps,
  DevicePreview,
  type Fact,
  type FactsProps,
  Facts,
  type HistoryItem,
  type HistoryProps,
  History,
  type StepsProps,
  Steps,
  type ChartPoint,
  type ChartReading,
  type ChartProps,
  Chart,
} from './display.js'
export { type DataTableColumn, type DataTableProps, DataTable, EditableCell } from './data-table.js'
export {
  type ReorderableListProps,
  ReorderableList,
  type AppliedFilter,
  type ListControlsProps,
  ListControls,
  type TablePaginationProps,
  TablePagination,
} from './list.js'

export type ButtonVariant = 'primary' | 'ink' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const buttonVariant: Record<ButtonVariant, string> = {
  primary: 'bg-ds-brand text-ds-on-brand border-transparent hover:bg-ds-brand-hover',
  ink: 'bg-ds-foreground text-ds-on-ink border-transparent hover:bg-ds-ink-hover',
  secondary: 'bg-ds-card text-ds-foreground border-(--ds-edge) hover:bg-ds-hover',
  ghost:
    'bg-transparent text-ds-muted border-transparent hover:bg-ds-hover hover:text-ds-foreground',
  danger: 'bg-ds-danger text-ds-on-ink border-transparent hover:opacity-95',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  const sizeClass: Record<ButtonSize, string> = {
    sm: 'px-3',
    md: 'px-[0.9375rem]',
  }
  return (
    <button
      data-slot="button"
      data-variant={variant}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-ds-sm border h-8 text-[0.8125rem] leading-[1.125rem] font-medium max-w-full min-h-min min-w-min wrap-break-word transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:pointer-events-none disabled:opacity-50',
        buttonVariant[variant],
        sizeClass[size],
        className
      )}
      {...props}
      ref={useComposedRefs(props.ref, watchButton)}
    />
  )
}

export type BadgeTone =
  'neutral' | 'accent' | 'idle' | 'ok' | 'warn' | 'err' | 'bad' | 'info' | 'agent'

/**
 * Use `neutral` and `accent` for tags. State tones pair a dot or the assistant badge with words.
 * Only `err` colors its words.
 */
export function Badge({
  tone = 'neutral',
  children,
  className,
  ...props
}: ComponentProps<'span'> & { tone?: BadgeTone }) {
  const state = 'before:size-1.5 before:shrink-0 before:rounded-full'
  const toneClass: Record<BadgeTone, string> = {
    neutral: 'rounded-[0.3125rem] bg-ds-subtle px-1.5 text-ds-muted',
    accent: 'rounded-[0.3125rem] bg-ds-subtle px-1.5 text-ds-foreground',
    idle: `${state} text-ds-muted before:bg-ds-dim`,
    ok: `${state} text-ds-muted before:bg-ds-success`,
    warn: `${state} text-ds-muted before:bg-ds-warning-dot`,
    info: `${state} text-ds-muted before:bg-ds-dim`,
    bad: `${state} text-ds-muted before:bg-ds-danger-dot`,
    err: `${state} text-ds-danger before:bg-ds-danger-dot`,
    agent: 'text-ds-muted',
  }
  return (
    <span
      data-slot="badge"
      data-tone={tone}
      className={cn(
        'inline-flex items-center gap-1.5 py-0.5',
        tone === 'neutral' || tone === 'accent'
          ? 'text-xs font-medium'
          : 'text-[0.8125rem] leading-[1.125rem] font-normal',
        toneClass[tone],
        className
      )}
      {...props}
    >
      {tone === 'agent' && <AssistantBadge size={14} decorative={children != null} />}
      {children}
    </span>
  )
}

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn('rounded-ds-md border border-ds-line bg-ds-card text-ds-foreground', className)}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        'flex flex-col justify-center gap-1 border-b border-ds-line px-4 py-3',
        className
      )}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return (
    <h3
      data-slot="card-title"
      className={cn('m-0 text-sm leading-5 font-medium text-ds-foreground', className)}
      {...props}
    />
  )
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="card-description"
      className={cn('m-0 text-[0.8125rem] leading-[1.125rem] font-normal text-ds-muted', className)}
      {...props}
    />
  )
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('p-4', className)} {...props} />
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center gap-2 border-t border-ds-line px-4 py-3', className)}
      {...props}
    />
  )
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'h-9 w-full rounded-ds-sm border border-ds-line-strong bg-ds-card px-3 text-sm font-normal text-ds-foreground placeholder:text-ds-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
}

export function Label({ className, ...props }: ComponentProps<typeof RadixLabel.Root>) {
  return (
    <RadixLabel.Root
      data-slot="label"
      className={cn(
        'text-[0.8125rem] leading-[1.125rem] font-medium text-ds-foreground',
        className
      )}
      {...props}
    />
  )
}

export function Separator({
  orientation = 'horizontal',
  className,
  ...props
}: ComponentProps<typeof RadixSeparator.Root>) {
  return (
    <RadixSeparator.Root
      data-slot="separator"
      orientation={orientation}
      className={cn(
        'shrink-0 bg-ds-line',
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className
      )}
      {...props}
    />
  )
}

export function Switch({ className, ...props }: ComponentProps<typeof RadixSwitch.Root>) {
  return (
    <RadixSwitch.Root
      data-slot="switch"
      className={cn(
        'inline-flex h-[1.125rem] w-8 shrink-0 cursor-pointer items-center rounded-full bg-ds-line-strong p-0.5 disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground data-[state=checked]:border-transparent data-[state=checked]:bg-ds-accent',
        className
      )}
      {...props}
    >
      <RadixSwitch.Thumb className="block size-3.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-3.5 data-[state=checked]:bg-ds-on-brand" />
    </RadixSwitch.Root>
  )
}

export function Checkbox({ className, ...props }: ComponentProps<typeof RadixCheckbox.Root>) {
  return (
    <RadixCheckbox.Root
      data-slot="checkbox"
      className={cn(
        'group inline-flex size-4 shrink-0 items-center justify-center rounded-[0.25rem] border border-ds-line-strong bg-ds-card text-ds-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:pointer-events-none disabled:opacity-50 data-[state=checked]:border-transparent data-[state=checked]:bg-ds-accent data-[state=indeterminate]:border-transparent data-[state=indeterminate]:bg-ds-accent',
        className
      )}
      {...props}
    >
      <RadixCheckbox.Indicator className="inline-flex items-center justify-center">
        <Check className="size-3 group-data-[state=indeterminate]:hidden" strokeWidth={2.4} />
        <Minus
          data-indicator="indeterminate"
          className="hidden size-3 group-data-[state=indeterminate]:block"
          strokeWidth={2.4}
        />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  )
}

export const Tabs = RadixTabs.Root
export function TabsList({
  variant = 'segmented',
  className,
  ...props
}: ComponentProps<typeof RadixTabs.List> & { variant?: 'segmented' | 'page' }) {
  return (
    <RadixTabs.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(
        variant === 'segmented' &&
          'inline-flex items-center gap-1 rounded-ds-sm bg-ds-surface-strong p-0.5',
        className
      )}
      {...props}
    />
  )
}
export function TabsTrigger({
  count,
  children,
  className,
  ...props
}: ComponentProps<typeof RadixTabs.Trigger> & { count?: number | string }) {
  return (
    <RadixTabs.Trigger
      data-slot="tabs-trigger"
      className={cn(
        'inline-flex h-7 items-center justify-center rounded-[5px] px-2.5 text-[0.8125rem] leading-[1.125rem] font-normal data-[state=active]:font-medium text-ds-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground data-[state=active]:bg-ds-card data-[state=active]:text-ds-foreground data-[state=active]:shadow-xs',
        className
      )}
      {...props}
    >
      {count === undefined ? (
        children
      ) : (
        <>
          {children}
          <span className="aui-tab-count">{count}</span>
        </>
      )}
    </RadixTabs.Trigger>
  )
}
export const TabsContent = RadixTabs.Content

export const Dialog = RadixDialog.Root
export const DialogTrigger = RadixDialog.Trigger
export const DialogClose = RadixDialog.Close
export function DialogContent({
  className,
  children,
  ...props
}: ComponentProps<typeof RadixDialog.Content>) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-ds-foreground/30 backdrop-blur-[2px]"
      />
      <RadixDialog.Content
        data-slot="dialog-content"
        className={cn(
          'fixed top-1/2 left-1/2 z-50 w-[calc(100%-1rem)] max-w-lg max-h-[calc(100dvh-1rem)] overflow-auto wrap-break-word -translate-x-1/2 -translate-y-1/2 rounded-ds-lg border border-ds-line bg-ds-card text-ds-foreground shadow-lg',
          className
        )}
        {...props}
      >
        {children}
        <RadixDialog.Close
          aria-label="Close"
          className="absolute top-4 right-4 rounded-ds-sm p-1 text-ds-muted hover:bg-ds-hover hover:text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground"
        >
          <X className="size-4" />
        </RadixDialog.Close>
        <ToastAccess />
      </RadixDialog.Content>
    </RadixDialog.Portal>
  )
}
export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'aui-dialog-footer flex flex-wrap items-center justify-end gap-2 border-t border-ds-line',
        className
      )}
      {...props}
    />
  )
}
export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-1 pb-3', className)}
      {...props}
    />
  )
}
export function DialogTitle({ className, ...props }: ComponentProps<typeof RadixDialog.Title>) {
  return (
    <RadixDialog.Title
      className={cn('text-lg leading-6 font-semibold text-ds-foreground', className)}
      {...props}
    />
  )
}
export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof RadixDialog.Description>) {
  return <RadixDialog.Description className={cn('text-sm text-ds-muted', className)} {...props} />
}

export const Popover = RadixPopover.Root
export const PopoverTrigger = RadixPopover.Trigger
export function PopoverContent({
  className,
  sideOffset = 6,
  ...props
}: ComponentProps<typeof RadixPopover.Content>) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        data-slot="popover-content"
        sideOffset={sideOffset}
        className={cn(
          'z-50 rounded-ds-md border border-ds-line bg-ds-card p-3 text-ds-foreground shadow-md',
          className
        )}
        {...props}
      />
    </RadixPopover.Portal>
  )
}

export const Select = RadixSelect.Root
export const SelectValue = RadixSelect.Value
export function SelectTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof RadixSelect.Trigger>) {
  return (
    <RadixSelect.Trigger
      data-slot="select-trigger"
      className={cn(
        'inline-flex h-8 min-h-min max-w-full items-center justify-between gap-2 rounded-ds-sm border border-ds-line-strong bg-ds-card px-3 text-[0.8125rem] leading-[1.125rem] font-medium text-ds-foreground data-placeholder:text-ds-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
        className
      )}
      {...props}
    >
      {children}
      <RadixSelect.Icon>
        <ChevronDown className="size-4 text-ds-muted" />
      </RadixSelect.Icon>
    </RadixSelect.Trigger>
  )
}
export function SelectContent({
  className,
  children,
  ...props
}: ComponentProps<typeof RadixSelect.Content>) {
  return (
    <RadixSelect.Portal>
      <RadixSelect.Content
        data-slot="select-content"
        className={cn(
          'z-50 overflow-hidden rounded-ds-md border border-ds-line bg-ds-card text-ds-foreground shadow-md',
          className
        )}
        {...props}
      >
        <RadixSelect.Viewport className="p-1">{children}</RadixSelect.Viewport>
      </RadixSelect.Content>
    </RadixSelect.Portal>
  )
}
export function SelectItem({
  className,
  children,
  ...props
}: ComponentProps<typeof RadixSelect.Item>) {
  return (
    <RadixSelect.Item
      data-slot="select-item"
      className={cn(
        'relative flex cursor-pointer items-center rounded-ds-sm py-1.5 pr-8 pl-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground data-[highlighted]:bg-ds-hover',
        className
      )}
      {...props}
    >
      <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
      <RadixSelect.ItemIndicator className="absolute right-2">
        <Check className="size-3.5 text-ds-accent" />
      </RadixSelect.ItemIndicator>
    </RadixSelect.Item>
  )
}

export const TooltipProvider = RadixTooltip.Provider
export const Tooltip = RadixTooltip.Root
export const TooltipTrigger = RadixTooltip.Trigger
export function TooltipContent({
  className,
  sideOffset = 6,
  ...props
}: ComponentProps<typeof RadixTooltip.Content>) {
  return (
    <RadixTooltip.Portal>
      <RadixTooltip.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          'z-50 rounded-ds-sm bg-ds-foreground px-2.5 py-1 text-xs text-ds-card shadow-sm',
          className
        )}
        {...props}
      />
    </RadixTooltip.Portal>
  )
}

export function ScrollArea({
  className,
  children,
  ...props
}: ComponentProps<typeof RadixScrollArea.Root>) {
  return (
    <RadixScrollArea.Root
      data-slot="scroll-area"
      className={cn('relative overflow-hidden', className)}
      {...props}
    >
      <RadixScrollArea.Viewport className="size-full rounded-[inherit]">
        {children}
      </RadixScrollArea.Viewport>
      <RadixScrollArea.Scrollbar
        orientation="vertical"
        className="flex w-2 touch-none p-0.5 select-none"
      >
        <RadixScrollArea.Thumb className="relative flex-1 rounded-full bg-ds-line-strong/40" />
      </RadixScrollArea.Scrollbar>
    </RadixScrollArea.Root>
  )
}

export interface SelectFieldOption {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
}

export interface SelectFieldProps {
  readonly options: readonly SelectFieldOption[]
  readonly value?: string
  readonly defaultValue?: string
  readonly onValueChange?: (value: string) => void
  readonly placeholder?: string
  readonly disabled?: boolean
  readonly name?: string
  readonly id?: string
  readonly 'aria-label'?: string
  readonly 'aria-describedby'?: string
  readonly className?: string
  readonly triggerClassName?: string
}

export function SelectField({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Choose option...',
  disabled = false,
  name,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': describedBy,
  className,
  triggerClassName,
}: SelectFieldProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const currentValue = value !== undefined ? value : uncontrolledValue
  const selectedLabel = options.find((opt) => opt.value === currentValue)?.label
  const handleValueChange = (nextValue: string) => {
    if (value === undefined) {
      setUncontrolledValue(nextValue)
    }
    onValueChange?.(nextValue)
  }
  return (
    <div data-slot="select-field" className={cn('inline-flex w-full', className)}>
      <Select
        value={value}
        defaultValue={defaultValue}
        onValueChange={handleValueChange}
        disabled={disabled}
        name={name}
      >
        <SelectTrigger
          id={id}
          aria-label={ariaLabel}
          aria-describedby={describedBy}
          className={cn(
            'h-9 w-full text-sm leading-5 font-normal disabled:pointer-events-none disabled:opacity-50',
            triggerClassName
          )}
        >
          <SelectValue placeholder={placeholder}>{selectedLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export type ToastTone = 'ink' | 'ok' | 'warn' | 'err'

export interface ToastProps extends Omit<ComponentProps<'div'>, 'title'> {
  readonly tone?: ToastTone
  readonly title: ReactNode
  readonly description?: ReactNode
  readonly actionLabel?: string
  readonly onAction?: () => void
  readonly onDismiss?: () => void
}

export type ToastMessage = Pick<ToastProps, 'title' | 'description' | 'tone'> & {
  /** Milliseconds before dismissal. Zero leaves the message until dismissed. */
  durationMs?: number
} & ({ actionLabel: string; onAction: () => void } | { actionLabel?: never; onAction?: never })

const ToastContext = createContext<((message: ToastMessage) => void) | null>(null)

export function useToast() {
  const show = useContext(ToastContext)
  if (!show) throw new Error('Wrap the app in ToastProvider before using useToast.')
  return show
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toaster, setToaster] = useState<HTMLDivElement | null>(null)
  const [notice, setNotice] = useState<{ id: number; message?: ToastMessage }>({ id: 0 })
  const origin = useRef<HTMLElement | null>(null)
  const show = useCallback((message: ToastMessage) => {
    const active = document.activeElement
    if (active instanceof HTMLElement && !active.closest('.aui-toaster')) origin.current = active
    setNotice(({ id }) => ({ id: id + 1, message }))
  }, [])
  const returnFocus = useCallback(() => {
    const modal = document.querySelector<HTMLElement>('[data-state="open"][role="dialog"]')
    const target = modal && !modal.contains(origin.current) ? modal : origin.current
    if (target?.isConnected) target.focus({ preventScroll: true })
    if (modal && !modal.contains(document.activeElement)) modal.focus({ preventScroll: true })
  }, [])
  const dismiss = useCallback(() => {
    if (toaster?.contains(document.activeElement)) returnFocus()
    setNotice(({ id }) => ({ id }))
  }, [toaster, returnFocus])
  return (
    <ToastContext.Provider value={show}>
      <ActiveToaster.Provider value={{ node: toaster, active: !!notice.message }}>
        {children}
      </ActiveToaster.Provider>
      <Portal.Root asChild>
        <DismissableLayer.Branch
          ref={setToaster}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="aui-toaster"
        >
          {notice.message && (
            <TimedToast
              id={notice.id}
              message={notice.message}
              dismiss={dismiss}
              returnFocus={returnFocus}
            />
          )}
        </DismissableLayer.Branch>
      </Portal.Root>
    </ToastContext.Provider>
  )
}

function TimedToast({
  id,
  message,
  dismiss,
  returnFocus,
}: {
  id: number
  message: ToastMessage
  dismiss: () => void
  returnFocus: () => void
}) {
  const { durationMs = 4000, onAction, ...content } = message
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const acted = useRef<number | null>(null)
  useEffect(() => {
    // A focused action that a new message removes sends no blur event, so ask the page.
    const hasFocus = () => !!document.activeElement?.closest('.aui-toaster')
    if (hovered || (focused && hasFocus()) || durationMs <= 0) return
    const timer = setTimeout(() => {
      if (!hasFocus()) dismiss()
    }, durationMs)
    return () => clearTimeout(timer)
  }, [id, hovered, focused, durationMs, dismiss])
  return (
    <Toast
      {...content}
      title={<span key={id}>{content.title}</span>}
      role="presentation"
      aria-live={undefined}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
      onDismiss={dismiss}
      onAction={() => {
        if (acted.current === id) return
        acted.current = id
        dismiss()
        onAction?.()
      }}
      onKeyDown={(event) => {
        // A modal handles Escape during capture. Let it close without dismissing the toast.
        if (event.defaultPrevented) return
        if (event.key === 'Escape') {
          event.stopPropagation()
          dismiss()
        }
        if (event.key === 'Tab' && document.querySelector('[data-state="open"][role="dialog"]')) {
          const buttons = event.currentTarget.querySelectorAll('button')
          if (event.target === buttons[event.shiftKey ? 0 : buttons.length - 1]) {
            event.preventDefault()
            returnFocus()
          }
        }
      }}
    />
  )
}

export function Toast({
  tone = 'ink',
  title,
  description,
  actionLabel,
  onAction,
  onDismiss,
  className,
  ...props
}: ToastProps) {
  const toneClass: Record<
    ToastTone,
    { container: string; dot: string; sub: string; action: string; focus: string }
  > = {
    ink: {
      container: 'border-ds-foreground bg-ds-foreground text-ds-card',
      dot: 'bg-ds-card',
      sub: 'text-ds-card/75',
      action: 'bg-ds-card/12 text-ds-card hover:bg-ds-card/20',
      focus: 'focus-visible:outline-ds-card',
    },
    ok: {
      container: 'border-ds-line bg-ds-card text-ds-foreground',
      dot: 'bg-ds-success',
      sub: 'text-ds-muted',
      action: 'bg-ds-success-soft text-ds-success hover:opacity-90',
      focus: 'focus-visible:outline-ds-foreground',
    },
    warn: {
      container: 'border-ds-line bg-ds-card text-ds-foreground',
      dot: 'bg-ds-warning-dot',
      sub: 'text-ds-muted',
      action: 'bg-ds-warning-soft text-ds-warning hover:opacity-90',
      focus: 'focus-visible:outline-ds-foreground',
    },
    err: {
      container: 'border-ds-line bg-ds-card text-ds-foreground',
      dot: 'bg-ds-danger-dot',
      sub: 'text-ds-muted',
      action: 'bg-ds-danger-soft text-ds-danger hover:opacity-90',
      focus: 'focus-visible:outline-ds-foreground',
    },
  }
  const palette = toneClass[tone]
  const isError = tone === 'err'

  return (
    <div
      data-slot="toast"
      data-tone={tone}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={cn(
        'flex min-h-11 w-full max-w-80 flex-wrap items-center gap-2 rounded-ds-md border px-4 py-2 shadow-lg [overflow-wrap:anywhere]',
        palette.container,
        className
      )}
      {...props}
    >
      {tone === 'ink' && !description ? (
        <Check aria-hidden="true" className="size-4 shrink-0" />
      ) : (
        <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', palette.dot)} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="text-sm leading-5 font-medium">{title}</div>
        {description ? (
          <div className={cn('text-[0.8125rem] leading-[1.125rem]', palette.sub)}>
            {description}
          </div>
        ) : null}
      </div>
      {actionLabel ? (
        <button
          type="button"
          onClick={onAction}
          className={cn(
            'shrink-0 min-h-8 rounded-ds-sm px-2.5 py-1 text-[0.8125rem] leading-[1.125rem] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
            palette.action,
            palette.focus
          )}
        >
          {actionLabel}
        </button>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className={cn(
            'shrink-0 rounded-ds-sm p-1 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2',
            palette.sub,
            palette.focus
          )}
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  )
}

export interface EmptyStateProps extends Omit<ComponentProps<'div'>, 'title'> {
  readonly LinkComponent?: ArchwayShellLink
  readonly eyebrow?: string
  readonly title: ReactNode
  readonly description?: ReactNode
  readonly icon?: ReactNode
  readonly primaryLabel?: string
  readonly onPrimary?: () => void
  readonly primaryHref?: string
  readonly secondaryLabel?: string
  readonly onSecondary?: () => void
  readonly secondaryHref?: string
}

function renderAction(
  label: string,
  variant: ButtonVariant,
  href: string | undefined,
  onClick: (() => void) | undefined,
  LinkComponent?: ArchwayShellLink
) {
  if (href && isSafeNavigationHref(href)) {
    return (
      <PageLink
        LinkComponent={LinkComponent}
        href={href}
        className={cn(
          'inline-flex h-8 items-center justify-center rounded-ds-sm border px-3 text-[0.8125rem] leading-[1.125rem] font-medium whitespace-nowrap no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
          buttonVariant[variant]
        )}
      >
        {label}
      </PageLink>
    )
  }
  return (
    <Button variant={variant} size="sm" onClick={onClick}>
      {label}
    </Button>
  )
}

export function EmptyState({
  LinkComponent,
  eyebrow,
  title,
  description,
  icon,
  primaryLabel,
  onPrimary,
  primaryHref,
  secondaryLabel,
  onSecondary,
  secondaryHref,
  children,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center gap-1.5 px-4 py-[5.5rem] text-center [overflow-wrap:anywhere]',
        className
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="flex size-10 items-center justify-center rounded-ds-sm bg-ds-subtle text-ds-foreground [&_svg]:size-3.5"
      >
        {icon ?? <Check className="size-4" strokeWidth={2} />}
      </div>
      {eyebrow ? <div className="text-[0.6875rem] text-ds-dim">{eyebrow}</div> : null}
      <div className="mt-2 text-[0.9375rem] leading-5 font-semibold text-ds-foreground">
        {title}
      </div>
      {description ? (
        <p className="max-w-[26.5rem] text-[0.8125rem] leading-[1.125rem] text-ds-muted">
          {description}
        </p>
      ) : null}
      {children}
      {primaryLabel || secondaryLabel ? (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1.5">
          {primaryLabel
            ? renderAction(primaryLabel, 'primary', primaryHref, onPrimary, LinkComponent)
            : null}
          {secondaryLabel
            ? renderAction(secondaryLabel, 'secondary', secondaryHref, onSecondary, LinkComponent)
            : null}
        </div>
      ) : null}
    </div>
  )
}

export type KpiCardDeltaTone = 'ok' | 'warn' | 'err' | 'neutral'

export interface KpiCardProps extends ComponentProps<'div'> {
  readonly label: string
  readonly value: string | number | null | undefined
  readonly unavailable?: boolean
  readonly delta?: string
  readonly deltaTone?: KpiCardDeltaTone
  readonly caption?: string
}

export function KpiCard({
  label,
  value,
  unavailable = false,
  delta,
  deltaTone = 'ok',
  caption,
  className,
  ...props
}: KpiCardProps) {
  const isUnavailable = unavailable || value === null || value === undefined || value === ''
  return (
    <div
      data-slot="kpi-card"
      data-unavailable={isUnavailable ? 'true' : undefined}
      className={cn(
        'flex flex-col gap-2.5 rounded-ds-md border border-ds-line bg-ds-card px-5 py-[1.125rem] text-ds-foreground',
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[0.8125rem] leading-[1.125rem] font-normal text-ds-muted">
          {label}
        </span>
        {delta ? (
          <Badge tone={deltaTone} className="aui-num shrink-0">
            {delta}
          </Badge>
        ) : null}
      </div>
      <div className="aui-num text-2xl leading-[1.875rem] font-semibold tracking-tight text-ds-foreground">
        {isUnavailable ? (
          <>
            <span aria-hidden="true">-</span>
            <span className="sr-only">Unavailable</span>
          </>
        ) : (
          value
        )}
      </div>
      {caption ? <div className="aui-num text-xs text-ds-dim">{caption}</div> : null}
    </div>
  )
}

export interface MetricStripItem {
  readonly label: string
  /** Leave it out, or pass null, when the number could not be read. The strip then says so. */
  readonly value?: string | number | null | undefined
  readonly delta?: string | undefined
  readonly deltaTone?: KpiCardDeltaTone | undefined
  readonly caption?: ReactNode
}

export interface MetricStripProps extends Omit<ComponentProps<'dl'>, 'children'> {
  /** Names the group for screen readers, such as "Last 30 days". */
  readonly label: string
  readonly items: readonly MetricStripItem[]
}

const METRIC_DELTA: Record<KpiCardDeltaTone, string> = {
  ok: 'text-ds-success',
  warn: 'text-ds-warning',
  err: 'text-ds-danger',
  neutral: 'text-ds-muted',
}

/** Key numbers in one frame with thin lines between them. Use it in place of a row of cards. */
export function MetricStrip({ label, items, className, ...props }: MetricStripProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="overflow-hidden rounded-ds-md border border-ds-line bg-ds-card"
    >
      {/* Each cell draws its own top and left line. The offset hides the outer ones. */}
      <dl
        data-slot="metric-strip"
        className={cn(
          '-mt-px -ml-px grid grid-cols-[repeat(auto-fit,minmax(min(100%,11.5rem),1fr))]',
          className
        )}
        {...props}
      >
        {items.map((item) => {
          const missing = item.value === null || item.value === undefined || item.value === ''
          return (
            <div
              key={item.label}
              className="flex min-w-0 flex-col gap-1 border-t border-l border-ds-line px-5 py-4"
            >
              <dt className="text-[0.8125rem] leading-[1.125rem] font-normal text-ds-muted">
                {item.label}
              </dt>
              <dd className="flex flex-wrap items-baseline gap-x-2">
                <span className="aui-num text-2xl leading-[1.875rem] font-semibold tracking-tight text-ds-foreground">
                  {missing ? (
                    <>
                      <span aria-hidden="true">-</span>
                      <span className="sr-only">Unavailable</span>
                    </>
                  ) : (
                    item.value
                  )}
                </span>
                {item.delta ? (
                  <span
                    className={cn(
                      'aui-num text-xs font-medium',
                      METRIC_DELTA[item.deltaTone ?? 'neutral']
                    )}
                  >
                    {item.delta}
                  </span>
                ) : null}
              </dd>
              {item.caption ? <dd className="text-xs text-ds-muted">{item.caption}</dd> : null}
            </div>
          )
        })}
      </dl>
    </div>
  )
}

export interface FilterChipsOption<Value extends string = string> {
  readonly value: Value
  readonly label: ReactNode
  readonly count?: number | string | undefined
}

export interface FilterChipsProps<Value extends string = string> extends Omit<
  ComponentProps<'div'>,
  'onChange' | 'children'
> {
  /** Names the group for screen readers, such as "Status". */
  readonly label: string
  readonly options: readonly FilterChipsOption<Value>[]
  readonly value: Value
  readonly onValueChange: (value: Value) => void
}

/** Picks one filter for a list. The chosen one is grey, so the page's main button stays the only filled one. */
export function FilterChips<Value extends string = string>({
  label,
  options,
  value,
  onValueChange,
  className,
  ...props
}: FilterChipsProps<Value>) {
  return (
    <div
      data-slot="filter-chips"
      role="group"
      aria-label={label}
      className={cn('flex flex-wrap items-center gap-1', className)}
      {...props}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onValueChange(option.value)}
          className="inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-ds-sm px-2.5 text-[0.8125rem] leading-[1.125rem] font-normal aria-pressed:font-medium [overflow-wrap:anywhere] text-ds-muted transition-colors hover:bg-ds-hover hover:text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground aria-pressed:bg-(--ds-selected) aria-pressed:text-ds-foreground"
        >
          {option.label}
          {option.count === undefined ? null : (
            <span className="aui-num font-normal text-ds-muted">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

export interface NavItemProps {
  readonly LinkComponent?: ArchwayShellLink
  readonly label: string
  readonly href?: string
  readonly active?: boolean
  readonly count?: number | string
  readonly icon?: ReactNode
  readonly onClick?: () => void
  readonly className?: string
}

export function NavItem({
  LinkComponent,
  label,
  href,
  active = false,
  count,
  icon,
  onClick,
  className,
}: NavItemProps) {
  const hasCount = count !== undefined && count !== ''
  const sharedClass = cn(
    'aui-shell__nav-item w-full cursor-pointer border-0 bg-transparent text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
    className
  )
  const inner = (
    <>
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hasCount ? <span className="aui-num shrink-0 text-xs text-ds-muted">{count}</span> : null}
    </>
  )

  if (href && isSafeNavigationHref(href)) {
    return (
      <PageLink
        LinkComponent={LinkComponent}
        data-slot="nav-item"
        data-active={active ? 'true' : undefined}
        aria-current={active ? 'page' : undefined}
        href={href}
        onClick={onClick}
        className={sharedClass}
      >
        {inner}
      </PageLink>
    )
  }

  return (
    <button
      type="button"
      data-slot="nav-item"
      data-active={active ? 'true' : undefined}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={sharedClass}
    >
      {inner}
    </button>
  )
}
