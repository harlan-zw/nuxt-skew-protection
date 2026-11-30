import type { ChildProcess } from 'node:child_process'
import { exec } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { createStorage } from 'unstorage'
import fsDriver from 'unstorage/drivers/fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { build, cleanFixture, startServer, stopServer } from './utils'

const execAsync = promisify(exec)

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const fixtureDir = resolve(__dirname, '../fixtures/html-cache')
const port = 3352 // unique port

/** A browser asking for a page, which is the only traffic the policy claims. */
function document(path: string, headers: Record<string, string> = {}) {
  return fetch(`http://localhost:${port}${path}`, {
    headers: { 'sec-fetch-dest': 'document', 'accept': 'text/html', ...headers },
    redirect: 'manual',
  })
}

function versionCookies(response: Response): string[] {
  return response.headers.getSetCookie().filter(cookie => cookie.startsWith('__nkpv='))
}

describe('html caching without a module option', () => {
  let server: ChildProcess
  let buildWarnings: string

  beforeAll(async () => {
    cleanFixture(fixtureDir)
    const storage = createStorage({
      driver: fsDriver({
        base: resolve(fixtureDir, '.skew-storage'),
      }),
    })
    const now = Date.now()
    const retiredChunk = '_nuxt/retired.hash.js'
    await storage.setItemRaw(`retired/${retiredChunk}`, Buffer.from('export default 1'))
    await storage.setItem('version-manifest.json', {
      current: 'live',
      versions: {
        retired: {
          timestamp: new Date(now - 3_600_000).toISOString(),
          assets: [retiredChunk],
        },
        replacement: {
          timestamp: new Date(now - 120_000).toISOString(),
          assets: [],
        },
        live: {
          timestamp: new Date(now - 60_000).toISOString(),
          assets: [],
        },
      },
    })
    await storage.dispose()
    const { stderr } = await build(fixtureDir, 'dpl-html-cache-1')
    buildWarnings = stderr
    // A server left behind by an interrupted run answers 404 for everything.
    await execAsync(`lsof -ti:${port} | xargs kill -9 2>/dev/null || true`)
    server = await startServer(fixtureDir, port)
  }, 180000)

  it('warns only for cache windows that outlive a pruned build after replacement', () => {
    const warnings = buildWarnings.split('\n').filter(line => line.includes('pruned build'))
    expect(warnings).toEqual([
      expect.stringMatching(/routeRules\['\/cached'\].*300s.*pruned build retired/),
    ])
  })

  afterAll(async () => {
    if (server)
      await stopServer(server)
    cleanFixture(fixtureDir)
  })

  it('drops the version cookie so a shared cache can store the document', async () => {
    const response = await document('/cached')
    expect(response.headers.get('cache-control')).toContain('s-maxage=300')
    expect(versionCookies(response)).toEqual([])
  })

  it('leaves the version cookie on a route that asked for nothing', async () => {
    const response = await document('/')
    expect(versionCookies(response)).toHaveLength(1)
  })

  it('leaves the version cookie on a route the app marked private', async () => {
    const response = await document('/private')
    expect(versionCookies(response)).toHaveLength(1)
  })

  // `max-age` with no `s-maxage` is still a shared-cache directive, so the
  // cookie goes. The build warns about it separately, because the author may
  // have meant browser caching only.
  it('drops the cookie for a max-age rule that named no shared cache', async () => {
    const response = await document('/browser')
    expect(response.headers.get('cache-control')).toContain('max-age=60')
    expect(versionCookies(response)).toEqual([])
  })

  it('keeps the document unstorable when the request carries a cookie', async () => {
    const response = await document('/cached', { cookie: 'session=abc' })
    expect(versionCookies(response)).toHaveLength(1)
  })

  it('keeps the document unstorable when the request is token-authenticated', async () => {
    const response = await document('/cached', { authorization: 'Bearer abc' })
    expect(versionCookies(response)).toHaveLength(1)
  })
})
