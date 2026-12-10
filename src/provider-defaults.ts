import type { DeploymentPin } from './runtime/types'

export interface BundleAssetsOptions {
  bundleAssets?: boolean
}

export type BundleAssetsResolution
  = | { _tag: 'configured', bundleAssets: boolean }
    | { _tag: 'vercel-native', bundleAssets: false }
    | { _tag: 'default', bundleAssets: true }

export function resolveBundleAssets(
  options: BundleAssetsOptions,
  env: Readonly<Record<string, string | undefined>> = process.env,
): BundleAssetsResolution {
  if (typeof options.bundleAssets === 'boolean') {
    return {
      _tag: 'configured',
      bundleAssets: options.bundleAssets,
    }
  }

  if (env.VERCEL_SKEW_PROTECTION_ENABLED === '1' && env.VERCEL_DEPLOYMENT_ID) {
    return {
      _tag: 'vercel-native',
      bundleAssets: false,
    }
  }

  return {
    _tag: 'default',
    bundleAssets: true,
  }
}

export interface DefaultUpdateStrategyInput {
  isStatic: boolean
  nitroPreset: string | undefined
}

/** Use Nuxt's native manifest polling unless the user opts into push updates. */
export function resolveDefaultUpdateStrategy(_input: DefaultUpdateStrategyInput): 'polling' | 'sse' | 'ws' {
  return 'polling'
}

export interface DeploymentPinInput {
  nitroPreset: string | undefined
  /** `nitro.vercel.skewProtection` when the app sets it. */
  vercelSkewProtection?: boolean
  pollInterval: number | false
}

/**
 * Mirrors the condition under which Nitro's Vercel presets add the `__vdpl`
 * cookie: `vercel.skewProtection`, which defaults to
 * `!!VERCEL_SKEW_PROTECTION_ENABLED`, and a deployment id. With that cookie,
 * Vercel routes every same-origin request to the deployment that served the page.
 */
export function resolveDeploymentPin(
  input: DeploymentPinInput,
  env: Readonly<Record<string, string | undefined>> = process.env,
): DeploymentPin {
  if (!input.nitroPreset?.startsWith('vercel'))
    return { _tag: 'none' }
  const skewProtection = input.vercelSkewProtection ?? !!env.VERCEL_SKEW_PROTECTION_ENABLED
  if (!skewProtection || !env.VERCEL_DEPLOYMENT_ID)
    return { _tag: 'none' }
  return { _tag: 'vercel-cookie', pollInterval: input.pollInterval }
}
