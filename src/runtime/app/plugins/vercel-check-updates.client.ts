import { defineNuxtPlugin, onNuxtReady } from 'nuxt/app'
import { logger } from '../../shared/logger'
import { useRuntimeConfigSkewProtection } from '../composables/useRuntimeConfigSkewProtection'
import { useSkewProtection } from '../composables/useSkewProtection'

/**
 * Nuxt's own manifest poll sends the `__vdpl` cookie, so on Vercel it reads the
 * deployment that served the page and never sees a new build. This check runs
 * on the same interval and leaves cookies out, so it reaches the current
 * deployment.
 */
export default defineNuxtPlugin({
  name: 'skew-protection:vercel-check-updates',
  setup(nuxtApp) {
    const { deploymentPin } = useRuntimeConfigSkewProtection()
    if (deploymentPin?._tag !== 'vercel-cookie' || deploymentPin.pollInterval === false)
      return
    const interval = deploymentPin.pollInterval
    const { checkForUpdates } = useSkewProtection({ lazy: true })
    onNuxtReady(() => {
      setInterval(() => {
        nuxtApp.runWithContext(checkForUpdates)
          .catch((error: unknown) => logger.error('[SkewProtection] Update check failed', error))
      }, interval)
    })
  },
})
