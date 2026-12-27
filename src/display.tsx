'use client'

import {
  useRef,
  useLayoutEffect,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Check } from 'lucide-react'
import { cn } from './tokens.js'
import { FilterChips, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui.js'

export interface Fact {
  readonly label: string
  readonly value: ReactNode
}

export interface FactsProps extends Omit<ComponentProps<'dl'>, 'children'> {
  readonly items: readonly Fact[]
}

export function Facts({ items, className, ...props }: FactsProps) {
  return (
    <dl
      data-slot="facts"
      className={cn(
        '@container py-2 text-[0.8125rem] leading-[1.125rem] font-normal wrap-anywhere',
        className
      )}
      {...props}
    >
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex flex-col gap-x-3 px-4 py-1.5 @min-[15rem]:flex-row @min-[15rem]:items-center @min-[15rem]:justify-between"
        >
          <dt className="text-ds-muted">{label}</dt>
          <dd className="aui-num text-sm leading-5 text-ds-foreground @min-[15rem]:text-end">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export interface HistoryItem {
  readonly event: string
  readonly who?: string
  readonly when: string
  /** Machine-readable date or timestamp for the time element. */
  readonly dateTime?: string
}

export interface HistoryProps extends Omit<ComponentProps<'ol'>, 'children'> {
  /** Pass events newest first. */
  readonly items: readonly HistoryItem[]
}

export function History({ items, className, ...props }: HistoryProps) {
  return (
    <ol
      data-slot="history"
      role="list"
      className={cn(
        '@container py-1.5 text-[0.8125rem] leading-[1.125rem] wrap-anywhere',
        className
      )}
      {...props}
    >
      {items.map(({ event, who, when, dateTime }, index) => (
        <li
          key={index}
          className="grid grid-cols-[auto_1fr] items-center gap-x-3 px-4 py-[0.5625rem] @min-[22rem]:grid-cols-[auto_1fr_auto]"
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-ds-line-strong" />
          <div>
            <div className="text-sm leading-5 text-ds-foreground">{event}</div>
            {who && <div className="text-ds-muted">{who}</div>}
          </div>
          <span className="aui-num col-start-2 text-ds-dim @min-[22rem]:col-start-3">
            {dateTime ? <time dateTime={dateTime}>{when}</time> : when}
          </span>
        </li>
      ))}
    </ol>
  )
}

export interface StepsProps extends Omit<ComponentProps<'ol'>, 'children'> {
  readonly items: readonly string[]
  /** Numbered from one. A step before the current one is complete. */
  readonly current: number
}

export function Steps({ items, current, className, ...props }: StepsProps) {
  return (
    <ol data-slot="steps" role="list" className={cn('aui-steps', className)} {...props}>
      {items.map((item, index) => (
        <li key={index} aria-current={index + 1 === current ? 'step' : undefined}>
          <span className="aui-steps__marker">
            {index + 1 < current ? (
              <>
                <Check aria-hidden="true" className="size-3" />
                <span className="sr-only">Completed</span>
              </>
            ) : (
              index + 1
            )}
          </span>
          {item}
        </li>
      ))}
    </ol>
  )
}

export interface ChartPoint {
  readonly label: string
  /** A nonnegative count or measurement. */
  readonly value: number
}

/** A null or non-finite reading is a gap. Numeric ChartPoint consumers stay unchanged. */
export interface ChartReading {
  readonly label: string
  readonly value: number | null
}

export interface ChartProps extends Omit<ComponentProps<'div'>, 'children'> {
  readonly label: string
  readonly kind: 'bars' | 'line' | 'share'
  readonly data: readonly ChartReading[]
  /** Upper bound. For shares, pass the total or use fractions of one. */
  readonly max?: number
  readonly formatValue?: (value: number) => string
}

function movePoint(event: KeyboardEvent<HTMLButtonElement>, index: number, length: number) {
  let next: number
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowUp':
      next = Math.max(0, index - 1)
      break
    case 'ArrowRight':
    case 'ArrowDown':
      next = Math.min(length - 1, index + 1)
      break
    case 'Home':
      next = 0
      break
    case 'End':
      next = length - 1
      break
    default:
      return
  }
  event.preventDefault()
  const points = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
    '[data-slot="chart-point"]'
  )
  points?.[next]?.focus()
}

// A narrow viewBox stretches antialiasing across the plot on composited layers.
const lineViewBoxWidth = 1000

export function Chart({
  kind,
  data,
  label,
  max,
  formatValue = String,
  className,
  ...props
}: ChartProps) {
  const [focusIndex, setFocusIndex] = useState(0)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const ceiling = data.reduce(
    (high, { value }) => (value !== null && Number.isFinite(value) ? Math.max(high, value) : high),
    max != null && Number.isFinite(max) && max > 0 ? max : kind === 'share' ? 1 : 0
  )
  const points = data.map(({ label, value }) => ({
    label,
    missing: !Number.isFinite(value),
    text: value !== null && Number.isFinite(value) ? formatValue(value) : 'No data',
    ratio:
      value !== null && Number.isFinite(value) && ceiling > 0 ? Math.max(0, value) / ceiling : 0,
  }))

  const segments: string[][] = []
  if (kind === 'line' && points.length > 1) {
    points.forEach(({ ratio, missing }, index) => {
      if (missing) return
      if (index === 0 || points[index - 1].missing) segments.push([])
      segments[segments.length - 1].push(
        `${(index * lineViewBoxWidth) / (points.length - 1)},${100 - ratio * 100}`
      )
    })
  }

  return (
    <div
      data-slot="chart"
      data-kind={kind}
      role="group"
      aria-label={label}
      className={cn('aui-chart aui-num', className)}
      {...props}
    >
      {points.length === 0 ? (
        <p>No data</p>
      ) : (
        <TooltipProvider delayDuration={0}>
          {kind === 'line' && (
            <div aria-hidden="true" className="aui-chart__scale">
              <span>{formatValue(ceiling)}</span>
              <span>{formatValue(ceiling / 2)}</span>
              <span>{formatValue(0)}</span>
            </div>
          )}
          <div
            className="aui-chart__plot"
            style={
              kind === 'line' && points.length > 2
                ? { gridTemplateColumns: `0.5fr repeat(${points.length - 2}, 1fr) 0.5fr` }
                : undefined
            }
          >
            {kind === 'line' && points.length > 1 && (
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${lineViewBoxWidth} 100`}
                preserveAspectRatio="none"
              >
                {segments.map((segment, i) => (
                  <polyline
                    key={i}
                    points={segment.join(' ')}
                    fill="none"
                    stroke="var(--ds-chart-teal)"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>
            )}
            {points.map(({ label, text, ratio, missing }, index) => {
              const value = label + ', ' + text
              const size = ratio * 100 + '%'
              return (
                <Tooltip
                  key={index}
                  open={index === openIndex}
                  onOpenChange={(open) => setOpenIndex(open ? index : null)}
                >
                  <TooltipTrigger
                    type="button"
                    data-slot="chart-point"
                    aria-label={value}
                    tabIndex={index === Math.min(focusIndex, points.length - 1) ? 0 : -1}
                    onFocus={() => setFocusIndex(index)}
                    onKeyDown={(event) => movePoint(event, index, points.length)}
                    onClick={(event) => {
                      // A tap should show the same reading as a hover.
                      event.preventDefault()
                      setOpenIndex(index)
                    }}
                  >
                    {kind === 'share' && (
                      <>
                        <span>{label}</span>
                        <span className="aui-chart__track">
                          {!missing && <span style={{ width: size }} />}
                        </span>
                        <span>{text}</span>
                      </>
                    )}
                    {kind === 'bars' && !missing && (
                      <span className="aui-chart__bar" style={{ height: size }} />
                    )}
                    {kind === 'line' && !missing && (
                      <span
                        className="aui-chart__dot"
                        data-isolated={
                          ((!points[index - 1] || points[index - 1].missing) &&
                            (!points[index + 1] || points[index + 1].missing)) ||
                          undefined
                        }
                        style={{ bottom: size }}
                      />
                    )}
                  </TooltipTrigger>
                  <TooltipContent
                    className="max-w-[calc(100vw-1rem)] wrap-anywhere"
                    collisionPadding={8}
                  >
                    {value}
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
          {kind !== 'share' && (
            <div
              aria-hidden="true"
              className="aui-chart__axis"
              data-dense={kind === 'line' || points.length > 12}
            >
              {points.map(({ label }, index) => (
                <span
                  key={index}
                  data-tick={
                    index % Math.ceil(points.length / 4) === 0 &&
                    points.length - index > points.length / 8
                  }
                >
                  {label}
                </span>
              ))}
            </div>
          )}
        </TooltipProvider>
      )}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Label</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {points.map(({ label, text }, index) => (
              <tr key={index}>
                <th scope="row">{label}</th>
                <td>{text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export interface DevicePreviewProps {
  readonly title: string
  /** Caller-rendered HTML. Scripts and forms stay disabled. */
  readonly srcDoc: string
  readonly desktopWidth?: number
  readonly phoneWidth?: number
  readonly height?: number
}

export function DevicePreview({
  title,
  srcDoc,
  desktopWidth = 1440,
  phoneWidth = 390,
  height = 720,
}: DevicePreviewProps) {
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop')
  const pane = useRef<HTMLDivElement>(null)
  const [available, setAvailable] = useState(0)
  useLayoutEffect(() => {
    const node = pane.current!
    const resize = new ResizeObserver(([entry]) => {
      if (entry) setAvailable(entry.contentRect.width)
    })
    resize.observe(node)
    return () => resize.disconnect()
  }, [])
  const width = device === 'desktop' ? desktopWidth : phoneWidth
  const scale = Math.min(1, available / width)
  return (
    <div data-slot="device-preview" className="min-w-0">
      <FilterChips
        label="Preview device"
        value={device}
        onValueChange={setDevice}
        options={[
          { value: 'desktop', label: 'Desktop' },
          { value: 'phone', label: 'Phone' },
        ]}
      />
      <div ref={pane} className="mt-2 min-w-0">
        <div
          className="mx-auto overflow-hidden rounded-ds-sm ring-1 ring-ds-line"
          style={{ width: width * scale, height: height * scale }}
        >
          <iframe
            title={title}
            sandbox=""
            srcDoc={srcDoc}
            className="block max-w-none origin-top-left border-0 bg-ds-card"
            style={{ width, height, transform: 'scale(' + scale + ')' }}
          />
        </div>
      </div>
    </div>
  )
}

export interface RangePlotProps {
  readonly low: number
  readonly middle: number
  readonly high: number
  readonly formatValue?: (value: number) => string
  /** Minimum distance from zero to each end. Use the same value to compare rows. */
  readonly extent?: number
}

export function RangePlot({ low, middle, high, formatValue = String, extent = 0 }: RangePlotProps) {
  if (![low, middle, high, extent].every(Number.isFinite) || low > middle || middle > high)
    return null
  const bound = Math.max(Math.abs(low), Math.abs(high), extent) || 1
  const position = (value: number) => 50 + (value / bound) * 50
  const from = position(low)
  const to = position(high)
  const start = formatValue(low)
  const center = formatValue(middle)
  const end = formatValue(high)
  return (
    <span
      data-slot="range-plot"
      role="img"
      aria-label={`Low ${start}, middle ${center}, high ${end}. Zero at center.`}
      className="aui-range aui-num"
    >
      <span aria-hidden="true">
        {start} to {end}
      </span>
      <span className="aui-range__axis" aria-hidden="true">
        <span className="aui-range__zero" />
        <span className="aui-range__line" style={{ left: from + '%', width: to - from + '%' }} />
        <span className="aui-range__point" style={{ left: position(middle) + '%' }} />
      </span>
    </span>
  )
}
