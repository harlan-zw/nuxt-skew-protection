import type { CookieSerializeOptions } from 'cookie-es'
import type { SkewAdapter } from './runtime/adapters/types'
import type { NuxtSkewProtectionRuntimeConfig } from './runtime/types'
import type { VersionManifest } from './utils/version-manager.ts'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import {
  addComponent,
  addImports,
  addNitroPlugin,
  addPlugin,
  addServerHandler,
  addTemplate,
  addTypeTemplate,
  createResolver,
  defineNuxtModule,
  getNitroVersion,
  hasNuxtModule,
  resolvePath,
  tryResolveModule,
} from '@nuxt/kit'
import { colors } from 'consola/utils'
import { renderNitroTypeAugmentations, setupNitroRuntimeCompatibility, setupRuntimeAliases } from 'nuxtseo-shared/kit'
import { relative } from 'pathe'
import { isStaticPreset, resolveNitroPreset } from './kit.ts'
import { logger } from './logger.ts'
import { resolveBundleAssets, resolveDefaultUpdateStrategy } from './provider-defaults.ts'
import { resolveBasePath, resolveBuildAssetsPath, resolveCookieName, toServerRoute } from './resolve-base-path.ts'
import { cachingRouteRules, htmlCacheCapability, skewCacheCeilingSeconds } from './runtime/server/utils/html-cache-policy.ts'
import { resolveBuildTimeDriver } from './unstorage/utils.ts'
import { isSkewAdapter } from './utils.ts'
import {
  createCloudflareAssetProtectionPlugin,
  withoutCloudflareAssetProtectionPlugin,
} from './utils/cloudflare-cache-protection.ts'
import { withCloudflareBuildAssetRouting } from './utils/cloudflare-routing.ts'
import { createAssetManager } from './utils/version-manager.ts'

export interface ModuleOptions {
  /**
   * Storage configuration for versioned assets
   */
  storage?: (Record<string, any> & {
    driver: string
    /** Enable abandoned-upload cleanup only when reads reflect completed writes immediately. */
    readConsistency?: 'strong' | 'eventual'
  })
  /**
   * How long to retain old versions (in days)
   * @default 30
   */
  retentionDays?: number
  /**
   * Maximum number of versions to retain
   * @default 10
   */
  maxNumberOfVersions?: number
  /**
   * Strategy for checking for version updates
   * - 'polling': Nuxt's native polling of builds/latest.json (default)
   * - 'sse': Use Server-Sent Events for real-time updates
   * - 'ws': Use WebSocket (requires experimental.websocket and a Durable Object on Cloudflare)
   * - SkewAdapter: Third-party WebSocket provider (Pusher, Ably)
   * @default 'polling'
   */
  updateStrategy?: 'polling' | 'sse' | 'ws' | SkewAdapter
  /**
   * Path prefix for the module's runtime endpoints (`/ws`, `/sse`, `/health`,
   * `/route`, `/subscribe-stats`, `/admin/stats`).
   *
   * Defaults to `/__skew`. Set a sub-path when the app is path-routed behind a
   * worker that only owns part of the host (e.g. a Pro dashboard mounted under
   * `/pro/*` on a host shared with a marketing app): use `/pro/__skew` so the
   * websocket/health requests resolve to this worker's deployment instead of
   * leaking to the sibling app that owns the host route.
   *
   * This is the full public path, including `app.baseURL`. When unset, it is
   * auto-detected: `app.baseURL: '/app/'` gives `/app/__skew`.
   * @default '/__skew'
   */
  basePath?: string
  /**
   * Cookie configuration for storing deployment version
   */
  cookie?: false | Omit<CookieSerializeOptions, 'encode'> & {
    /**
     * Cookie name for storing deployment version.
     *
     * Defaults to `__nkpv`, suffixed with the mount point for a path-routed app
     * (e.g. `/pro/*` → `__nkpv_pro`) so apps sharing a host don't clobber each
     * other's cookie. Set this to override the derived name.
     * @default '__nkpv' (or `__nkpv_<mount>` when path-routed)
     */
    name?: string
  }
  /**
   * Bundle old deployment assets to support users on previous versions.
   * When enabled, old build assets are stored and served to users who haven't refreshed.
   * @default true, or false when native Vercel Skew Protection is active
   * @note Automatically disabled when using a CDN URL or native Vercel Skew Protection
   */
  bundleAssets?: boolean
  /**
   * Track loaded chunks with a service worker. Disable for apps sharing an origin.
   * @default true
   */
  serviceWorker?: boolean
  /**
   * Enable or disable the module
   * @default true
   */
  enabled: boolean
  /**
   * Enable debug logging
   * @default false
   */
  debug?: boolean
  /**
   * Enable connection tracking to monitor active SSE/WebSocket connections
   * Exposes useActiveConnections() composable with real-time stats
   * @default false
   */
  connectionTracking?: boolean
  /**
   * Track which routes users are currently viewing
   * Requires connectionTracking to be enabled
   * @default false
   */
  routeTracking?: boolean
  /**
   * Track IP addresses of connected users
   * Requires connectionTracking to be enabled
   * Privacy note: IPs are only stored in memory and exposed via stats
   * @default false
   */
  ipTracking?: boolean
  /**
   * How to handle outdated chunks.
   * - 'prompt': Show notification, let user decide (default)
   * - 'immediate': Reload immediately when chunks are invalidated
   * - 'idle': Reload after 60 seconds without user input, or when the tab is hidden
   * - false: Disable automatic handling, use hooks for custom logic
   * @default 'prompt'
   */
  reloadStrategy?: 'prompt' | 'immediate' | 'idle' | false
  /**
   * Coordinate version updates across browser tabs via BroadcastChannel.
   * When enabled, a version update detected in one tab notifies all others.
   * Visible tabs share one push connection when connection tracking is disabled.
   * @default true
   */
  multiTab?: boolean
}

export interface ModulePublicRuntimeConfig {
  skewProtection: NuxtSkewProtectionRuntimeConfig
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-skew-protection',
    compatibility: {
      nuxt: '^4.6.0 || ^5.0.0-0',
    },
    configKey: 'skewProtection',
  },
  moduleDependencies: {
    '@nuxtjs/robots': {
      version: '>=7.0.0',
      optional: true,
    },
    'nuxt-site-config': {
      version: '>=5.0.0',
      optional: true,
    },
    // Nuxt resolves a bare name from the app root when `modules` receives the imported module
    // function, so name the copy this package installs.
    [fileURLToPath(import.meta.resolve('nuxtseo-shared'))]: {
      version: '>=6.0.0',
    },
  },
  defaults: {
    retentionDays: 30,
    maxNumberOfVersions: 10,
    cookie: {
      // `name` intentionally omitted — derived from the mount point in setup
      // (`resolveCookieName`) so path-routed apps get a distinct cookie. An
      // explicit `cookie.name` overrides it.
      path: '/',
      sameSite: 'lax' as const,
      maxAge: 60 * 60 * 24 * 7, // 7 days
    },
    storage: {
      driver: 'fs-lite',
      base: 'node_modules/.cache/nuxt-seo/skew-protection',
    },
    debug: false,
    reloadStrategy: 'prompt',
    multiTab: true,
  },
  async setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)
    const { version } = JSON.parse(await readFile(resolver.resolve('../package.json'), 'utf8')) as { version: string }
    logger.level = (options.debug || nuxt.options.debug)
      ? 4
      : 3
    // `enabled: false` keeps the composable, component, types and aliases, so
    // app code that uses them still compiles. It registers no runtime, in dev
    // or in production, and the composable reports no updates.
    const enabled = options.enabled !== false
    if (!enabled)
      logger.debug('The module is disabled. Only the composable, component and types are registered.')
    // Every update strategy ends at `builds/latest.json`, and the build writes
    // the retained versions into it. Without the app manifest, that file does
    // not exist. The module then keeps its composable, component and types, so
    // app code still compiles (Storybook, `nuxt prepare`). It registers no
    // production runtime. Dev helpers do not read the manifest, so they stay.
    const appManifest = nuxt.options.experimental.appManifest !== false
    if (enabled && !appManifest) {
      const message = '`experimental.appManifest` is false, so skew protection is off. Set `experimental.appManifest: true` to turn it on, or set `skewProtection: { enabled: false }` to hide this warning.'
      if (nuxt.options._prepare)
        logger.debug(message)
      else
        logger.warn(message)
    }
    const nitroCompatibility = setupNitroRuntimeCompatibility(nuxt)
    setupRuntimeAliases({
      namespace: '#skew-protection',
      app: resolver.resolve('./runtime/app'),
      server: resolver.resolve('./runtime/server'),
    }, nuxt)
    nuxt.hook('nitro:config', (nitroConfig) => {
      if (getNitroVersion(nuxt) === 3) {
        const nativeConfig = nitroConfig as unknown as { noExternals?: boolean | (string | RegExp)[] }
        if (nativeConfig.noExternals !== true) {
          nativeConfig.noExternals = [
            ...nativeConfig.noExternals || [],
            'nuxt-skew-protection',
          ]
        }
      }
      else {
        const externals = nitroConfig.externals ||= {}
        externals.inline ||= []
        externals.inline.push(resolver.resolve('./runtime'))
      }
    })
    nuxt.options.alias['#skew-protection/bot-detection'] = resolver.resolve('./runtime/app/utils/bot-detection-none')
    nuxt.options.alias['#skew-protection/site-config'] = resolver.resolve('./runtime/server/utils/site-config-none')
    nuxt.hook('modules:done', () => {
      if (hasNuxtModule('@nuxtjs/robots'))
        nuxt.options.alias['#skew-protection/bot-detection'] = resolver.resolve('./runtime/app/utils/bot-detection-robots')
      if (hasNuxtModule('nuxt-site-config'))
        nuxt.options.alias['#skew-protection/site-config'] = resolver.resolve('./runtime/server/utils/site-config-installed')
    })

    // Resolve the endpoint prefix. When `basePath` isn't set explicitly it's
    // auto-detected from the app mount point (absolute `buildAssetsDir` parent,
    // then `app.baseURL`), so a path-routed worker like a `/pro/*` dashboard
    // gets `/pro/__skew` with zero config. See resolveBasePath.
    const explicitBasePath = options.basePath
    const basePathExplicit = !!explicitBasePath
    const basePath = resolveBasePath({ basePath: explicitBasePath, app: nuxt.options.app })
    options.basePath = basePath
    if (explicitBasePath && basePath !== resolveBasePath({ basePath: explicitBasePath }))
      logger.warn(`\`basePath\` ${explicitBasePath} is outside \`app.baseURL\`. The module uses ${basePath}.`)
    logger.debug(`Endpoints mounted at ${basePath}/* (${basePathExplicit ? 'explicit' : 'auto-detected'})`)
    // Nitro mounts handlers relative to `app.baseURL`; `basePath` is the public path.
    const skewRoute = (endpoint: string) => toServerRoute(`${basePath}${endpoint}`, nuxt.options.app.baseURL)

    // Derive a per-mount cookie name so path-routed apps sharing a host don't
    // clobber each other's version cookie (explicit `cookie.name` wins).
    if (options.cookie !== false) {
      options.cookie = options.cookie || {}
      options.cookie.name = resolveCookieName(options.cookie.name, basePath)
    }

    // v1 migration: accept old config names with deprecation warnings
    const rawOptions = (nuxt.options as any).skewProtection || {}
    if ('bundlePreviousDeploymentChunks' in rawOptions) {
      logger.warn('`bundlePreviousDeploymentChunks` is deprecated, use `bundleAssets` instead. See https://nuxtseo.com/docs/skew-protection/releases/v1')
      if (!('bundleAssets' in rawOptions)) {
        options.bundleAssets = rawOptions.bundlePreviousDeploymentChunks
      }
    }

    const bundleAssetsResolution = resolveBundleAssets(options)
    options.bundleAssets = bundleAssetsResolution.bundleAssets
    if (enabled && bundleAssetsResolution._tag === 'vercel-native') {
      logger.info('Vercel Skew Protection detected. Persistent asset storage is disabled. Build metadata tracking remains enabled. Set `bundleAssets: true` to override.')
    }

    nuxt.hooks.hook('nuxt-seo-pro:modules' as any, (modules: any[]) => {
      const mod = modules.find((m: any) => m.name === 'nuxt-skew-protection')
      if (mod) {
        mod.features = {
          updateStrategy: options.updateStrategy || 'polling',
          reloadStrategy: options.reloadStrategy || 'prompt',
          multiTab: options.multiTab !== false,
          connectionTracking: !!options.connectionTracking,
          bundleAssets: options.bundleAssets !== false,
        }
      }
    })
    // Add runtime config for client access to module options
    nuxt.options.runtimeConfig.public = nuxt.options.runtimeConfig.public || {}
    if (enabled && options.routeTracking && !options.connectionTracking) {
      logger.warn('`routeTracking` requires `connectionTracking: true`. Route tracking will be disabled.')
    }
    if (enabled && options.ipTracking && !options.connectionTracking) {
      logger.warn('`ipTracking` requires `connectionTracking: true`. IP tracking will be disabled.')
    }

    // Detect Nitro preset
    const nitroPreset = resolveNitroPreset(nuxt.options.nitro)
    const usesCloudflareAssets = nitroPreset === 'cloudflare-module' || nitroPreset === 'cloudflare-durable'
    const usesDurableObject = nitroPreset === 'cloudflare-durable'
      || (nitroPreset === 'cloudflare-module' && getNitroVersion(nuxt) === 3)
    const buildAssetsPath = resolveBuildAssetsPath(nuxt.options.app)
    const recoveryPath = `${basePath}/asset`

    // @ts-expect-error untyped
    nuxt.options.runtimeConfig.public.skewProtection = {
      basePath,
      assetRecovery: usesCloudflareAssets
        ? {
            _tag: 'cloudflare',
            buildAssetsPath,
            recoveryPath,
          }
        : { _tag: 'disabled' },
      cookie: options.cookie as Required<NuxtSkewProtectionRuntimeConfig['cookie']>,
      debug: options.debug,
      enabled,
      connectionTracking: options.connectionTracking,
      routeTracking: options.connectionTracking && options.routeTracking,
      ipTracking: options.connectionTracking && options.ipTracking,
      reloadStrategy: options.reloadStrategy ?? 'prompt',
      multiTab: options.multiTab ?? true,
      version,
    } as Required<NuxtSkewProtectionRuntimeConfig>

    // Detect NuxtHub and guide users on KV configuration
    const isNuxtHub = hasNuxtModule('@nuxthub/core')
    if (enabled && isNuxtHub && options.storage?.driver === 'cloudflare-kv-binding' && !options.storage.namespaceId) {
      logger.error('NuxtHub detected with cloudflare-kv-binding driver but no namespaceId configured.')
      logger.info('Learn more: https://nuxtseo.com/docs/skew-protection/guides/cloudflare')
      throw new Error('namespaceId required for cloudflare-kv-binding driver with NuxtHub')
    }

    // Add Nuxt TypeScript types
    addTypeTemplate({
      filename: 'types/nuxt-skew-protection.d.ts',
      getContents: () => `// Generated by nuxt-skew-protection
import type { ChunksOutdatedPayload, SkewAdapterConfig, SkewConnection, SkewSSEConfig, SkewVersionDetection, SkewWebSocketConfig } from '#skew-protection/app/types'

declare module '#app' {
  interface RuntimeNuxtHooks {
    'skew:chunks-outdated': (payload: ChunksOutdatedPayload) => void | Promise<void>
    'skew:message': (message: { type: string, [key: string]: unknown }) => void | Promise<void>
    'skew:ws:config': (config: SkewWebSocketConfig) => void | Promise<void>
    'skew:sse:config': (config: SkewSSEConfig) => void | Promise<void>
    'skew:adapter:config': (config: SkewAdapterConfig) => void | Promise<void>
  }
  interface NuxtApp {
    $skewConnection?: SkewConnection
    _skewStatsSubscribed?: boolean
    _skewVersionDetection?: SkewVersionDetection
  }
  interface NuxtAppManifestMeta {
    skewProtection?: {
      versions?: Record<string, {
        timestamp: string
      }>
    }
  }
}

declare module 'nuxt/app' {
  interface RuntimeNuxtHooks {
    'skew:chunks-outdated': (payload: ChunksOutdatedPayload) => void | Promise<void>
    'skew:message': (message: { type: string, [key: string]: unknown }) => void | Promise<void>
    'skew:ws:config': (config: SkewWebSocketConfig) => void | Promise<void>
    'skew:sse:config': (config: SkewSSEConfig) => void | Promise<void>
    'skew:adapter:config': (config: SkewAdapterConfig) => void | Promise<void>
  }
  interface NuxtApp {
    $skewConnection?: SkewConnection
    _skewStatsSubscribed?: boolean
    _skewVersionDetection?: SkewVersionDetection
  }
  interface NuxtAppManifestMeta {
    skewProtection?: {
      versions?: Record<string, {
        timestamp: string
      }>
    }
  }
}

export type { ChunksOutdatedPayload, SkewAdapterConfig, SkewConnection, SkewSSEConfig, SkewWebSocketConfig }
`,
    }, { nuxt: true })

    // Add Nitro TypeScript types (separate for tree-shaking)
    addTypeTemplate({
      filename: 'types/nuxt-skew-protection-nitro.d.ts',
      getContents: () => {
        const nitroTypes = renderNitroTypeAugmentations(nitroCompatibility, {
          eventContext: `/** Client's deployment version from skew protection cookie */
skewVersion?: string`,
          runtimeHooks: `'skew:connection:open': (payload: {
      id: string
      version: string
      route?: string
      ip?: string
      send: (data: unknown) => void
      peer?: unknown
    }) => void
    'skew:connection:route-update': (payload: { id: string, route: string, peer?: unknown }) => void
    'skew:connection:close': (payload: { id: string, peer?: unknown }) => void
    /** event is an HTTP event for SSE, or headers for WebSocket connections. */
    'skew:subscribe-stats': (payload: { id: string, peer?: unknown, event?: RequestEvent | ${nitroCompatibility.eventType} | { headers?: Headers } }) => void
    /** event is an HTTP event for SSE, or headers for WebSocket connections. */
    'skew:authorize-stats': (payload: { id?: string, event?: RequestEvent | ${nitroCompatibility.eventType} | { headers?: Headers }, authorize: () => void }) => void
    'skew:stats': (callback: (stats: { total: number, versions: Record<string, number>, routes: Record<string, number> }) => void) => void`,
        })
        return `// Generated by nuxt-skew-protection

import type { RequestEvent } from 'nuxt/server'

${nitroTypes}

export {}
`
      },
    }, { nuxt: true, nitro: true })

    addComponent({
      name: 'SkewNotification',
      filePath: resolver.resolve(`./runtime/app/components/SkewNotification.vue`),
    })

    // add useSkewProtection composable import
    addImports({
      name: 'useSkewProtection',
      from: resolver.resolve('./runtime/app/composables/useSkewProtection'),
    })

    // add useActiveConnections composable when connection tracking is enabled
    if (options.connectionTracking) {
      addImports({
        name: 'useActiveConnections',
        from: resolver.resolve('./runtime/app/composables/useActiveConnections'),
      })

      // Add Nitro plugin for connection tracking (tree-shakable)
      if (enabled && (nuxt.options.dev || appManifest)) {
        const connectionTrackingPlugin = usesDurableObject
          ? './runtime/server/plugins/connection-tracking-cloudflare-durable'
          : './runtime/server/plugins/connection-tracking'
        addNitroPlugin(resolver.resolve(connectionTrackingPlugin))
      }
    }

    // add aliases for nuxt-skew-protection types and server
    nuxt.options.alias['#skew-protection'] = resolver.resolve('./runtime')
    nuxt.options.alias['nuxt-skew-protection/server'] = resolver.resolve('./runtime/server')

    // Dev mode: add WS plugin for connectionTracking
    if (enabled && nuxt.options.dev && options.connectionTracking) {
      if (nuxt.options.nitro?.experimental?.websocket) {
        addServerHandler({
          route: skewRoute('/ws'),
          handler: resolver.resolve('./runtime/server/routes/__skew/ws'),
        })
        addServerHandler({
          route: skewRoute('/subscribe-stats'),
          method: 'post',
          handler: resolver.resolve('./runtime/server/routes/__skew/subscribe-stats.post'),
        })
        if (options.routeTracking) {
          addServerHandler({
            route: skewRoute('/route'),
            method: 'post',
            handler: resolver.resolve('./runtime/server/routes/__skew/route.post'),
          })
        }
        addPlugin(resolver.resolve('./runtime/app/plugins/check-updates-websocket.client'))
      }
      else {
        logger.warn('connectionTracking in dev mode requires `nitro.experimental.websocket: true`')
      }
    }

    // Multi-tab + auto-reload in dev mode
    if (enabled && nuxt.options.dev && (options.multiTab !== false || (options.reloadStrategy && options.reloadStrategy !== 'prompt'))) {
      addPlugin({
        src: resolver.resolve('./runtime/app/plugins/multi-tab.client'),
        mode: 'client',
      })
    }

    // DevTools integration (dev mode only)
    if (enabled && nuxt.options.dev) {
      const { setupDevToolsUI } = await import('./build/devtools.ts')
      setupDevToolsUI(resolver.resolve, nuxt)
    }

    // Check cache windows against the configured age limit in `nuxt dev` too.
    // The build also checks whether pruning shortened the window.
    // These checks describe the production build, so they need the manifest.
    if (enabled && appManifest) {
      const onVercel = resolveNitroPreset(nuxt.options.nitro)?.includes('vercel')
        || process.env.VERCEL_SKEW_PROTECTION_ENABLED === '1'
      // What the app has already asked shared caches to keep. Empty means the
      // app declares no HTML caching in its config, which is what keeps every
      // message below quiet for everyone who is not caching documents.
      const publicAssetBaseURLs = (nuxt.options.nitro.publicAssets ?? [])
        .flatMap(asset => asset && typeof asset.baseURL === 'string'
          ? [asset.baseURL]
          : [])
      const caching = cachingRouteRules(nuxt.options.routeRules ?? {}, publicAssetBaseURLs)

      if (onVercel) {
        // Vercel pins each document to a deployment with the `__vdpl` cookie,
        // and a shared cache will not store a response that sets one. The two
        // designs cannot both hold: one wants a cookie per document, the other
        // wants one document for everyone.
        //
        // Nothing is registered in this branch. An earlier revision printed
        // this warning and installed the plugin anyway, which then stripped
        // `__vdpl` and broke the mechanism the warning said it would not touch.
        if (caching.length) {
          logger.warn(`${caching.length} route rule${caching.length > 1
            ? 's'
            : ''} ask a shared cache to store HTML. That cannot work with Vercel Skew Protection. When it is on, Nitro adds a \`__vdpl\` cookie to every document. Shared caches skip any response that sets a cookie.`)
        }
      }
      else {
        // Registered whether or not a route rule declares caching. The plugin
        // reads the response, so it also covers a `cache-control` set by a
        // handler or a nitro plugin, which nothing here can see. It costs two
        // header reads on responses that are not documents.
        addNitroPlugin(resolver.resolve(getNitroVersion(nuxt) === 3
          ? './runtime/server/plugins/html-cache-headers-nitro3'
          : './runtime/server/plugins/html-cache-headers'))

        if (caching.length) {
          // Mirrors `version-manager.ts`, which falls back to 7 rather than to
          // the declared default. Reading 0 here while retention actually keeps
          // a week produced a warning quoting a ceiling six days too small.
          const ceiling = skewCacheCeilingSeconds(options.retentionDays || 7)

          // Nothing is printed for a rule that fits within retention and names
          // a shared cache outright. A line on every build and every `nuxt dev`
          // start is noise once the author has read it.
          //
          // Point at the route rule the author wrote, not at the config in
          // general. Reading their own rules is the only way to do that.
          for (const { route, seconds, source, fromMaxAgeAlone } of caching) {
            if (seconds > ceiling)
              logger.warn(`routeRules['${route}'] (${source}) caches a document for ${seconds}s. Retention only keeps a build for ${ceiling}s. The cached document will outlive its chunks. Lower the window to ${ceiling}s or less.`)

            // `s-maxage` says CDN and nothing else. `max-age` alone may have
            // meant the browser, and the author then loses `isClientOutdated`
            // on this route without ever asking for shared caching. With
            // `cookie: false`, the `@nuxtjs/seo` default, there is no cookie to
            // lose.
            if (fromMaxAgeAlone && options.cookie !== false)
              logger.warn(`routeRules['${route}'] caches documents with \`max-age\` and no \`s-maxage\`. The version cookie is dropped there, so \`isClientOutdated\` falls back to the build id. Use \`s-maxage\` for CDN caching, or \`private\` if you meant browser caching only.`)
          }
        }

        // Tell any module that forces `no-store` on HTML what this one can
        // promise. `@harlan-zw/nuxt-cloudflare` reads it at `nitro:config`,
        // which runs after every module's `setup`, so publishing here cannot
        // race. An array because more than one module may be able to promise
        // something, and the consumer is expected to take the weakest.
        //
        // Published in `setup` rather than at `modules:done`. It used to wait
        // because the answer depended on the nitro preset, which a module
        // installing after this one may set. It no longer reads the preset.
        {
          const capability = htmlCacheCapability({
            retentionDays: options.retentionDays || 7,
            maxNumberOfVersions: options.maxNumberOfVersions ?? 10,
            // No preset gate. Retained chunks are restored before nitro seals
            // its public asset manifest (#48), so they resolve wherever the
            // build is served from. `bundleAssets: false` or no storage means
            // nothing was stored, and a retained-chunk promise would be a lie
            // however long the window.
            assetRecovery: Boolean(options.bundleAssets) && Boolean(options.storage),
          })
          // No early return here. This block runs in `setup`, so returning
          // would abandon every registration after it, the module's own routes
          // included.
          if (capability) {
            const published = nuxt.options.runtimeConfig.htmlCacheCapabilities
            nuxt.options.runtimeConfig.htmlCacheCapabilities = [
              ...(Array.isArray(published)
                ? published
                : []),
              capability,
            ]
          }
          // Only worth saying to an app that is actually caching documents.
          // Everyone else has nothing riding on the guarantee.
          else if (caching.length) {
            logger.warn('Route rules ask a shared cache to store HTML. This build keeps no previous assets. A cached document will 404 its chunks after the next deploy. Set `bundleAssets` and `storage` to keep them.')
          }
        }
      }
    }

    // Skip production setup in dev mode, when disabled, and without the app manifest
    if (enabled && !nuxt.options.dev && appManifest) {
      // Detect platform at build time (reuse nitroPreset from above)
      const isCloudflareRuntime = nitroPreset?.includes('cloudflare')
      const isStatic = isStaticPreset(nuxt)

      if (nitroPreset === 'cloudflare-module' || nitroPreset === 'cloudflare-durable') {
        // Nitro returns static assets before H3 hooks run. Decorate the Worker
        // entry so changes to Nitro's private adapter source do not affect us.
        nuxt.hook('nitro:config', (nitroConfig) => {
          nitroConfig.cloudflare ||= {}
          nitroConfig.cloudflare.wrangler ||= {}
          nitroConfig.cloudflare.wrangler.assets ||= {}
          nitroConfig.cloudflare.wrangler.assets.run_worker_first = withCloudflareBuildAssetRouting(
            nitroConfig.cloudflare.wrangler.assets.run_worker_first,
            buildAssetsPath,
          )
          nitroConfig.rollupConfig ||= {}
          const existingPlugins = nitroConfig.rollupConfig.plugins
          nitroConfig.rollupConfig.plugins = [
            ...(Array.isArray(existingPlugins)
              ? existingPlugins
              : existingPlugins
                ? [existingPlugins]
                : []),
            createCloudflareAssetProtectionPlugin({
              buildAssetsPath,
              recoveryPath,
              runtimeHelperId: resolver.resolve('./runtime/server/utils/cloudflare-asset-fetch'),
            }),
          ]
        })
        nuxt.hook('nitro:init', (nitro) => {
          nitro.hooks.hook('prerender:config', (prerenderConfig) => {
            const plugins = prerenderConfig.rollupConfig?.plugins
            if (Array.isArray(plugins))
              prerenderConfig.rollupConfig!.plugins = withoutCloudflareAssetProtectionPlugin(plugins)
          })
        })
      }

      // Determine resolved strategy
      const isAdapter = isSkewAdapter(options.updateStrategy)
      let resolvedStrategy: 'polling' | 'sse' | 'ws' | 'adapter' = 'polling'

      if (isAdapter) {
        resolvedStrategy = 'adapter'
      }
      else if (options.updateStrategy === 'ws') {
        resolvedStrategy = 'ws'
      }
      else if (options.updateStrategy === 'sse') {
        resolvedStrategy = 'sse'
      }
      else if (!options.updateStrategy) {
        resolvedStrategy = resolveDefaultUpdateStrategy({ isStatic, nitroPreset })
      }

      // Validate strategy compatibility with static generation
      if (isStatic && resolvedStrategy !== 'polling' && resolvedStrategy !== 'adapter') {
        logger.warn(`Strategy "${resolvedStrategy}" requires a server but static generation detected. Falling back to polling.`)
        resolvedStrategy = 'polling'
      }

      // Nitro's Vercel presets own the `__vdpl` cookie. They add it as a
      // route header in `.vercel/output/config.json` when Vercel sets
      // `VERCEL_SKEW_PROTECTION_ENABLED`, which also covers prerendered pages.
      // Setting it again from a server handler duplicated the header, and
      // set it when skew protection was off, which stops Vercel's CDN from
      // caching the document. Only nitropack 2's `vercel-edge` preset leaves
      // the option unset, so give it the same default as the other presets.
      if (nitroPreset === 'vercel-edge') {
        nuxt.hook('nitro:config', (nitroConfig) => {
          const vercelConfig = (nitroConfig as { vercel?: { skewProtection?: boolean } }).vercel ||= {}
          vercelConfig.skewProtection ??= !!process.env.VERCEL_SKEW_PROTECTION_ENABLED
        })
      }

      if (options.cookie !== false) {
        addServerHandler({
          handler: resolver.resolve('./runtime/server/middleware/set-skew-protection-cookie'),
          middleware: true,
        })
      }

      // Health check endpoint
      if (!isStatic) {
        addServerHandler({
          route: skewRoute('/health'),
          method: 'get',
          handler: resolver.resolve('./runtime/server/routes/__skew/health.get'),
        })
      }

      // Admin stats endpoint for nuxtseo.com dashboard (requires connectionTracking)
      if (options.connectionTracking && !isStatic) {
        addServerHandler({
          route: skewRoute('/admin/stats'),
          method: 'get',
          handler: resolver.resolve('./runtime/server/routes/__skew/admin/stats.get'),
        })
      }

      nuxt.hook('modules:done', () => {
        // PWA workers can register during the same first page load. Waiting for
        // all modules avoids that race regardless of module installation order.
        if (options.serviceWorker === false || hasNuxtModule('@vite-pwa/nuxt') || hasNuxtModule('@nuxtjs/pwa'))
          return
        addPlugin({
          src: resolver.resolve('./runtime/app/plugins/sw-track-user-modules.client'),
          mode: 'client',
        })
      })

      // Multi-tab coordination and auto-reload handling
      if (options.multiTab !== false || (options.reloadStrategy && options.reloadStrategy !== 'prompt')) {
        const idleReloadPath = relative(nuxt.options.srcDir, resolver.resolve('./runtime/app/utils/wait-for-idle-reload'))
        nuxt.hook('build:manifest', (manifest) => {
          // The SSR renderer prefetches dynamic imports by default.
          const idleReload = manifest[`${idleReloadPath}.js`] ?? manifest[`${idleReloadPath}.ts`]
          if (idleReload)
            idleReload.prefetch = false
        })
        addPlugin({
          src: resolver.resolve('./runtime/app/plugins/multi-tab.client'),
          mode: 'client',
        })
      }

      // allow us to use the non-transpiled version of the service worker from the module or root dir
      let swPath = resolver.resolve('./sw')
      if (!existsSync(swPath)) {
        // fallback to root dir
        swPath = resolver.resolve('../sw')
      }
      // Add service worker as public asset
      nuxt.options.nitro = nuxt.options.nitro || {}
      nuxt.options.nitro.publicAssets = nuxt.options.nitro.publicAssets || []
      if (options.serviceWorker !== false) {
        nuxt.options.nitro.publicAssets.push({
          dir: swPath,
          maxAge: 0, // Service workers should not be cached
        })
      }

      // Build metadata is required by chunk invalidation, even when providers retain asset bytes.
      if (options.storage) {
        const buildId = nuxt.options.runtimeConfig.app.buildId ||= nuxt.options.buildId
        let assetManager: ReturnType<typeof createAssetManager>
        let outputPublicDir: string | undefined
        let publishedManifest: VersionManifest | undefined

        // `nitro:build:public-assets`, not `compiled`. Nitro freezes the public
        // asset manifest into `nitro.mjs` while rollup runs, and the node-server
        // family serves only what is in it: a chunk restored afterwards sits in
        // `.output/public` and 404s. Measured on node-server, 3 of 10 restored
        // assets were unreachable. This hook runs at `rollup:before`, after
        // `copyPublicAssets` and after prerendering, so the restored files are
        // present when nitro globs the directory.
        nuxt.hook('nitro:build:public-assets', async (nitro) => {
          // Use publicDir directly - handles different nitro preset structures (Netlify, Vercel, etc.)
          const publicDir = nitro.options.output.publicDir
          outputPublicDir = publicDir

          assetManager = createAssetManager({
            ...options,
            buildAssetsDir: nuxt.options.app.buildAssetsDir,
            persistAssets: options.bundleAssets !== false,
            readConsistency: options.storage?.readConsistency,
            driver: await resolveBuildTimeDriver(options.storage!, nitro.options),
          })

          // Get list of assets from build
          const assets = await assetManager.getAssetsFromBuild(publicDir)

          if (options.bundleAssets) {
            // Get release info for logging
            const manifest = await assetManager.getManifest()
            const totalReleases = Object.keys(manifest.versions).length + (manifest.versions[buildId] ? 0 : 1)
            const timestamps = Object.values(manifest.versions).map(v => new Date(v.timestamp).getTime())
            const oldestTimestamp = Math.min(Date.now(), ...timestamps)
            const daysSince = Math.floor((Date.now() - oldestTimestamp) / (1000 * 60 * 60 * 24))
            const timeInfo = daysSince > 0
              ? `${daysSince} day${daysSince > 1
                ? 's'
                : ''} ago`
              : 'today'

            // Store assets in configured storage (can be slow with many assets)
            const storageInfo = options.storage!.base && ['fs', 'fs-lite'].includes(options.storage!.driver)
              ? `${colors.green(options.storage!.driver)} ${colors.gray(`(${options.storage!.base})`)}`
              : colors.green(options.storage!.driver)
            if (totalReleases === 1 && ['fs', 'fs-lite'].includes(options.storage!.driver)) {
              logger.info('Initialized local storage with its first release.')
            }
            else if (totalReleases === 1) {
              logger.warn(`No previous versions found in storage. This is either the first deployment or storage is misconfigured. https://nuxtseo.com/docs/skew-protection/storage-configuration`)
            }
            else {
              logger.log(`Storing ${colors.yellow(assets.length.toString())} assets for ${colors.cyan(buildId.slice(0, 8))} (${totalReleases} releases, oldest from ${timeInfo}) [${storageInfo}]`)
            }

            const pruned = await assetManager.publishBuild(buildId, publicDir, assets)
              .catch((error: unknown) => {
                logger.error(`Failed to store assets:`, error instanceof Error
                  ? error.message
                  : error)
                throw error
              })

            if (pruned) {
              const publicAssetBaseURLs = (nitro.options.publicAssets ?? []).flatMap(asset => asset.baseURL ?? [])
              const caching = cachingRouteRules(nitro.options.routeRules, publicAssetBaseURLs)
              for (const { route, seconds, source } of caching) {
                if (seconds > pruned.seconds) {
                  logger.warn(`routeRules['${route}'] (${source}) caches HTML for ${seconds}s. Asset retention pruned build ${pruned.buildId} only ${pruned.seconds}s after its replacement. Later builds may lack chunks for that cached HTML. Increase asset retention or shorten the HTML cache window.`)
                }
              }
            }

            // Count versions (excluding current)
            const existingVersions = await assetManager.listExistingVersions()
            const versionCount = existingVersions.filter(v => v.id !== buildId).length

            logger.success(`Successfully stored ${assets.length} assets for latest release`)

            // Publication has restored retained assets into the public directory.
            if (versionCount > 0) {
              // Read post-deduplication counts.
              const updatedManifest = await assetManager.getManifest()
              let totalAssets = 0
              const versionSizes: string[] = []

              for (const [vId, vData] of Object.entries(updatedManifest.versions)) {
                if (vId !== buildId) {
                  totalAssets += vData.assets.length
                  versionSizes.push(`${vId.slice(0, 8)}:${vData.assets.length}`)
                }
              }

              logger.log(`Restored build files from ${versionCount} release${versionCount > 1
                ? 's'
                : ''} (${totalAssets} assets) [${versionSizes.join(', ')}]`)
            }
          }
          else {
            await assetManager.publishBuild(buildId, publicDir, assets)
          }
          publishedManifest = await assetManager.getManifest()
        })

        // Nuxt's Nitro 3 Vite integration rewrites the app manifests from
        // their source after Nitro snapshots the public asset metadata.
        // Restore the augmented bytes after the build so the embedded
        // content length still matches the file served from disk.
        nuxt.hook('close', async () => {
          if (assetManager && outputPublicDir && publishedManifest) {
            await assetManager.augmentBuildMetadata(
              buildId,
              outputPublicDir,
              publishedManifest,
            )
          }
        })

        // Release storage connections on close.
        nuxt.hook('nitro:init', (nitro) => {
          nitro.hooks.hook('close', async () => {
            if (assetManager) {
              await assetManager.dispose()
            }
          })
        })
      }

      // Register update strategy plugins
      if (resolvedStrategy === 'adapter' && isAdapter) {
        const adapter = options.updateStrategy as SkewAdapter
        // Store serializable adapter info
        // @ts-expect-error extending runtime config
        nuxt.options.runtimeConfig.public.skewProtection.adapterName = adapter.name

        // Validate adapter config at build time
        const result = adapter.parseConfig(adapter.config)
        if (result._tag === 'Err')
          throw new Error(`${adapter.name} adapter config invalid: ${result.issues.join(', ')}`)

        const publicAdapterConfig = adapter.toPublicConfig(result.config)

        // Every adapter loads the same way: check its packages, bundle its web module, run its broadcast.
        for (const dependency of adapter.dependencies) {
          if (await tryResolveModule(dependency, nuxt.options.rootDir))
            continue
          const msg = `The ${adapter.name} adapter requires \`${dependency}\`. Install with: npx nypm add ${dependency}`
          if (!nuxt.options.dev && !nuxt.options._prepare)
            throw new Error(msg)
          logger.warn(msg)
        }

        const adapterWebEntry = await resolvePath(adapter.web)
        const template = addTemplate({
          filename: 'skew-adapter.mjs',
          getContents: () => `import { subscribe } from ${JSON.stringify(adapterWebEntry)}
export const config = ${JSON.stringify(publicAdapterConfig)}
export { subscribe }`,
        })
        nuxt.options.alias['#skew-adapter'] = template.dst

        addPlugin({
          src: resolver.resolve('./runtime/app/plugins/check-updates-adapter.client'),
          mode: 'client',
        })

        // Broadcast version update after build completes (not dev/prepare)
        if (!nuxt.options.dev && !nuxt.options._prepare) {
          nuxt.hook('close', async () => {
            const buildId = nuxt.options.runtimeConfig.app.buildId || nuxt.options.buildId
            const channel = (result.config as { channel?: string }).channel || 'skew-protection'
            logger.log(`Broadcasting update ${colors.cyan(buildId.slice(0, 8))} via ${colors.green(adapter.name)} (channel: ${colors.gray(channel)})`)
            await adapter.broadcast(result.config, buildId)
              .then(() => logger.success(`Broadcast complete`))
              .catch((err: Error) => logger.error(`Broadcast failed: ${err.message}`))
          })
        }
      }
      else if (resolvedStrategy === 'ws') {
        if (!nuxt.options.nitro?.experimental?.websocket) {
          logger.warn('You need to enable `experimental.websocket` in your Nitro config to use WebSockets. Falling back to polling.')
        }
        else if (isCloudflareRuntime && !usesDurableObject) {
          logger.warn('This Cloudflare preset cannot serve WebSocket updates. Use cloudflare-module on Nitro 3 or cloudflare-durable on Nitro 2. Falling back to polling.')
        }
        else {
          addServerHandler({
            route: skewRoute('/ws'),
            handler: resolver.resolve('./runtime/server/routes/__skew/ws'),
          })
          addPlugin(resolver.resolve('./runtime/app/plugins/check-updates-websocket.client'))
        }
      }
      else if (resolvedStrategy === 'sse') {
        if (isCloudflareRuntime) {
          logger.warn('SSE not supported on Cloudflare Workers (no persistent connections). Falling back to polling.')
        }
        else {
          addServerHandler({
            route: skewRoute('/sse'),
            handler: resolver.resolve('./runtime/server/routes/__skew/sse'),
          })
          // SSE is unidirectional so we need POST endpoints
          if (options.connectionTracking) {
            // Stats subscription endpoint
            addServerHandler({
              route: skewRoute('/subscribe-stats'),
              method: 'post',
              handler: resolver.resolve('./runtime/server/routes/__skew/subscribe-stats.post'),
            })
            // Route update endpoint
            if (options.routeTracking) {
              addServerHandler({
                route: skewRoute('/route'),
                method: 'post',
                handler: resolver.resolve('./runtime/server/routes/__skew/route.post'),
              })
            }
          }
          addPlugin({
            src: resolver.resolve('./runtime/app/plugins/check-updates-sse.client'),
            mode: 'client',
          })
        }
      }
    }
  },
})
