import type { Nuxt } from '@nuxt/schema'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import SkewProtection from '../../src/module'

// When `modules` receives the imported module function, Nuxt resolves a bare dependency name from
// the app root. A required dependency must name the copy that this package installs.
it('declares required module dependencies by the path this package resolves', async () => {
  const dependencies = await SkewProtection.getModuleDependencies!({ options: {} } as Nuxt)
  const required = Object.entries(dependencies)
    .filter(([, meta]) => meta?.optional !== true)
    .map(([name]) => name)
  expect(required).toEqual([
    fileURLToPath(import.meta.resolve('nuxtseo-shared')),
  ])
})
