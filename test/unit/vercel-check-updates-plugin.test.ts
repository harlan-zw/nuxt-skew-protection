import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  checkForUpdates: vi.fn(async () => {}),
  deploymentPin: { _tag: 'none' } as { _tag: 'none' } | { _tag: 'vercel-cookie', pollInterval: number | false },
}))

vi.mock('nuxt/app', () => ({
  defineNuxtPlugin: (plugin: unknown) => plugin,
  onNuxtReady: (callback: () => void) => callback(),
}))
vi.mock('../../src/runtime/app/composables/useRuntimeConfigSkewProtection', () => ({
  useRuntimeConfigSkewProtection: () => ({ deploymentPin: mocks.deploymentPin }),
}))
vi.mock('../../src/runtime/app/composables/useSkewProtection', () => ({
  useSkewProtection: () => ({ checkForUpdates: mocks.checkForUpdates }),
}))
vi.mock('../../src/runtime/shared/logger', () => ({
  logger: {
    error: vi.fn(),
  },
}))

describe('vercel update check plugin', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mocks.checkForUpdates.mockClear()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  async function setupPlugin() {
    const { default: plugin } = await import('../../src/runtime/app/plugins/vercel-check-updates.client')
    const nuxtApp = {
      runWithContext: (fn: () => unknown) => fn(),
    }
    ;(plugin as unknown as { setup: (app: unknown) => void }).setup(nuxtApp)
  }

  it('checks once per Nuxt poll interval', async () => {
    mocks.deploymentPin = { _tag: 'vercel-cookie', pollInterval: 60000 }
    await setupPlugin()
    expect(mocks.checkForUpdates).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(60000)
    expect(mocks.checkForUpdates).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(60000)
    expect(mocks.checkForUpdates).toHaveBeenCalledTimes(2)
  })

  it('does nothing without a Vercel pin', async () => {
    mocks.deploymentPin = { _tag: 'none' }
    await setupPlugin()
    await vi.advanceTimersByTimeAsync(3600000)
    expect(mocks.checkForUpdates).not.toHaveBeenCalled()
  })
})
