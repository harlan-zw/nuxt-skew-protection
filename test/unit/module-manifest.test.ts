import type { Component, NuxtOptions } from '@nuxt/schema'
import type { Import } from 'unimport'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { loadNuxt } from 'nuxt'
import { describe, expect, it } from 'vitest'
import { logger } from '../../src/logger'
import skewProtection from '../../src/module'

const cwd = resolve(import.meta.dirname, '../fixtures/basic')
const MANIFEST_WARNING = 'experimental.appManifest'
const skewRuntime = resolve(import.meta.dirname, '../../src/runtime')
const fromSkew = (path: string | undefined) => !!path?.startsWith(skewRuntime)

interface LoadOptions {
  dev?: boolean
  appManifest?: boolean
  overrides?: Partial<NuxtOptions> & Record<string, unknown>
}

async function loadWithoutManifest({ dev = false, appManifest = false, overrides = {} }: LoadOptions = {}) {
  // An empty root, so only this module instance (and its logger) is installed.
  const rootDir = await mkdtemp(join(tmpdir(), 'skew-app-manifest-'))
  const nuxt = await loadNuxt({
    cwd: rootDir,
    dev,
    ready: false,
    overrides: {
      dev,
      modules: [skewProtection],
      experimental: { appManifest },
      devtools: { enabled: false },
      ...overrides,
    },
  })
  const warnings: string[] = []
  const reporter = {
    log: (record: { type: string, args: unknown[] }) => {
      if (record.type === 'warn')
        warnings.push(record.args.filter(arg => typeof arg === 'string').join(' '))
    },
  }
  logger.addReporter(reporter)
  try {
    await nuxt.ready()
    const imports: Import[] = []
    await nuxt.callHook('imports:extend', imports)
    const components: Component[] = []
    await nuxt.callHook('components:extend', components)
    return {
      warnings,
      manifestWarnings: warnings.filter(warning => warning.includes(MANIFEST_WARNING)),
      plugins: nuxt.options.plugins
        .map(plugin => typeof plugin === 'string'
          ? plugin
          : plugin.src)
        .filter(fromSkew),
      serverHandlers: nuxt.options.serverHandlers.map(handler => handler.handler).filter(fromSkew),
      nitroPlugins: (nuxt.options.nitro.plugins ?? []).filter(fromSkew),
      publicAssets: nuxt.options.nitro.publicAssets ?? [],
      htmlCacheCapabilities: nuxt.options.runtimeConfig.htmlCacheCapabilities,
      imports: imports.map(entry => entry.name),
      components: components.map(component => component.pascalName),
      aliases: Object.keys(nuxt.options.alias).filter(alias => alias.includes('skew-protection')),
      typeTemplates: nuxt.options.build.templates
        .map(template => template.filename)
        .filter(filename => filename?.startsWith('types/nuxt-skew-protection')),
      publicConfig: nuxt.options.runtimeConfig.public.skewProtection as { enabled?: boolean } | undefined,
    }
  }
  finally {
    logger.removeReporter(reporter)
    await nuxt.close()
    await rm(rootDir, { recursive: true, force: true })
  }
}

describe('disabled app manifest', () => {
  it('turns skew protection off in a production build without throwing', async () => {
    const result = await loadWithoutManifest()
    expect(result.manifestWarnings).toEqual([
      '`experimental.appManifest` is false, so skew protection is off. Set `experimental.appManifest: true` to turn it on, or set `skewProtection: { enabled: false }` to hide this warning.',
    ])
    expect(result.plugins).toEqual([])
    expect(result.serverHandlers).toEqual([])
    expect(result.nitroPlugins).toEqual([])
    expect(result.publicAssets).toEqual([])
    expect(result.htmlCacheCapabilities).toBeUndefined()
  })

  it('keeps the composable and component so app code still compiles', async () => {
    const result = await loadWithoutManifest()
    expect(result.imports).toContain('useSkewProtection')
    expect(result.components).toContain('SkewNotification')
  })

  it('turns skew protection off in a Storybook build', async () => {
    // `@nuxtjs/storybook` loads Nuxt this way for `storybook build`.
    const result = await loadWithoutManifest({
      overrides: { ssr: false, buildId: 'storybook' },
    })
    expect(result.manifestWarnings).toHaveLength(1)
    expect(result.plugins).toEqual([])
    expect(result.imports).toContain('useSkewProtection')
  })

  it('keeps dev features in dev', async () => {
    const result = await loadWithoutManifest({ dev: true })
    expect(result.manifestWarnings).toHaveLength(1)
    expect(result.plugins.some(src => src?.includes('multi-tab'))).toBe(true)
  })

  it('stays quiet in nuxt prepare', async () => {
    const result = await loadWithoutManifest({
      overrides: { _prepare: true },
    })
    expect(result.manifestWarnings).toEqual([])
    expect(result.plugins).toEqual([])
    expect(result.imports).toContain('useSkewProtection')
  })

  it('preserves a disabled app manifest when the module is disabled', async () => {
    const nuxt = await loadNuxt({
      cwd,
      ready: true,
      overrides: {
        modules: [skewProtection],
        skewProtection: { enabled: false },
        experimental: { appManifest: false },
        devtools: { enabled: false },
      },
    })
    expect(nuxt.options.experimental.appManifest).toBe(false)
    await nuxt.close()
  })
})

describe('disabled module', () => {
  const disabled = {
    skewProtection: { enabled: false },
  }

  it('registers no runtime in a production build', async () => {
    const result = await loadWithoutManifest({ appManifest: true, overrides: disabled })
    expect(result.warnings).toEqual([])
    expect(result.plugins).toEqual([])
    expect(result.serverHandlers).toEqual([])
    expect(result.nitroPlugins).toEqual([])
    expect(result.publicAssets).toEqual([])
    expect(result.htmlCacheCapabilities).toBeUndefined()
  })

  it('registers no runtime in dev', async () => {
    const result = await loadWithoutManifest({
      dev: true,
      appManifest: true,
      overrides: {
        ...disabled,
        skewProtection: { enabled: false, connectionTracking: true },
      },
    })
    expect(result.plugins).toEqual([])
    expect(result.serverHandlers).toEqual([])
    expect(result.nitroPlugins).toEqual([])
  })

  it('keeps the composable, component, types and aliases so app code still compiles', async () => {
    const result = await loadWithoutManifest({ appManifest: true, overrides: disabled })
    expect(result.imports).toContain('useSkewProtection')
    expect(result.components).toContain('SkewNotification')
    expect(result.typeTemplates).toEqual([
      'types/nuxt-skew-protection.d.ts',
      'types/nuxt-skew-protection-nitro.d.ts',
    ])
    expect(result.aliases).toEqual(expect.arrayContaining([
      '#skew-protection',
      '#skew-protection/app',
      '#skew-protection/server',
      'nuxt-skew-protection/server',
    ]))
  })

  it('tells the composable that skew protection is off', async () => {
    const result = await loadWithoutManifest({ appManifest: true, overrides: disabled })
    expect(result.publicConfig?.enabled).toBe(false)
  })

  it('hides the app manifest warning', async () => {
    const result = await loadWithoutManifest({ overrides: disabled })
    expect(result.manifestWarnings).toEqual([])
    expect(result.imports).toContain('useSkewProtection')
  })
})
