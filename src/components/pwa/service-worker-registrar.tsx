'use client'

import { useEffect } from 'react'

/**
 * Registers the minimal service worker in production builds only, so it can
 * never interfere with development or hot reloading. Stale workers from a
 * previous production run are unregistered in development.
 *
 * Installation requires a secure context: HTTPS in production, or
 * http://localhost during development.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          for (const registration of registrations) {
            void registration.unregister()
          }
        })
        .catch(() => {
          // Ignore: development must not depend on the service worker.
        })
      return
    }

    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
        console.warn('[pwa] service worker registration failed:', error)
      })
    }

    if (document.readyState === 'complete') {
      register()
    } else {
      window.addEventListener('load', register, { once: true })
    }
  }, [])

  return null
}
