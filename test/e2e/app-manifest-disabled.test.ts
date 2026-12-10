import type { ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { buildNuxt } from '@nuxt/kit'
import { loadNuxt } from 'nuxt'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { cleanFixture, startServer, stopServer } from './utils'

const fixtureDir = resolve(import.meta.dirname, '../fixtures/app-manifest-disabled')

// `loadNuxt({ ready: true })` never reaches `nitro:build:public-assets`, where
// the build writes retained versions into `builds/latest.json`. Only a real
// build shows that a disabled app manifest no longer fails there.
// `enabled: false` must leave the same app behind, with the app manifest on.
describe.each([
  { name: 'without the app manifest', port: 3362, overrides: {} },
  {
    name: 'with the module disabled',
    port: 3363,
    overrides: {
      experimental: { appManifest: true },
      skewProtection: { enabled: false },
    },
  },
])('production build $name', { concurrent: false }, ({ port, overrides }) => {
  const base = `http://localhost:${port}`
  let buildError: unknown
  let serverProc: ChildProcess | null = null

  beforeAll(async () => {
    cleanFixture(fixtureDir)
    const nuxt = await loadNuxt({
      cwd: fixtureDir,
      dev: false,
      overrides: { dev: false, ...overrides },
    })
    buildError = await buildNuxt(nuxt).then(() => undefined, (error: unknown) => error)
    await nuxt.close()
    if (!buildError)
      serverProc = await startServer(fixtureDir, port)
  }, 180000)

  afterAll(async () => {
    if (serverProc)
      await stopServer(serverProc)
    cleanFixture(fixtureDir)
  })

  it('completes the build', () => {
    expect(buildError).toBeUndefined()
  })

  it('writes no skew protection files', () => {
    const publicDir = join(fixtureDir, '.output/public')
    expect(existsSync(join(publicDir, '_nuxt/builds/skew'))).toBe(false)
    expect(existsSync(join(publicDir, '_nuxt-skew-sw.js'))).toBe(false)
  })

  it('renders a page that uses the composable and component', async () => {
    const res = await fetch(`${base}/`)
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('id="client-version"')
  })

  it('sets no version cookie and serves no skew endpoints', async () => {
    const page = await fetch(`${base}/`)
    expect(page.headers.get('set-cookie') ?? '').not.toContain('__nkpv')
    // Without the handler, the app renders `app.vue` for this path.
    const health = await fetch(`${base}/__skew/health`)
    expect(health.headers.get('content-type')).toContain('text/html')
  })
})
