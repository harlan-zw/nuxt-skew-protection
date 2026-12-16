## 2.1.1

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.1.0...v2.1.1)

- On Nitro 3, the `cloudflare-module` preset now supports WebSocket updates and Durable Object connection tracking. Enable WebSockets and declare the `$DurableObject` binding in Wrangler. ([#155](https://github.com/harlan-zw/nuxt-skew-protection/pull/155))

## 2.1.0

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.0.7...v2.1.0)

- Vercel: the module no longer sets the `__vdpl` cookie. Nitro sets it when Vercel Skew Protection is on. The `vercelCookiePath` runtime config is removed. With Vercel Skew Protection off, SSR pages no longer get the cookie, so the Vercel CDN can cache them. ([#142](https://github.com/harlan-zw/nuxt-skew-protection/pull/142))
- Connections now store the client IP only when `ipTracking: true`, as documented. ([#147](https://github.com/harlan-zw/nuxt-skew-protection/pull/147))
- `experimental.appManifest: false` now logs a warning and turns skew protection off, instead of failing the build. This fixes Storybook. Thanks [@hacknug](https://github.com/hacknug). ([#145](https://github.com/harlan-zw/nuxt-skew-protection/pull/145))
- `enabled: false` keeps `useSkewProtection()`, `<SkewNotification>` and the types, so app code still builds. ([#148](https://github.com/harlan-zw/nuxt-skew-protection/pull/148))
- `nuxtseo-shared` now resolves from the module path, so apps under pnpm `hoist: false` start. ([#151](https://github.com/harlan-zw/nuxt-skew-protection/pull/151))
- Docs: the route invalidation recipe works, and the Cloudflare example uses the `cloudflare-module` preset. ([#143](https://github.com/harlan-zw/nuxt-skew-protection/pull/143), [#146](https://github.com/harlan-zw/nuxt-skew-protection/pull/146), [#150](https://github.com/harlan-zw/nuxt-skew-protection/pull/150))

## 2.0.7

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.0.6...v2.0.7)

- Warn when retained build history shows that pruning can remove chunks still needed by cached HTML. ([#136](https://github.com/harlan-zw/nuxt-skew-protection/pull/136))

## 2.0.6

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.0.5...v2.0.6)

- Reduce the initial client bundle. The idle reload helper loads only when a stale tab needs it. ([e92b21e](https://github.com/harlan-zw/nuxt-skew-protection/commit/e92b21e18bcbb03fdcf5a61df49e29c817bb42b4))
- With `reloadStrategy: 'idle'`, reload immediately if a stale tab can no longer load the helper. ([e92b21e](https://github.com/harlan-zw/nuxt-skew-protection/commit/e92b21e18bcbb03fdcf5a61df49e29c817bb42b4))

## 2.0.5

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.0.4...v2.0.5)

- perf(storage): batch and cache asset safety reads (#120) ([62ae3e4](https://github.com/harlan-zw/nuxt-skew-protection/commit/62ae3e4b0b41377cfe8f7cf4b07384f230173ab2))
- fix(storage): retain references when republishing builds (#121) ([ee94308](https://github.com/harlan-zw/nuxt-skew-protection/commit/ee94308d35518f1bdf784de52765ca830a52ce91))
- fix(storage): recover displaced legacy asset objects (#122) ([3e33e41](https://github.com/harlan-zw/nuxt-skew-protection/commit/3e33e4183fe68fc48c80b508152ea58a9a41e473))

## 2.0.4

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.0.3...v2.0.4)

- docs: add skew protection docker example (#110) ([a0fe1bf](https://github.com/harlan-zw/nuxt-skew-protection/commit/a0fe1bf6b1fd1bfdbadca7c85376b9db3e0b5dcd))
- fix(cloudflare): return null for missing KV JSON keys (#114) ([cfa7122](https://github.com/harlan-zw/nuxt-skew-protection/commit/cfa7122e068b8aa9dd120154721457a40ecd5ca9))
- fix(cloudflare): resolve KV bindings from Nitro build options (#115) ([32aba3d](https://github.com/harlan-zw/nuxt-skew-protection/commit/32aba3d97c7fc20420abafde4ac9619ac469fcd3))
- fix: publish retained assets safely and isolate build storage (#116) ([03dabf9](https://github.com/harlan-zw/nuxt-skew-protection/commit/03dabf96f67ef1763d1263d1c204e3caf8dfa75a))
- chore(deps): refresh workspace and fixture dependencies (#109) ([65a59d9](https://github.com/harlan-zw/nuxt-skew-protection/commit/65a59d9d15ad17eea3a98454896e3505d472b1c1))
- fix: recover uploads only with strong reads and known outcomes (#118) ([58a4842](https://github.com/harlan-zw/nuxt-skew-protection/commit/58a48420b82a4799998c86c9f592b9f11f2a4f4c))

## 2.0.3

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.0.2...v2.0.3)

- fix(runtime): tighten message checks (#105) ([e469ea1](https://github.com/harlan-zw/nuxt-skew-protection/commit/e469ea11a438c9276bb5c614af6817e5c0afa71e))
- fix(runtime): tighten connection checks (#104) ([a19d84c](https://github.com/harlan-zw/nuxt-skew-protection/commit/a19d84c97fb61afbfecb0ecbaf12a8daf634d8ea))
- fix(runtime): update connection lifecycle (#106) ([b0da68f](https://github.com/harlan-zw/nuxt-skew-protection/commit/b0da68f887ae1709a2c96ec94652b51961d2c63f))

## 2.0.2

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.0.1...v2.0.2)

- fix: skip the max-age cookie warning when the cookie is off (#102) ([99bf901](https://github.com/harlan-zw/nuxt-skew-protection/commit/99bf901a34db35529697cba373059d4339ef8859))

## 2.0.1

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v2.0.0...v2.0.1)

- fix: import useBotDetection from #robots/app (#100) ([74657cc](https://github.com/harlan-zw/nuxt-skew-protection/commit/74657cc69c85a4456cac550b953421b6435cc1b3))

## 2.0.0

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.6.2...v2.0.0)

- docs: add the module icon and unify the README badges (#78) ([d321b10](https://github.com/harlan-zw/nuxt-skew-protection/commit/d321b1072a64e734c1323e4bb0a17b01559c2187))
- feat!: prepare Skew Protection 2 for Nuxt 4.6 (#77) ([e00c263](https://github.com/harlan-zw/nuxt-skew-protection/commit/e00c2636a12e4b03bf8fb2ae7c98acdbd7e225f5))
- docs(skills): update for v1.6.2 (#79) ([7d92aa0](https://github.com/harlan-zw/nuxt-skew-protection/commit/7d92aa0e229752262a7a2603005c2fcaa97dc40a))
- chore: schedule weekly package maintenance (#80) ([5af7edf](https://github.com/harlan-zw/nuxt-skew-protection/commit/5af7edf828643fd4d7d612b52f225e6f4f947e3b))
- perf!: default to polling and share push connections (#83) ([40277a1](https://github.com/harlan-zw/nuxt-skew-protection/commit/40277a13d40df3bdf52008ceef3de80bd0324bfd))
- fix(playground): declare "type": "module" to silence Node warning (#89) ([22d6e13](https://github.com/harlan-zw/nuxt-skew-protection/commit/22d6e137810dbb20ab285b74dd0d65d5ddb9c14d))
- docs: rewrite passive voice flagged by ai-deslop lint (#87) ([3e2b165](https://github.com/harlan-zw/nuxt-skew-protection/commit/3e2b165a350e2774d287cdaac2a825ec8c0e20e5))
- docs: replace unsupported gray UButton color with neutral (#88) ([96c9b6a](https://github.com/harlan-zw/nuxt-skew-protection/commit/96c9b6a8ab2d2f5a0ca133ff4638c007ecba80af))
- fix(skills): align metadata with the Agent Skills spec (#90) ([bb218f1](https://github.com/harlan-zw/nuxt-skew-protection/commit/bb218f1abd3dfe069742d2bcf9742687143cc174))
- docs(examples): add a basic example (#92) ([c18f57a](https://github.com/harlan-zw/nuxt-skew-protection/commit/c18f57abc75b682f7226cbf439ec34b8d01c52a0))
- docs: add v2 release notes and Nuxt SEO v6 defaults (#91) ([132d9f7](https://github.com/harlan-zw/nuxt-skew-protection/commit/132d9f760be486a25d7882c9149da7ba9894e09c))
- perf(deps): drop the zod dependency (#94) ([1fec6cd](https://github.com/harlan-zw/nuxt-skew-protection/commit/1fec6cdcbd2f300893d00a0847e0dbd95713a45c))
- chore(ci): let the reusable workflow skip docs-only jobs (#95) ([366a7f9](https://github.com/harlan-zw/nuxt-skew-protection/commit/366a7f9fe748f0aeea47f1fbd2f739f98d90cfbb))

## 1.6.2

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.6.1...v1.6.2)

- fix: preserve existing service workers (#75) ([361d2a2](https://github.com/harlan-zw/nuxt-skew-protection/commit/361d2a2875b73b137dfacadd266c9a6e3b9fe93f))

## 1.6.1

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.6.0...v1.6.1)

- fix: report first local release at info level (#72) ([d893267](https://github.com/harlan-zw/nuxt-skew-protection/commit/d89326722d926332dd819be5698b4065b676ee3b))

## 1.5.4

[Compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.5.3...v1.5.4)

- fix(server): send x-robots-tag noindex on skew asset recovery (#59) ([6442865](https://github.com/harlan-zw/nuxt-skew-protection/commit/6442865b83c6af0b24bdb331c0b1ae317d38be23))

# Changelog


## v1.5.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.5.1...main)

### 🩹 Fixes

- **cache:** Ignore non-HTML route rules ([#52](https://github.com/harlan-zw/nuxt-skew-protection/pull/52))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.5.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.5.0...main)

### 🩹 Fixes

- Restore retained chunks before nitro seals its asset manifest ([#48](https://github.com/harlan-zw/nuxt-skew-protection/pull/48))
- Let route rules actually cache HTML documents ([#47](https://github.com/harlan-zw/nuxt-skew-protection/pull/47))
- Promise chunk retention wherever assets were kept ([#49](https://github.com/harlan-zw/nuxt-skew-protection/pull/49))
- Name the routes where max-age alone drops the version cookie ([#50](https://github.com/harlan-zw/nuxt-skew-protection/pull/50))

### 🏡 Chore

- Adopt the shared eslint base config ([#46](https://github.com/harlan-zw/nuxt-skew-protection/pull/46))
- Register the html-cache-cloudflare fixture in the lockfile ([3bbbc68](https://github.com/harlan-zw/nuxt-skew-protection/commit/3bbbc68))
- Drop a dev warning that could never fire ([#51](https://github.com/harlan-zw/nuxt-skew-protection/pull/51))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.4.4...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.4.4...main)

### 🚀 Enhancements

- Track chunk metadata without asset bundling ([#43](https://github.com/harlan-zw/nuxt-skew-protection/pull/43))
- **vercel:** Default native asset storage off ([#44](https://github.com/harlan-zw/nuxt-skew-protection/pull/44))

### 🩹 Fixes

- Fail builds with no collected assets ([#25](https://github.com/harlan-zw/nuxt-skew-protection/pull/25))
- **cloudflare:** Prevent caching latest build manifest ([#34](https://github.com/harlan-zw/nuxt-skew-protection/pull/34))
- Fail builds on asset retention errors ([#35](https://github.com/harlan-zw/nuxt-skew-protection/pull/35))
- Support disabled version cookies ([#37](https://github.com/harlan-zw/nuxt-skew-protection/pull/37))
- ⚠️  Keep adapter secrets out of client bundles ([#38](https://github.com/harlan-zw/nuxt-skew-protection/pull/38))
- **cloudflare:** Harden build-time KV storage ([#39](https://github.com/harlan-zw/nuxt-skew-protection/pull/39))
- Stop SSE process listener leaks ([#40](https://github.com/harlan-zw/nuxt-skew-protection/pull/40))
- **vercel:** Scope deployment cookie to app mount ([#41](https://github.com/harlan-zw/nuxt-skew-protection/pull/41))

### 🏡 Chore

- Bump ([5c3bb95](https://github.com/harlan-zw/nuxt-skew-protection/commit/5c3bb95))
- Bump ([f88f2b2](https://github.com/harlan-zw/nuxt-skew-protection/commit/f88f2b2))
- Bump ([572b3cd](https://github.com/harlan-zw/nuxt-skew-protection/commit/572b3cd))
- Bump ([c0dd627](https://github.com/harlan-zw/nuxt-skew-protection/commit/c0dd627))

#### ⚠️ Breaking Changes

- ⚠️  Keep adapter secrets out of client bundles ([#38](https://github.com/harlan-zw/nuxt-skew-protection/pull/38))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.4.3...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.4.3...main)

### 🩹 Fixes

- **cloudflare:** Route build assets through Worker ([102c650](https://github.com/harlan-zw/nuxt-skew-protection/commit/102c650))
- **cloudflare:** Recover cached asset misses on demand ([#33](https://github.com/harlan-zw/nuxt-skew-protection/pull/33))

### 🏡 Chore

- **cloudflare:** Skip prerender entry wrapping edge ([#32](https://github.com/harlan-zw/nuxt-skew-protection/pull/32))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.4.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.4.0...main)

### 🩹 Fixes

- **version-manager:** Deterministic previous version lookup for equal timestamps ([#30](https://github.com/harlan-zw/nuxt-skew-protection/pull/30))
- **cloudflare:** Avoid caching asset misses during deploys ([#20](https://github.com/harlan-zw/nuxt-skew-protection/pull/20))

### 🏡 Chore

- Bump ([c985d36](https://github.com/harlan-zw/nuxt-skew-protection/commit/c985d36))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.3.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.3.1...main)

### 🚀 Enhancements

- Support Nitro 3 runtime compatibility ([#21](https://github.com/harlan-zw/nuxt-skew-protection/pull/21))

### 🩹 Fixes

- Support nested build asset directories ([#22](https://github.com/harlan-zw/nuxt-skew-protection/pull/22))

### 🏡 Chore

- Code cleanup sweep ([#18](https://github.com/harlan-zw/nuxt-skew-protection/pull/18))
- Adopt nuxtseo-shared 5.3.4 APIs ([#19](https://github.com/harlan-zw/nuxt-skew-protection/pull/19))
- Bump ([9993ff2](https://github.com/harlan-zw/nuxt-skew-protection/commit/9993ff2))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.3.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.3.0...main)

### 📖 Documentation

- Content audit sweep (grammar, links, structure) ([#17](https://github.com/harlan-zw/nuxt-skew-protection/pull/17))

### 🏡 Chore

- Bump ([b45cd93](https://github.com/harlan-zw/nuxt-skew-protection/commit/b45cd93))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.2.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.2.0...main)

### 🚀 Enhancements

- Base path support ([#16](https://github.com/harlan-zw/nuxt-skew-protection/pull/16))

### 🏡 Chore

- Bump deps ([0bc8e1c](https://github.com/harlan-zw/nuxt-skew-protection/commit/0bc8e1c))
- Bump deps ([3b6e932](https://github.com/harlan-zw/nuxt-skew-protection/commit/3b6e932))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.1.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.1.1...main)

### 🚀 Enhancements

- **devtools:** Ship devtools as a layer ([#15](https://github.com/harlan-zw/nuxt-skew-protection/pull/15))

### 🏡 Chore

- Bump ([5e7661f](https://github.com/harlan-zw/nuxt-skew-protection/commit/5e7661f))
- Bump ([eadce7b](https://github.com/harlan-zw/nuxt-skew-protection/commit/eadce7b))
- Bump ([218cf5b](https://github.com/harlan-zw/nuxt-skew-protection/commit/218cf5b))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.5...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.0.5...main)

### 🩹 Fixes

- Deduplicate SSE/WS reconnection version checks ([#13](https://github.com/harlan-zw/nuxt-skew-protection/pull/13))

### 🏡 Chore

- Broken build ([96ca452](https://github.com/harlan-zw/nuxt-skew-protection/commit/96ca452))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.3...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.0.3...main)

### 🏡 Chore

- Broken build ([74f2c5e](https://github.com/harlan-zw/nuxt-skew-protection/commit/74f2c5e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.2...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.0.2...main)

### 🩹 Fixes

- Broken site config import ([b9d0a29](https://github.com/harlan-zw/nuxt-skew-protection/commit/b9d0a29))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.0.1...main)

### 🏡 Chore

- Bump deps ([0da1935](https://github.com/harlan-zw/nuxt-skew-protection/commit/0da1935))
- Bump deps ([e188a22](https://github.com/harlan-zw/nuxt-skew-protection/commit/e188a22))
- Sync ([956549a](https://github.com/harlan-zw/nuxt-skew-protection/commit/956549a))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v1.0.0...main)

### 🩹 Fixes

- Broken module deps ([58c6ac9](https://github.com/harlan-zw/nuxt-skew-protection/commit/58c6ac9))

### 🏡 Chore

- Sync ([ab74289](https://github.com/harlan-zw/nuxt-skew-protection/commit/ab74289))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.6...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.7.6...main)

### 🚀 Enhancements

- ⚠️  V1.0.0 major release ([#12](https://github.com/harlan-zw/nuxt-skew-protection/pull/12))

### 🏡 Chore

- Bump and lint ([ce83636](https://github.com/harlan-zw/nuxt-skew-protection/commit/ce83636))
- V1 migration helper ([6c1ab6d](https://github.com/harlan-zw/nuxt-skew-protection/commit/6c1ab6d))

#### ⚠️ Breaking Changes

- ⚠️  V1.0.0 major release ([#12](https://github.com/harlan-zw/nuxt-skew-protection/pull/12))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.5...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.7.5...main)

### 📖 Documentation

- Add skilld agent skill snippet ([#11](https://github.com/harlan-zw/nuxt-skew-protection/pull/11))

### 🏡 Chore

- Sync ([f05061b](https://github.com/harlan-zw/nuxt-skew-protection/commit/f05061b))
- Sync ([366747c](https://github.com/harlan-zw/nuxt-skew-protection/commit/366747c))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.4...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.7.4...main)

### 🏡 Chore

- Sync ([c380fe7](https://github.com/harlan-zw/nuxt-skew-protection/commit/c380fe7))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.3...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.7.3...main)

### 🩹 Fixes

- Module telementry ([e92bb4d](https://github.com/harlan-zw/nuxt-skew-protection/commit/e92bb4d))

### 🏡 Chore

- Bump deps ([17251ca](https://github.com/harlan-zw/nuxt-skew-protection/commit/17251ca))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.2...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.7.2...main)

### 🩹 Fixes

- Broken latest.json manifest when previewing ([b3a99ee](https://github.com/harlan-zw/nuxt-skew-protection/commit/b3a99ee))

### 🏡 Chore

- Bump deps ([22da4c5](https://github.com/harlan-zw/nuxt-skew-protection/commit/22da4c5))
- Broken maniest parsing ([eda4134](https://github.com/harlan-zw/nuxt-skew-protection/commit/eda4134))
- Tests ([03b2d2d](https://github.com/harlan-zw/nuxt-skew-protection/commit/03b2d2d))
- Tests ([782d53c](https://github.com/harlan-zw/nuxt-skew-protection/commit/782d53c))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.7.1...main)

### 🩹 Fixes

- Avoid running in prerender context ([a2ab4b4](https://github.com/harlan-zw/nuxt-skew-protection/commit/a2ab4b4))

### 🏡 Chore

- Bump ([d79152b](https://github.com/harlan-zw/nuxt-skew-protection/commit/d79152b))
- Lint ([f296e83](https://github.com/harlan-zw/nuxt-skew-protection/commit/f296e83))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.7.0...main)

### 🩹 Fixes

- **cloudflare-durable:** Stats not working ([e5ff050](https://github.com/harlan-zw/nuxt-skew-protection/commit/e5ff050))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.6.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.6.0...main)

### 🚀 Enhancements

- ⚠️  Authorized stats and live connection routes ([#8](https://github.com/harlan-zw/nuxt-skew-protection/pull/8))

### 🩹 Fixes

- `subscribeStats` uses WebSocket message when available (fixes cloudflare-durable stats)
- Disable websocket heartbeat ([73d372f](https://github.com/harlan-zw/nuxt-skew-protection/commit/73d372f))
- Possible memory leak on SSE ([6938c2e](https://github.com/harlan-zw/nuxt-skew-protection/commit/6938c2e))

### 🏡 Chore

- Clean up playground ([38b6038](https://github.com/harlan-zw/nuxt-skew-protection/commit/38b6038))
- Clean up playground ([beb33bb](https://github.com/harlan-zw/nuxt-skew-protection/commit/beb33bb))
- Bump deps ([b2b00c7](https://github.com/harlan-zw/nuxt-skew-protection/commit/b2b00c7))

#### ⚠️ Breaking Changes

- ⚠️  Authorized stats and live connection routes ([#8](https://github.com/harlan-zw/nuxt-skew-protection/pull/8))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.5.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.5.0...main)

### 🚀 Enhancements

- Block bots from ws/SSE update checks ([427fbaa](https://github.com/harlan-zw/nuxt-skew-protection/commit/427fbaa))
- ⚠️  Initialize connections only with explicit usage ([47a8f50](https://github.com/harlan-zw/nuxt-skew-protection/commit/47a8f50))
- `useSkewProtection()` lazy mode ([f3179f3](https://github.com/harlan-zw/nuxt-skew-protection/commit/f3179f3))

### 🩹 Fixes

- ⚠️  Require @nuxtjs/robots v5.6.7+ ([60eae7e](https://github.com/harlan-zw/nuxt-skew-protection/commit/60eae7e))
- **cloudflare-durable:** Safer live tracking ([e48a92e](https://github.com/harlan-zw/nuxt-skew-protection/commit/e48a92e))
- ⚠️  Standardize message ids and buildId access ([232ee21](https://github.com/harlan-zw/nuxt-skew-protection/commit/232ee21))

### 💅 Refactors

- ⚠️  Clean up ([f852d37](https://github.com/harlan-zw/nuxt-skew-protection/commit/f852d37))

### 🏡 Chore

- Broken tests ([2952a3f](https://github.com/harlan-zw/nuxt-skew-protection/commit/2952a3f))
- Broken tests ([8947fe3](https://github.com/harlan-zw/nuxt-skew-protection/commit/8947fe3))

#### ⚠️ Breaking Changes

- ⚠️  Initialize connections only with explicit usage ([47a8f50](https://github.com/harlan-zw/nuxt-skew-protection/commit/47a8f50))
- ⚠️  Require @nuxtjs/robots v5.6.7+ ([60eae7e](https://github.com/harlan-zw/nuxt-skew-protection/commit/60eae7e))
- ⚠️  Standardize message ids and buildId access ([232ee21](https://github.com/harlan-zw/nuxt-skew-protection/commit/232ee21))
- ⚠️  Clean up ([f852d37](https://github.com/harlan-zw/nuxt-skew-protection/commit/f852d37))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.4.3...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.4.3...main)

### 🚀 Enhancements

- View active connections ([#6](https://github.com/harlan-zw/nuxt-skew-protection/pull/6))

### 🩹 Fixes

- Broken public path resolution ([b6c34cf](https://github.com/harlan-zw/nuxt-skew-protection/commit/b6c34cf))
- Dispose storage connections ([b22f0ef](https://github.com/harlan-zw/nuxt-skew-protection/commit/b22f0ef))
- Nicer errors for storage connection issues ([6ad50f3](https://github.com/harlan-zw/nuxt-skew-protection/commit/6ad50f3))

### 🏡 Chore

- Bump deps ([813c38f](https://github.com/harlan-zw/nuxt-skew-protection/commit/813c38f))
- Netlify upstash redis fixture ([342b1e7](https://github.com/harlan-zw/nuxt-skew-protection/commit/342b1e7))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.4.2...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.4.2...main)

### 🩹 Fixes

- **perf:** Less fs operations ([f58980b](https://github.com/harlan-zw/nuxt-skew-protection/commit/f58980b))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.4.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.4.1...main)

### 🏡 Chore

- Sync ([7fe65bf](https://github.com/harlan-zw/nuxt-skew-protection/commit/7fe65bf))
- Sync ([fcd609f](https://github.com/harlan-zw/nuxt-skew-protection/commit/fcd609f))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.11...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.11...main)

### 🚀 Enhancements

- Third-party adapters ([#5](https://github.com/harlan-zw/nuxt-skew-protection/pull/5))

### 🏡 Chore

- Sync lock ([f77fd53](https://github.com/harlan-zw/nuxt-skew-protection/commit/f77fd53))
- Release v0.4.0 ([135472f](https://github.com/harlan-zw/nuxt-skew-protection/commit/135472f))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.11...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.11...main)

### 🚀 Enhancements

- Third-party adapters ([#5](https://github.com/harlan-zw/nuxt-skew-protection/pull/5))

### 🏡 Chore

- Sync lock ([f77fd53](https://github.com/harlan-zw/nuxt-skew-protection/commit/f77fd53))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.11...feat/new-providers

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.11...feat/new-providers)

### 🚀 Enhancements

- Third-party adapters ([924f341](https://github.com/harlan-zw/nuxt-skew-protection/commit/924f341))

### 🩹 Fixes

- Broken debug logs ([eadd041](https://github.com/harlan-zw/nuxt-skew-protection/commit/eadd041))
- Drop reverb ([1005919](https://github.com/harlan-zw/nuxt-skew-protection/commit/1005919))
- Drop reverb ([c5ed3b6](https://github.com/harlan-zw/nuxt-skew-protection/commit/c5ed3b6))

### 🏡 Chore

- Sync lock ([f77fd53](https://github.com/harlan-zw/nuxt-skew-protection/commit/f77fd53))
- Sync lock ([9498d5e](https://github.com/harlan-zw/nuxt-skew-protection/commit/9498d5e))
- Broken build ([050b1a2](https://github.com/harlan-zw/nuxt-skew-protection/commit/050b1a2))
- Broken build ([9acc274](https://github.com/harlan-zw/nuxt-skew-protection/commit/9acc274))
- Maybe more memory? ([4b1d018](https://github.com/harlan-zw/nuxt-skew-protection/commit/4b1d018))
- Maybe more memory? ([2df0635](https://github.com/harlan-zw/nuxt-skew-protection/commit/2df0635))
- Maybe more memory? ([f14ca21](https://github.com/harlan-zw/nuxt-skew-protection/commit/f14ca21))
- Broken tests ([b161d1e](https://github.com/harlan-zw/nuxt-skew-protection/commit/b161d1e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.10...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.10...main)

### 🩹 Fixes

- More debug logs for version restoration ([8dcf41c](https://github.com/harlan-zw/nuxt-skew-protection/commit/8dcf41c))
- Warn when falling back from static mode ([ad7ab6d](https://github.com/harlan-zw/nuxt-skew-protection/commit/ad7ab6d))
- Show number of files restored per release ([1cd18ab](https://github.com/harlan-zw/nuxt-skew-protection/commit/1cd18ab))

### 🏡 Chore

- Bump ([88a12cb](https://github.com/harlan-zw/nuxt-skew-protection/commit/88a12cb))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.9...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.9...main)

### 🩹 Fixes

- Add warning when there may be a misconfiguration ([cfb6279](https://github.com/harlan-zw/nuxt-skew-protection/commit/cfb6279))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.8...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.8...main)

### 🩹 Fixes

- Broken hash restore keys ([6d17325](https://github.com/harlan-zw/nuxt-skew-protection/commit/6d17325))

### 🏡 Chore

- Broken test ([22b78f4](https://github.com/harlan-zw/nuxt-skew-protection/commit/22b78f4))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.7...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.7...main)

### 🩹 Fixes

- Validate Nuxt SEO Pro license ([7e86822](https://github.com/harlan-zw/nuxt-skew-protection/commit/7e86822))

### 🏡 Chore

- Avoid license check in tests ([b2fbc06](https://github.com/harlan-zw/nuxt-skew-protection/commit/b2fbc06))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.6...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.6...main)

### 🏡 Chore

- Bump ([9bf0f55](https://github.com/harlan-zw/nuxt-skew-protection/commit/9bf0f55))
- More tests ([17f3ea9](https://github.com/harlan-zw/nuxt-skew-protection/commit/17f3ea9))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.5...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.5...main)

### 🩹 Fixes

- Don't check for updates while offline ([1a61f53](https://github.com/harlan-zw/nuxt-skew-protection/commit/1a61f53))
- Change default storage path for reusability ([cfc6f2a](https://github.com/harlan-zw/nuxt-skew-protection/commit/cfc6f2a))

### 🏡 Chore

- Bump deps ([83ef8ef](https://github.com/harlan-zw/nuxt-skew-protection/commit/83ef8ef))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.4...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.4...main)

### 🩹 Fixes

- Misc memory leak fixes ([1623380](https://github.com/harlan-zw/nuxt-skew-protection/commit/1623380))
- **perf:** Avoid memory spikes when restoring ([0446a54](https://github.com/harlan-zw/nuxt-skew-protection/commit/0446a54))

### 🏡 Chore

- Ci ([b41dcea](https://github.com/harlan-zw/nuxt-skew-protection/commit/b41dcea))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.3...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.3...main)

### 🏡 Chore

- Better output ([5b953dd](https://github.com/harlan-zw/nuxt-skew-protection/commit/5b953dd))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.2...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.2...main)

### 🩹 Fixes

- Success prompt typo ([3b816da](https://github.com/harlan-zw/nuxt-skew-protection/commit/3b816da))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.1...main)

### 🏡 Chore

- Bump ([6d331dc](https://github.com/harlan-zw/nuxt-skew-protection/commit/6d331dc))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.3.0...main)

### 🏡 Chore

- Bump deps ([db676ea](https://github.com/harlan-zw/nuxt-skew-protection/commit/db676ea))
- Bump ([d59de35](https://github.com/harlan-zw/nuxt-skew-protection/commit/d59de35))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.3...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.2.3...main)

### 🩹 Fixes

- Exclude css files from deleted chunks ([86001d4](https://github.com/harlan-zw/nuxt-skew-protection/commit/86001d4))
- NuxtHub & Cloudflare storage improvements ([cc38998](https://github.com/harlan-zw/nuxt-skew-protection/commit/cc38998))

### 🏡 Chore

- Tests ([2d5ee2d](https://github.com/harlan-zw/nuxt-skew-protection/commit/2d5ee2d))
- Tests ([13fdd9f](https://github.com/harlan-zw/nuxt-skew-protection/commit/13fdd9f))
- Bump ([e02fb78](https://github.com/harlan-zw/nuxt-skew-protection/commit/e02fb78))
- Bump deps ([227a342](https://github.com/harlan-zw/nuxt-skew-protection/commit/227a342))
- Remove broken vercel kv ([3bd2424](https://github.com/harlan-zw/nuxt-skew-protection/commit/3bd2424))
- Bump deps ([aac56af](https://github.com/harlan-zw/nuxt-skew-protection/commit/aac56af))
- Broken build ([41ab164](https://github.com/harlan-zw/nuxt-skew-protection/commit/41ab164))
- Clean up playground ([81d5222](https://github.com/harlan-zw/nuxt-skew-protection/commit/81d5222))
- Broken cf ([5b27578](https://github.com/harlan-zw/nuxt-skew-protection/commit/5b27578))
- Type issues ([e7be336](https://github.com/harlan-zw/nuxt-skew-protection/commit/e7be336))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.2...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.2.2...main)

### 🩹 Fixes

- Better debug logs ([602b84e](https://github.com/harlan-zw/nuxt-skew-protection/commit/602b84e))
- Prerender support ([cb960fa](https://github.com/harlan-zw/nuxt-skew-protection/commit/cb960fa))

### 🏡 Chore

- Typo ([56ac779](https://github.com/harlan-zw/nuxt-skew-protection/commit/56ac779))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.2.1...main)

### 🩹 Fixes

- Preset matching ([2322746](https://github.com/harlan-zw/nuxt-skew-protection/commit/2322746))
- Publish sw.js ([d34eef5](https://github.com/harlan-zw/nuxt-skew-protection/commit/d34eef5))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.2.0...main)

### 🩹 Fixes

- Misc stability improvements ([ea81da2](https://github.com/harlan-zw/nuxt-skew-protection/commit/ea81da2))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.7...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.1.7...main)

### 🚀 Enhancements

- Optional cookie ([2434a04](https://github.com/harlan-zw/nuxt-skew-protection/commit/2434a04))

### 🏡 Chore

- Broken type ([a8bd52b](https://github.com/harlan-zw/nuxt-skew-protection/commit/a8bd52b))
- Tidy up ([2047f23](https://github.com/harlan-zw/nuxt-skew-protection/commit/2047f23))
- Clean up ([964d755](https://github.com/harlan-zw/nuxt-skew-protection/commit/964d755))
- Clean up ([cfdf38e](https://github.com/harlan-zw/nuxt-skew-protection/commit/cfdf38e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.6...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.1.6...main)

### 🩹 Fixes

- Circular dependency ([7e32989](https://github.com/harlan-zw/nuxt-skew-protection/commit/7e32989))
- Race conditions ([7628702](https://github.com/harlan-zw/nuxt-skew-protection/commit/7628702))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.5...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.1.5...main)

### 🩹 Fixes

- Broken nitro preset resolve ([04a7c39](https://github.com/harlan-zw/nuxt-skew-protection/commit/04a7c39))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.4...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.1.4...main)

### 🩹 Fixes

- Broken nitro preset resolve ([fc88609](https://github.com/harlan-zw/nuxt-skew-protection/commit/fc88609))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.3...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.1.3...main)

## v0.1.2...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.1.2...main)

## v0.1.1...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.1.1...main)

### 🏡 Chore

- Clearer license ([217f103](https://github.com/harlan-zw/nuxt-skew-protection/commit/217f103))
- Clearer license ([93ff9fe](https://github.com/harlan-zw/nuxt-skew-protection/commit/93ff9fe))
- Bumpp ([e6dc591](https://github.com/harlan-zw/nuxt-skew-protection/commit/e6dc591))
- Sync ([0544489](https://github.com/harlan-zw/nuxt-skew-protection/commit/0544489))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.0...main

[compare changes](https://github.com/harlan-zw/nuxt-skew-protection/compare/v0.1.0...main)

### 🏡 Chore

- Clean up ([39f9141](https://github.com/harlan-zw/nuxt-skew-protection/commit/39f9141))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## ...main


### 💅 Refactors

- Simplify architecture by removing provider abstraction layer ([4c1887f](https://github.com/harlan-zw/nuxt-skew-protection/commit/4c1887f))
- Move test/cloudflare to test/fixtures/cloudflare ([fc2178b](https://github.com/harlan-zw/nuxt-skew-protection/commit/fc2178b))

### 🏡 Chore

- Progress commit ([e96365a](https://github.com/harlan-zw/nuxt-skew-protection/commit/e96365a))
- Progress commit ([2a9bf32](https://github.com/harlan-zw/nuxt-skew-protection/commit/2a9bf32))
- Version maanger fixes ([2aab3d5](https://github.com/harlan-zw/nuxt-skew-protection/commit/2aab3d5))
- Progress ([4d2e82b](https://github.com/harlan-zw/nuxt-skew-protection/commit/4d2e82b))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
