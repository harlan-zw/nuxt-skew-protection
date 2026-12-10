import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { buildNuxt } from '@nuxt/kit'
import { loadNuxt } from 'nuxt'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const cwd = resolve(import.meta.dirname, '../fixtures/basic')

// `loadNuxt({ ready: true })` never reaches `nitro:build:public-assets`, where
// the build writes retained versions into `builds/latest.json`. Only a real
// build shows that a disabled app manifest no longer fails there.
describe('production build without the app manifest', { concurrent: false }, () => {
  let outDir = ''
  let buildError: unknown

  beforeAll(async () => {
    outDir = await mkdtemp(join(tmpdir(), 'skew-no-manifest-'))
    const nuxt = await loadNuxt({
      cwd,
      dev: false,
      overrides: {
        dev: false,
        buildDir: join(outDir, '.nuxt'),
        experimental: { appManifest: false },
        devtools: { enabled: false },
        nitro: {
          output: {
            dir: join(outDir, '.output'),
          },
        },
      },
    })
    buildError = await buildNuxt(nuxt).then(() => undefined, (error: unknown) => error)
    await nuxt.close()
  }, 180000)

  afterAll(async () => {
    await rm(outDir, { recursive: true, force: true })
  })

  it('completes the build', () => {
    expect(buildError).toBeUndefined()
  })

  it('writes no skew protection files', () => {
    const publicDir = join(outDir, '.output/public')
    expect(existsSync(join(publicDir, '_nuxt/builds/skew'))).toBe(false)
    expect(existsSync(join(publicDir, '_nuxt-skew-sw.js'))).toBe(false)
  })
})
