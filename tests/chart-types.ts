import type { ChartPoint, ChartProps } from '../dist/ui.js'

const readings: ChartPoint[] = [{ label: 'Mon', value: 4 }]
const total: number = readings.reduce((sum, point) => sum + point.value, 0)
export const data: ChartProps['data'] = [
  ...readings,
  { label: 'Tue', value: null },
  { label: 'Total', value: total },
]
