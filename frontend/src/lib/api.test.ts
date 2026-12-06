import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ApiError, hunterApi, saveApiConfig, getApiConfig } from './api'

describe('Hunter API Client', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('throws ApiError with HTTP status on 4xx/5xx responses so React Query does not loop retries', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ error: 'Unauthorized' }),
      })
    )

    await expect(hunterApi.getLeads()).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Unauthorized',
    })
  })

  it('serializes segmented filters cleanly without "all" or empty params', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ count: 0, leads: [] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await hunterApi.getLeads({
      status: 'all',
      niche: 'clinicas_saude',
      missing_tech: 'Meta Pixel',
      has_whatsapp: true,
      q: '',
    })

    const calledUrl = fetchMock.mock.calls[0][0] as string
    expect(calledUrl).toContain('niche=clinicas_saude')
    expect(calledUrl).toContain('missing_tech=Meta+Pixel')
    expect(calledUrl).toContain('has_whatsapp=true')
    expect(calledUrl).not.toContain('status=all')
    expect(calledUrl).not.toContain('q=')
  })

  it('normalizes trailing slashes when saving API config', () => {
    const store: Record<string, string> = {}
    vi.stubGlobal('window', {})
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { store[k] = v },
      removeItem: (k: string) => { delete store[k] },
    })

    saveApiConfig('https://api.exemplo.com///', '  lp_abc123  ')
    expect(getApiConfig()).toEqual({
      baseUrl: 'https://api.exemplo.com',
      token: 'lp_abc123',
    })
    expect(new ApiError('fail', 404).status).toBe(404)
  })
})
