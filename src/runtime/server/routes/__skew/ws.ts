import { parse as parseCookie } from 'cookie-es'
import { defineWebSocketHandler } from '#nuxtseo/h3'
import { useNitroApp, useRuntimeConfig } from '#nuxtseo/nitro'
import { SKEW_MESSAGE_TYPE } from '../../../const'
import { getSkewProtectionCookieName } from '../../imports/cookie'
import { getRuntimeConfigSkewProtection } from '../../imports/getRuntimeConfigSkewProtection'

export default defineWebSocketHandler({
  open(peer) {
    const serverVersion = useRuntimeConfig().app.buildId
    const cookieName = getSkewProtectionCookieName()

    peer.send(JSON.stringify({
      type: SKEW_MESSAGE_TYPE.CONNECTED,
      version: serverVersion,
      connectionId: peer.id,
      timestamp: Date.now(),
    }))

    const cookieHeader = peer.request?.headers?.get('cookie') || ''
    const cookies = parseCookie(cookieHeader)
    const clientVersion = (cookieName ? cookies[cookieName] : undefined) || serverVersion

    // Extract initial route from URL query param
    const url = new URL(peer.request?.url || '', 'http://localhost')
    const initialRoute = url.searchParams.get('route') || '/'

    // An IP address is personal data, so read it only when the app opts in.
    // Header order: cf-connecting-ip (Cloudflare), x-forwarded-for (proxies), x-real-ip (nginx).
    const headers = getRuntimeConfigSkewProtection().ipTracking
      ? peer.request?.headers
      : undefined
    const ip = headers?.get('cf-connecting-ip')
      || headers?.get('x-forwarded-for')?.split(',')[0]?.trim()
      || headers?.get('x-real-ip')
      || undefined
    useNitroApp().hooks.callHook('skew:connection:open', {
      id: peer.id,
      version: clientVersion,
      route: initialRoute,
      ip,
      send: (data: any) => peer.send(JSON.stringify(data)),
      peer,
    })
  },

  message(peer, message) {
    const text = message.text()
    if (text === SKEW_MESSAGE_TYPE.PING) {
      peer.send(JSON.stringify({ type: 'pong' }))
      return
    }

    let data: unknown
    try {
      data = JSON.parse(text)
    }
    catch {
      return
    }

    if (!data || typeof data !== 'object' || !('type' in data))
      return

    if (data.type === SKEW_MESSAGE_TYPE.PING) {
      peer.send(JSON.stringify({ type: 'pong' }))
    }
    else if (data.type === SKEW_MESSAGE_TYPE.ROUTE_UPDATE && 'route' in data && typeof data.route === 'string' && data.route) {
      useNitroApp().hooks.callHook('skew:connection:route-update', {
        id: peer.id,
        route: data.route,
        peer,
      })
    }
    else if (data.type === SKEW_MESSAGE_TYPE.SUBSCRIBE_STATS) {
      useNitroApp().hooks.callHook('skew:subscribe-stats', {
        id: peer.id,
        event: { headers: peer.request?.headers },
        peer,
      })
    }
  },

  close(peer) {
    peer.close()
    return useNitroApp().hooks.callHook('skew:connection:close', { id: peer.id, peer })
  },
})
