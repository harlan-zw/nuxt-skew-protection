import type { CookieSerializeOptions } from 'cookie-es'

export type AssetRecoveryConfig
  = | { _tag: 'disabled' }
    | {
      _tag: 'cloudflare'
      buildAssetsPath: string
      recoveryPath: string
    }

/**
 * Whether the platform routes this page's requests to the deployment that
 * served it. Vercel does this with the `__vdpl` cookie, so a version check must
 * leave cookies out to reach the current deployment.
 */
export type DeploymentPin
  = | { _tag: 'none' }
    | {
      _tag: 'vercel-cookie'
      /** Nuxt's `experimental.checkOutdatedBuildInterval`, in milliseconds. */
      pollInterval: number | false
    }

export interface NuxtSkewProtectionRuntimeConfig {
  /**
   * Path prefix for the module's runtime endpoints (`/ws`, `/sse`, `/health`,
   * `/route`, `/subscribe-stats`, `/admin/stats`). Defaults to `/__skew`. Set a
   * sub-path (e.g. `/pro/__skew`) when the app is path-routed behind a worker
   * that only owns part of the host, so the endpoints resolve to this app.
   * It is the full public path, including `app.baseURL`.
   */
  basePath: string
  assetRecovery: AssetRecoveryConfig
  deploymentPin?: DeploymentPin
  cookie: false | Omit<CookieSerializeOptions, 'encode'> & {
    name?: string
  }
  debug: boolean
  connectionTracking?: boolean
  routeTracking?: boolean
  ipTracking?: boolean
  reloadStrategy?: 'prompt' | 'immediate' | 'idle' | false
  multiTab?: boolean
}

export interface SkewProtectionRuntimeConfig {
  basePath: string
  assetRecovery: AssetRecoveryConfig
  deploymentPin?: DeploymentPin
  cookie: false | Omit<CookieSerializeOptions, 'encode'> & {
    name: string
  }
  debug: boolean
  connectionTracking?: boolean
  routeTracking?: boolean
  ipTracking?: boolean
  reloadStrategy?: 'prompt' | 'immediate' | 'idle' | false
  multiTab?: boolean
}

export interface ChunksOutdatedPayload {
  deletedChunks: string[]
  invalidatedModules: string[]
  passedReleases: string[]
}
