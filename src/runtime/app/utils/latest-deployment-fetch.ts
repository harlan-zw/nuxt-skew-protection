import type { DeploymentPin } from '../../types'

/**
 * Fetch options for files that only the newest deployment has, such as
 * `builds/latest.json`. Vercel sends every request that carries the `__vdpl`
 * cookie to the deployment that served the page, so those requests drop
 * cookies. Other platforms keep them, so cookie and HTTP auth still apply.
 */
export function latestDeploymentFetchOptions(pin: DeploymentPin | undefined): { credentials?: RequestCredentials } {
  return pin?._tag === 'vercel-cookie'
    ? { credentials: 'omit' }
    : {}
}
