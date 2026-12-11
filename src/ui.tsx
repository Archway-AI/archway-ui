'use client'

import type { ComponentProps } from 'react'
import {
  Checkbox as RadixCheckbox,
  Dialog as RadixDialog,
  Label as RadixLabel,
  Popover as RadixPopover,
  ScrollArea as RadixScrollArea,
  Select as RadixSelect,
  Separator as RadixSeparator,
  Switch as RadixSwitch,
  Tabs as RadixTabs,
  Tooltip as RadixTooltip,
} from 'radix-ui'
import { Check, ChevronDown, X } from 'lucide-react'
import { cn } from './tokens.js'

export type ButtonVariant = 'primary' | 'ink' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  const variantClass: Record<ButtonVariant, string> = {
    primary: 'bg-ds-accent text-ds-on-brand border-transparent hover:opacity-95',
    ink: 'bg-ds-foreground text-ds-card border-transparent hover:opacity-92',
    secondary: 'bg-ds-card text-ds-foreground border-ds-line-strong hover:bg-ds-hover',
    ghost:
      'bg-transparent text-ds-muted border-transparent hover:bg-ds-hover hover:text-ds-foreground',
    danger: 'bg-ds-danger text-ds-on-brand border-transparent hover:opacity-95',
  }
  const sizeClass: Record<ButtonSize, string> = {
    sm: 'h-[1.9375rem] px-3 text-[0.8125rem]',
    md: 'h-9 px-[0.9375rem] text-[0.84375rem]',
  }
  return (
    <button
      data-slot="button"
      data-variant={variant}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-ds-sm border font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:pointer-events-none disabled:opacity-50',
        variantClass[variant],
        sizeClass[size],
        className
      )}
      {...props}
    />
  )
}

export type BadgeTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'err' | 'agent'

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: ComponentProps<'span'> & { tone?: BadgeTone }) {
  const toneClass: Record<BadgeTone, string> = {
    neutral: 'bg-ds-subtle text-ds-muted border-ds-line',
    accent: 'bg-ds-accent-soft text-ds-accent border-ds-line',
    ok: 'bg-ds-success-soft text-ds-success border-ds-line',
    warn: 'bg-ds-warning-soft text-ds-warning border-ds-line',
    err: 'bg-ds-danger-soft text-ds-danger border-ds-line',
    agent: 'bg-ds-info-soft text-ds-info border-ds-line',
  }
  return (
    <span
      data-slot="badge"
      data-tone={tone}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        toneClass[tone],
        className
      )}
      {...props}
    />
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
      className={cn('flex flex-col gap-1.5 p-6 pb-3', className)}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return (
    <h3
      data-slot="card-title"
      className={cn('text-base font-semibold tracking-tight text-ds-foreground', className)}
      {...props}
    />
  )
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="card-description"
      className={cn('text-[0.84375rem] text-ds-muted', className)}
      {...props}
    />
  )
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('px-6 pb-6', className)} {...props} />
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center gap-2 border-t border-ds-line px-6 py-4', className)}
      {...props}
    />
  )
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'h-9 w-full rounded-ds-sm border border-ds-line-strong bg-ds-card px-3 text-sm text-ds-foreground placeholder:text-ds-dim focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ds-foreground disabled:opacity-50',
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
      className={cn('text-[0.8125rem] font-medium text-ds-foreground', className)}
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
        'inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-ds-line-strong bg-ds-subtle p-0.5 transition-colors data-[state=checked]:border-transparent data-[state=checked]:bg-ds-accent',
        className
      )}
      {...props}
    >
      <RadixSwitch.Thumb className="block size-4 rounded-full bg-ds-card shadow-sm transition-transform data-[state=checked]:translate-x-4" />
    </RadixSwitch.Root>
  )
}

export function Checkbox({ className, ...props }: ComponentProps<typeof RadixCheckbox.Root>) {
  return (
    <RadixCheckbox.Root
      data-slot="checkbox"
      className={cn(
        'inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-ds-line-strong bg-ds-card text-ds-on-brand data-[state=checked]:border-transparent data-[state=checked]:bg-ds-accent',
        className
      )}
      {...props}
    >
      <RadixCheckbox.Indicator>
        <Check className="size-3" strokeWidth={2.4} />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  )
}

export const Tabs = RadixTabs.Root
export function TabsList({ className, ...props }: ComponentProps<typeof RadixTabs.List>) {
  return (
    <RadixTabs.List
      data-slot="tabs-list"
      className={cn(
        'inline-flex items-center gap-1 rounded-ds-sm border border-ds-line bg-ds-rail p-1',
        className
      )}
      {...props}
    />
  )
}
export function TabsTrigger({ className, ...props }: ComponentProps<typeof RadixTabs.Trigger>) {
  return (
    <RadixTabs.Trigger
      data-slot="tabs-trigger"
      className={cn(
        'inline-flex h-7 items-center justify-center rounded-[5px] px-2.5 text-[0.78125rem] font-medium text-ds-muted data-[state=active]:bg-ds-card data-[state=active]:text-ds-foreground data-[state=active]:shadow-xs',
        className
      )}
      {...props}
    />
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
      <RadixDialog.Overlay className="fixed inset-0 z-50 bg-ds-foreground/30 backdrop-blur-[2px]" />
      <RadixDialog.Content
        data-slot="dialog-content"
        className={cn(
          'fixed top-1/2 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-ds-lg border border-ds-line bg-ds-card p-6 text-ds-foreground shadow-lg',
          className
        )}
        {...props}
      >
        {children}
        <RadixDialog.Close
          aria-label="Close"
          className="absolute top-4 right-4 rounded-ds-sm p-1 text-ds-muted hover:bg-ds-hover hover:text-ds-foreground"
        >
          <X className="size-4" />
        </RadixDialog.Close>
      </RadixDialog.Content>
    </RadixDialog.Portal>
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
      className={cn('text-lg font-semibold text-ds-foreground', className)}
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
        'inline-flex h-9 items-center justify-between gap-2 rounded-ds-sm border border-ds-line-strong bg-ds-card px-3 text-sm text-ds-foreground',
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
          'z-50 overflow-hidden rounded-ds-md border border-ds-line bg-ds-card p-1 text-ds-foreground shadow-md',
          className
        )}
        {...props}
      >
        <RadixSelect.Viewport>{children}</RadixSelect.Viewport>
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
        'relative flex cursor-pointer items-center rounded-ds-sm py-1.5 pr-8 pl-2.5 text-sm outline-none data-[highlighted]:bg-ds-hover',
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
