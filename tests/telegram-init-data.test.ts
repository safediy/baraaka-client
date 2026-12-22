import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const INIT_DATA = 'user=' + encodeURIComponent(JSON.stringify({ id: 123456 })) + '&auth_date=1&hash=abc'

async function captureHeaders(initData: string, token?: string) {
  ;(window as any).Telegram = { WebApp: { initData } }
  vi.doMock('@/utils/cache/cookies', () => ({ getToken: () => token, getTokenLocal: () => null }))
  let captured: any
  const adapter = async (config: any) => {
    captured = config
    return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
  }
  const { request } = await import('@/utils/service')
  await request({ url: 'x', method: 'get', adapter } as any)
  return captured.headers
}

describe('request authentication headers', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => vi.unstubAllEnvs())

  it('mini app sends initData signed by Telegram and nothing signed in the browser', async () => {
    vi.stubEnv('VITE_TELEGRAM_API_SECRET', 'must-not-be-used')
    const headers = await captureHeaders(INIT_DATA)
    expect(headers.source).toBe('TELEGRAM')
    expect(headers['x-telegram-init-data']).toBe(INIT_DATA)
    for (const name of ['x-apikey', 'x-timestamp', 'x-chat-id']) expect(headers[name]).toBeUndefined()
  })

  it('browser keeps using the Bearer token', async () => {
    const headers = await captureHeaders('', 'T0K')
    expect(headers.source).toBe('CLIENT_WEB')
    expect(headers.Authorization).toBe('Bearer T0K')
    expect(headers['x-telegram-init-data']).toBeUndefined()
  })
})
