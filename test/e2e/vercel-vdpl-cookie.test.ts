import type { ChildProcess } from 'node:child_process'
import { exec, spawn } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { stopServer } from './utils'

const execAsync = promisify(exec)

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const fixtureDir = resolve(__dirname, '../fixtures/vercel')
const outputDir = resolve(fixtureDir, '.vercel/output')
const functionEntry = resolve(outputDir, 'functions/__fallback.func/index.mjs')
const port = 3361 // unique port
const deploymentId = 'dpl_vdpl_test'

interface VercelRoute {
  src?: string
  headers?: Record<string, string>
}

function cleanVercelFixture() {
  for (const dir of [
    '.vercel',
    '.nuxt',
    '.output',
    '.skew-storage',
  ])
    rmSync(resolve(fixtureDir, dir), { recursive: true, force: true })
}

/** The environment Vercel gives a build or a function, without a skew flag leaking in from the host. */
function vercelEnv(skewProtectionEnabled: boolean): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, VERCEL_DEPLOYMENT_ID: deploymentId }
  delete env.VERCEL_SKEW_PROTECTION_ENABLED
  if (skewProtectionEnabled)
    env.VERCEL_SKEW_PROTECTION_ENABLED = '1'
  return env
}

async function buildVercel(skewProtectionEnabled: boolean) {
  cleanVercelFixture()
  await execAsync('pnpm build', {
    cwd: fixtureDir,
    env: vercelEnv(skewProtectionEnabled),
  })
    .catch((err) => {
      throw new Error(`Vercel fixture build failed:\n${err.stderr || err.stdout || err.message}`)
    })
}

/** Serves the built Vercel function the way the Vercel runtime calls it: a Node request listener. */
function startVercelFunction(skewProtectionEnabled: boolean): Promise<ChildProcess> {
  const script = `
    import { createServer } from 'node:http'
    import listener from ${JSON.stringify(pathToFileURL(functionEntry).href)}
    createServer(listener).listen(${port}, () => console.log('Listening'))
  `
  return new Promise((resolvePromise, reject) => {
    const proc = spawn('node', ['--input-type=module', '-e', script], {
      cwd: fixtureDir,
      env: vercelEnv(skewProtectionEnabled),
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
    })
    const timeout = setTimeout(() => reject(new Error('Vercel function start timeout')), 30000)
    proc.stdout?.on('data', (data: Buffer) => {
      if (data.toString().includes('Listening')) {
        clearTimeout(timeout)
        resolvePromise(proc)
      }
    })
    proc.on('error', (err) => {
      clearTimeout(timeout)
      reject(err)
    })
  })
}

function requestDocument(path = '/') {
  return fetch(`http://localhost:${port}${path}`, {
    headers: { 'sec-fetch-dest': 'document', 'accept': 'text/html' },
    redirect: 'manual',
  })
}

function vdplCookies(response: Response): string[] {
  return response.headers.getSetCookie().filter(cookie => cookie.startsWith('__vdpl='))
}

function vdplRoutes(): VercelRoute[] {
  const config = JSON.parse(readFileSync(resolve(outputDir, 'config.json'), 'utf-8')) as { routes?: VercelRoute[] }
  return (config.routes ?? []).filter(route =>
    Object.entries(route.headers ?? {}).some(([key, value]) => key.toLowerCase() === 'set-cookie' && value.startsWith('__vdpl=')),
  )
}

describe.each([
  { skewProtectionEnabled: false, expectedRoutes: 0 },
  { skewProtectionEnabled: true, expectedRoutes: 1 },
])('vercel __vdpl cookie with VERCEL_SKEW_PROTECTION_ENABLED=$skewProtectionEnabled', ({ skewProtectionEnabled, expectedRoutes }) => {
  let server: ChildProcess | undefined

  beforeAll(async () => {
    await buildVercel(skewProtectionEnabled)
    // A server left behind by an interrupted run would answer for this one.
    await execAsync(`lsof -ti:${port} | xargs kill -9 2>/dev/null || true`)
    server = await startVercelFunction(skewProtectionEnabled)
  }, 240000)

  afterAll(async () => {
    if (server)
      await stopServer(server)
    cleanVercelFixture()
  })

  it('does not set __vdpl from the SSR function', async () => {
    const response = await requestDocument('/')
    expect(response.status).toBe(200)
    expect(vdplCookies(response)).toEqual([])
  })

  it('leaves the __vdpl route header to Nitro, once and only when Vercel enables skew protection', () => {
    const routes = vdplRoutes()
    expect(routes).toHaveLength(expectedRoutes)
    for (const route of routes)
      expect(route.headers?.['Set-Cookie']).toContain(`__vdpl=${deploymentId}`)
  })
})
