/**
 * Shared utility helpers (classNames, phone/WhatsApp E.164 normalization, date/number formatting)
 */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId(): string {
  return crypto.randomUUID()
}

export function maskEnd(value: string, visibleChars = 4, maskChar = '•'): string {
  if (value.length <= visibleChars) return value
  return maskChar.repeat(Math.min(value.length - visibleChars, 8)) + value.slice(-visibleChars)
}

/**
 * Normalizes Brazilian and international phone numbers to E.164 format (+5511999999999)
 */
export function normalizePhone(raw?: string | null): string | null {
  if (!raw) return null
  let digits = raw.replace(/\D/g, '')
  if (!digits) return null
  while (digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`
  return `+${digits}`
}

/**
 * Builds a valid https://wa.me/<digits> URL without duplicating country code 55
 */
export function buildWhatsappUrl(raw?: string | null): string | null {
  const e164 = normalizePhone(raw)
  if (!e164) return null
  const digits = e164.replace(/\D/g, '')
  return digits.length >= 10 ? `https://wa.me/${digits}` : null
}

export function formatDate(
  date: Date | string,
  options?: Intl.DateTimeFormatOptions,
  timezone = 'America/Sao_Paulo'
): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('pt-BR', {
    timeZone: timezone,
    ...options,
  })
}

export function formatDateTime(
  date: Date | string,
  timezone = 'America/Sao_Paulo'
): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('pt-BR', {
    timeZone: timezone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatRelative(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(d.getTime())) return '—'
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return 'agora'
  if (diffMin < 60) return `${diffMin}min atrás`
  if (diffHour < 24) return `${diffHour}h atrás`
  if (diffDay < 7) return `${diffDay}d atrás`
  return formatDate(d)
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '…'
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('pt-BR', {
    notation: 'compact',
    compactDisplay: 'short',
  }).format(n)
}
