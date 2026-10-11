export type DateFormatStyle = 'compact' | 'shortDateTime' | 'date' | 'dateTime' | 'long' | 'mediumDateTime'

const formatters: Record<DateFormatStyle, Intl.DateTimeFormat> = {
  compact: new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
  }),
  shortDateTime: new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }),
  date: new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }),
  dateTime: new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }),
  long: new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }),
  mediumDateTime: new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }),
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value: string | null | undefined, style: DateFormatStyle): string | null {
  const date = parseDate(value)
  if (!date) return null
  return formatters[style].format(date)
}

export function formatShortDateTime(value?: string | null): string | null {
  return formatDate(value, 'shortDateTime')
}

export function dateTimestamp(value?: string | null): number {
  return parseDate(value)?.getTime() ?? 0
}
