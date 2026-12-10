import type { NuxtOptions } from '@nuxt/schema'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { loadNuxt } from 'nuxt'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import skewProtection from '../../src/module'

const skewRuntime = resolve(import.meta.dirname, '../../src/runtime')
const VERCEL_PLUGIN = 'vercel-check-updates.client'

async function loadModule(overrides: Partial<NuxtOptions> & Record<string, unknown>) {
  const rootDir = await mkdtemp(join(tmpdir(), 'skew-vercel-'))
  const nuxt = await loadNuxt({
    cwd: rootDir,
    dev: false,
    ready: false,
    overrides: {
      dev: false,
      modules: [skewProtection],
      devtools: { enabled: false },
      ...overrides,
    },
  })
  try {
    await nuxt.ready()
    return {
      deploymentPin: (nuxt.options.runtimeConfig.public.skewProtection as { deploymentPin?: unknown }).deploymentPin,
      plugins: nuxt.options.plugins
        .map(plugin => typeof plugin === 'string'
          ? plugin
          : plugin.src)
        .filter(src => src?.startsWith(skewRuntime)),
    }
  }
  finally {
    await nuxt.close()
    await rm(rootDir, { recursive: true, force: true })
  }
}

describe('vercel update check registration', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL_SKEW_PROTECTION_ENABLED', '1')
    vi.stubEnv('VERCEL_DEPLOYMENT_ID', 'dpl_test')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('checks for updates itself when Vercel pins requests', async () => {
    const result = await loadModule({
      nitro: { preset: 'vercel' },
    })
    expect(result.deploymentPin).toEqual({ _tag: 'vercel-cookie', pollInterval: 3600000 })
    expect(result.plugins.some(src => src?.includes(VERCEL_PLUGIN))).toBe(true)
  })

  it('uses the Nuxt poll interval', async () => {
    const result = await loadModule({
      nitro: { preset: 'vercel' },
      experimental: { checkOutdatedBuildInterval: 60000 },
    })
    expect(result.deploymentPin).toEqual({ _tag: 'vercel-cookie', pollInterval: 60000 })
  })

  it('does not poll when Nuxt polling is off', async () => {
    const result = await loadModule({
      nitro: { preset: 'vercel' },
      experimental: { checkOutdatedBuildInterval: false },
    })
    expect(result.deploymentPin).toEqual({ _tag: 'vercel-cookie', pollInterval: false })
    expect(result.plugins.some(src => src?.includes(VERCEL_PLUGIN))).toBe(false)
  })

  it('leaves other presets to Nuxt polling', async () => {
    const result = await loadModule({
      nitro: { preset: 'node-server' },
    })
    expect(result.deploymentPin).toEqual({ _tag: 'none' })
    expect(result.plugins.some(src => src?.includes(VERCEL_PLUGIN))).toBe(false)
  })

  it('leaves Vercel without skew protection to Nuxt polling', async () => {
    vi.stubEnv('VERCEL_SKEW_PROTECTION_ENABLED', '')
    const result = await loadModule({
      nitro: { preset: 'vercel' },
    })
    expect(result.deploymentPin).toEqual({ _tag: 'none' })
    expect(result.plugins.some(src => src?.includes(VERCEL_PLUGIN))).toBe(false)
  })
})
