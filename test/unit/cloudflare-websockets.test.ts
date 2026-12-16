import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import * as kit from '@nuxt/kit'
import { loadNuxt } from 'nuxt'
import { join } from 'pathe'
import { expect, it, vi } from 'vitest'
import skewProtection from '../../src/module'

vi.mock('@nuxt/kit', { spy: true })

it.each([
  [3, 'cloudflare-module', true],
  [2, 'cloudflare-module', false],
  [2, 'cloudflare-durable', true],
  [3, 'cloudflare-pages', false],
] as const)('nitro %i on %s serves WebSocket updates only with Durable Object support', async (major, preset, supported) => {
  const rootDir = await mkdtemp(join(tmpdir(), 'skew-cloudflare-ws-'))
  const version = vi.spyOn(kit, 'getNitroVersion').mockReturnValue(major)
  const nuxt = await loadNuxt({
    cwd: rootDir,
    ready: false,
    overrides: {
      dev: false,
      modules: [skewProtection],
      nitro: {
        preset,
        experimental: { websocket: true },
        cloudflare: {
          wrangler: {
            durable_objects: {
              bindings: [
                { name: '$DurableObject', class_name: '$DurableObject' },
              ],
            },
          },
        },
      },
      skewProtection: { bundleAssets: false, updateStrategy: 'ws', connectionTracking: true },
    },
  })
  try {
    await nuxt.ready()
    expect(nuxt.options.serverHandlers.some(handler => handler.route === '/__skew/ws')).toBe(supported)
    expect(nuxt.options.nitro.plugins?.some(plugin => plugin.includes('connection-tracking-cloudflare-durable'))).toBe(supported)
  }
  finally {
    version.mockRestore()
    await nuxt.close()
    await rm(rootDir, { recursive: true, force: true })
  }
})
