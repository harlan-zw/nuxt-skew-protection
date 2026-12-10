import { beforeEach, describe, expect, it, vi } from 'vitest'
import memoryPlugin from '../../src/runtime/server/plugins/connection-tracking'
import sseHandler from '../../src/runtime/server/routes/__skew/sse'
import wsHandler from '../../src/runtime/server/routes/__skew/ws'

type Hook = (payload: any) => unknown

const { config, nitroApp } = vi.hoisted(() => {
  const callbacks = new Map<string, Hook[]>()
  return {
    config: { ipTracking: false },
    nitroApp: {
      callbacks,
      hooks: {
        hook(name: string, callback: Hook) {
          callbacks.set(name, [
            ...(callbacks.get(name) ?? []),
            callback,
          ])
        },
        async callHook(name: string, payload: unknown) {
          for (const callback of callbacks.get(name) ?? [])
            await callback(payload)
        },
      },
    },
  }
})

vi.mock('#nuxtseo/nitro', () => ({
  defineNitroPlugin: (plugin: unknown) => plugin,
  useNitroApp: () => nitroApp,
  useRuntimeConfig: () => ({
    app: { buildId: 'build-fixture' },
  }),
}))

vi.mock('#nuxtseo/h3', () => ({
  defineEventHandler: (handler: unknown) => handler,
  defineWebSocketHandler: (handler: unknown) => handler,
  createEventStream: () => ({
    push: vi.fn(),
    onClosed: vi.fn(),
    send: vi.fn(),
    close: vi.fn(),
  }),
  getHeader: () => undefined,
  getQuery: () => ({ route: '/' }),
  getRequestIP: (event: { headers: Headers }) => event.headers.get('x-forwarded-for') ?? undefined,
}))

vi.mock('../../src/runtime/server/imports/cookie', () => ({
  getSkewProtectionCookieName: () => undefined,
}))

vi.mock('../../src/runtime/server/imports/getRuntimeConfigSkewProtection', () => ({
  getRuntimeConfigSkewProtection: () => config,
}))

const headers = () => new Headers({ 'x-forwarded-for': '203.0.113.7', 'cf-connecting-ip': '203.0.113.7' })

async function connectionList(transport: 'sse' | 'ws') {
  nitroApp.callbacks.clear()
  memoryPlugin(nitroApp as never)
  if (transport === 'sse') {
    await sseHandler({
      headers: headers(),
    } as never)
  }
  else {
    wsHandler.open!({
      id: 'peer',
      request: {
        headers: headers(),
        url: 'https://example.com/__skew/ws',
      },
      send: vi.fn(),
    } as never)
  }
  let stats: { connections: { ip?: string }[] } | undefined
  await nitroApp.hooks.callHook('skew:stats', (data: any) => {
    stats = data
  })
  return stats?.connections ?? []
}

describe.each(['sse', 'ws'] as const)('ipTracking over %s', (transport) => {
  beforeEach(() => {
    config.ipTracking = false
  })

  it('stores no IP address when ipTracking is off', async () => {
    const connections = await connectionList(transport)
    expect(connections).toHaveLength(1)
    expect(connections[0]!.ip).toBeUndefined()
  })

  it('stores the IP address when ipTracking is on', async () => {
    config.ipTracking = true
    const connections = await connectionList(transport)
    expect(connections[0]!.ip).toBe('203.0.113.7')
  })
})
