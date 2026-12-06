import { describe, it, expect } from 'vitest'
import { normalizePhone, buildWhatsappUrl } from './utils'

describe('Phone & WhatsApp Normalization', () => {
  it('formats standard Brazilian 11-digit mobile numbers with DDD', () => {
    expect(normalizePhone('11999998888')).toBe('+5511999998888')
    expect(normalizePhone('(11) 99999-8888')).toBe('+5511999998888')
  })

  it('strips leading zeros from local numbers with area codes', () => {
    expect(normalizePhone('011999998888')).toBe('+5511999998888')
    expect(normalizePhone('021 98888-7777')).toBe('+5521988887777')
  })

  it('handles numbers already formatted with country code +55 without duplicating DDI', () => {
    expect(normalizePhone('+5511999998888')).toBe('+5511999998888')
    expect(normalizePhone('5511999998888')).toBe('+5511999998888')
    expect(buildWhatsappUrl('5511999998888')).toBe('https://wa.me/5511999998888')
    expect(buildWhatsappUrl('(11) 99999-8888')).toBe('https://wa.me/5511999998888')
  })

  it('returns null for null, undefined or empty strings', () => {
    expect(normalizePhone(null)).toBeNull()
    expect(normalizePhone(undefined)).toBeNull()
    expect(normalizePhone('')).toBeNull()
    expect(buildWhatsappUrl('')).toBeNull()
  })
})
