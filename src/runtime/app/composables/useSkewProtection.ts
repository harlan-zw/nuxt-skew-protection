import type { NuxtAppManifestMeta } from 'nuxt/app'
import type { ChunksOutdatedPayload, SkewProtectionRuntimeConfig } from '../../types'
import { useOnline } from '@vueuse/core'
import { useNuxtApp, useRuntimeConfig, useState } from 'nuxt/app'
import { computed, onMounted, onUnmounted } from 'vue'
// @ts-expect-error virtual file
import { buildAssetsURL } from '#internal/nuxt/paths'
import { SKEW_MESSAGE_TYPE } from '../../const'
import { logger } from '../../shared/logger'
import { createBackoffQueue } from '../utils/backoff-queue'
import { latestDeploymentFetchOptions } from '../utils/latest-deployment-fetch'

export interface UseSkewProtectionOptions {
  /**
   * Lazy connection mode: don't auto-connect on mount.
   * When false (default), connections are established automatically on mount.
   * When true, users must call connect() manually.
   * @default false
   */
  lazy?: boolean
}

export function useSkewProtection(options: UseSkewProtectionOptions = {}) {
  const { lazy = false } = options
  const nuxtApp = useNuxtApp()
  const runtimeConfig = useRuntimeConfig()
  const deploymentPin = (runtimeConfig.public.skewProtection as SkewProtectionRuntimeConfig | undefined)?.deploymentPin
  const fetchOptions = latestDeploymentFetchOptions(deploymentPin)
  const clientVersion = nuxtApp.$skewConnection?.buildId || nuxtApp.$skewConnection?.cookie?.value || runtimeConfig.app.buildId
  const isConnected = useState('skew-connected', () => false)
  const serverVersion = useState<string | undefined>('skew-server-version', () => undefined)
  const manifest = useState<NuxtAppManifestMeta | undefined>('skew-manifest', () => undefined)

  const chunks = useState<ChunksOutdatedPayload | undefined>('skew-outdated-chunks', () => undefined)
  const firstConsumer = !nuxtApp._skewVersionDetection
  const detection = nuxtApp._skewVersionDetection ??= {
    lastDetectedServerVersion: undefined,
    revision: 0,
    inFlight: undefined,
    queue: createBackoffQueue({
      delays: [0, 5000, 30000, 300000],
      onTick: () => nuxtApp.runWithContext(checkForUpdates),
    }),
  }

  async function checkForUpdates(): Promise<void> {
    if (import.meta.client && !useOnline().value)
      return

    const revision = detection.revision
    // Share only the fetch. A notification callback may call checkForUpdates again.
    detection.inFlight ??= $fetch<NuxtAppManifestMeta, string>(`${buildAssetsURL('builds/latest.json')}?${Date.now()}`, fetchOptions).catch(() => {
      // A deployment may not have propagated the manifest yet; the backoff queue retries.
      return null
    }).finally(() => {
      if (revision === detection.revision)
        detection.inFlight = undefined
    })
    const meta = await detection.inFlight
    if (revision !== detection.revision)
      return
    if (meta?.id === clientVersion) {
      // A push notification can arrive before the deployment manifest propagates.
      if (detection.lastDetectedServerVersion && detection.lastDetectedServerVersion !== clientVersion)
        return
      detection.queue.clear()
      detection.lastDetectedServerVersion = clientVersion
      serverVersion.value = clientVersion
      manifest.value = undefined
      chunks.value = undefined
      return
    }
    if (meta && meta.id !== clientVersion) {
      detection.queue.clear()
      if (meta.id !== manifest.value?.id) {
        manifest.value = meta
        await nuxtApp.hooks.callHook('app:manifest:update', meta)
      }
      else if (!manifest.value.skewProtection && meta.skewProtection) {
        // Consumers only saw the reduced cross-tab broadcast; deliver the full
        // manifest so chunk-invalidation detection can run.
        manifest.value = meta
        await nuxtApp.hooks.callHook('app:manifest:update', meta)
      }
    }
  }

  // Auto-connect on mount unless lazy
  if (!lazy) {
    onMounted(connect)
  }

  // Connections outlive components. Retain update state even without a mounted consumer.
  if (firstConsumer) {
    nuxtApp.hooks.hook('app:manifest:update', (meta) => {
      // A same-id payload is an echo of what consumers already received; a
      // reduced cross-tab broadcast must not downgrade a stored full manifest.
      if (!meta)
        return
      serverVersion.value = meta.id
      if (meta.id === manifest.value?.id)
        return
      manifest.value = meta
    })
    nuxtApp.hooks.hook('skew:chunks-outdated', (payload) => {
      chunks.value = payload
    })
    nuxtApp.hooks.hook('skew:message', (msg) => {
      if (msg.type !== SKEW_MESSAGE_TYPE.VERSION && msg.type !== SKEW_MESSAGE_TYPE.CONNECTED)
        return
      // A pinned push connection is served by this page's own deployment. Its
      // build matches this client and says nothing about newer deployments.
      if (deploymentPin?._tag === 'vercel-cookie' && msg.version === clientVersion)
        return
      if (msg.version) {
        if (msg.version !== serverVersion.value) {
          detection.revision++
          detection.inFlight = undefined
        }
        serverVersion.value = msg.version as string
      }
      if (!msg.version)
        return
      if (msg.version === clientVersion) {
        detection.queue.clear()
        detection.lastDetectedServerVersion = clientVersion
        manifest.value = undefined
        chunks.value = undefined
        return
      }
      if (msg.version === detection.lastDetectedServerVersion && (detection.queue.isRunning() || msg.version === manifest.value?.id))
        return

      detection.lastDetectedServerVersion = msg.version as string
      logger.debug(`[SkewProtection] Version mismatch (${msg.version} !== ${clientVersion}), starting backoff checks`)
      detection.queue.start()
    })
  }

  function connect() {
    if (!import.meta.client || isConnected.value || !nuxtApp.$skewConnection)
      return
    nuxtApp.$skewConnection.connect()
  }

  function disconnect() {
    if (!import.meta.client)
      return
    detection.queue.clear()
    nuxtApp.$skewConnection?.disconnect()
  }

  /**
   * Register a callback for when chunks become outdated.
   * Returns an unsubscribe function.
   */
  function onCurrentChunksOutdated(callback: (payload: ChunksOutdatedPayload) => void | Promise<void>) {
    const hook = nuxtApp.hooks.hook('skew:chunks-outdated', callback)
    if (chunks.value) {
      Promise.resolve(callback(chunks.value)).catch(error => logger.error('Chunk update callback failed', error))
    }

    onUnmounted(() => {
      if (typeof hook === 'function') {
        hook()
      }
    })

    return hook
  }

  function onAppOutdated(callback: (manifest?: NuxtAppManifestMeta) => void | Promise<void>) {
    const hook = nuxtApp.hooks.hook('app:manifest:update', (meta) => {
      if (meta && meta.id !== clientVersion)
        return callback(meta)
    })
    if (manifest.value && manifest.value.id !== clientVersion) {
      Promise.resolve(callback(manifest.value)).catch(error => logger.error('App update callback failed', error))
    }

    onUnmounted(() => {
      if (typeof hook === 'function') {
        hook()
      }
    })

    return hook
  }

  // Rollback: server version is older than client version (based on manifest timestamps)
  const isRollback = computed(() => {
    if (!manifest.value?.skewProtection?.versions || !serverVersion.value)
      return false
    if (serverVersion.value === clientVersion)
      return false
    const versions = manifest.value.skewProtection.versions
    const serverTs = versions[serverVersion.value]?.timestamp
    const clientTs = versions[clientVersion]?.timestamp
    if (!serverTs || !clientTs)
      return false
    return new Date(serverTs).getTime() < new Date(clientTs).getTime()
  })

  const isAppOutdated = computed(() => !!(manifest.value && clientVersion !== manifest.value.id))

  const result = {
    manifest,
    clientVersion,
    serverVersion: computed(() => serverVersion.value),
    isConnected: computed(() => isConnected.value),
    isOnline: useOnline(),
    isAppOutdated,
    isRollback,
    connect,
    disconnect,
    onCurrentChunksOutdated,
    onAppOutdated,
    checkForUpdates,
    async simulateUpdate() {
      if (!import.meta.dev) {
        return
      }
      await nuxtApp.hooks.callHook('skew:chunks-outdated', {
        deletedChunks: [],
        invalidatedModules: [],
        passedReleases: [],
      })
    },
  }

  // v1 migration: deprecated `isOutdated` alias
  if (import.meta.dev) {
    let warned = false
    Object.defineProperty(result, 'isOutdated', {
      get() {
        if (!warned) {
          console.warn('[nuxt-skew-protection] `isOutdated` is deprecated, use `isAppOutdated` instead. See https://nuxtseo.com/docs/skew-protection/releases/v1')
          warned = true
        }
        return isAppOutdated
      },
      enumerable: false,
    })
  }

  return result
}
