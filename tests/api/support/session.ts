import { baseUrl } from './env'

/**
 * A minimal, cookie-holding wrapper around `fetch` for talking to the running
 * application.
 *
 * Payload ignores the `payload-token` cookie unless the request carries an
 * `Origin` header matching the app (cross-site request protection), so every
 * request sends `Origin: <base URL>` by default. `origin: null` omits the
 * header and `origin: 'https://...'` fakes a foreign origin - both are needed
 * to test the same-origin enforcement itself.
 */

export interface SessionRequestOptions {
  method?: string
  headers?: Record<string, string>
  body?: BodyInit
  /** `undefined` sends the app's own origin, `null` sends no Origin at all. */
  origin?: string | null
  redirect?: RequestRedirect
}

/** The user fields the tests rely on. Payload REST documents carry more. */
export interface PayloadUser {
  id: string | number
  email: string
  name?: string | null
  role?: 'user' | 'admin'
  [key: string]: unknown
}

export class Session {
  private readonly cookies = new Map<string, string>()

  /** Performs a request with the session's cookies and default Origin. */
  async request(pathOrUrl: string, options: SessionRequestOptions = {}): Promise<Response> {
    const url = new URL(pathOrUrl, baseUrl)
    const headers = new Headers(options.headers)

    if (!headers.has('origin')) {
      const origin = options.origin === undefined ? baseUrl : options.origin
      if (origin !== null) headers.set('origin', origin)
    }

    const cookie = this.cookieHeader()
    if (cookie !== '' && !headers.has('cookie')) headers.set('cookie', cookie)

    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body,
      redirect: options.redirect ?? 'manual',
    })
    this.storeCookies(response)
    return response
  }

  /** Convenience: value of a single cookie from the jar (e.g. `payload-token`). */
  cookieValue(name: string): string | undefined {
    return this.cookies.get(name)
  }

  /** Logs in through Payload's REST endpoint; throws unless it succeeds. */
  async login(email: string, password: string): Promise<void> {
    const response = await this.request('/api/users/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!response.ok) {
      throw new Error(
        `Login failed for ${email}: HTTP ${response.status} ${await safeText(response)}`,
      )
    }
  }

  /** Logs out through Payload's REST endpoint (clears the server-side session). */
  async logout(): Promise<void> {
    const response = await this.request('/api/users/logout', { method: 'POST' })
    if (!response.ok) {
      throw new Error(`Logout failed: HTTP ${response.status} ${await safeText(response)}`)
    }
  }

  /** GET /api/users/me; `user` is null for requests Payload does not accept. */
  async me(): Promise<{ user: PayloadUser | null }> {
    const response = await this.request('/api/users/me')
    if (!response.ok) {
      throw new Error(
        `GET /api/users/me failed: HTTP ${response.status} ${await safeText(response)}`,
      )
    }
    return (await response.json()) as { user: PayloadUser | null }
  }

  private cookieHeader(): string {
    return [...this.cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ')
  }

  /** Applies Set-Cookie responses to the jar; expired/deleted cookies are dropped. */
  private storeCookies(response: Response): void {
    for (const raw of response.headers.getSetCookie()) {
      const [pair, ...attributes] = raw.split(';')
      const equals = pair.indexOf('=')
      if (equals <= 0) continue
      const name = pair.slice(0, equals).trim()
      const value = pair.slice(equals + 1).trim()
      const lowered = attributes.map((attribute) => attribute.trim().toLowerCase())

      const maxAgeExpired = lowered.some(
        (attribute) =>
          attribute.startsWith('max-age=') && Number(attribute.slice('max-age='.length)) <= 0,
      )
      const expiresExpired = lowered.some((attribute) => {
        if (!attribute.startsWith('expires=')) return false
        const expires = Date.parse(attribute.slice('expires='.length))
        return Number.isFinite(expires) && expires <= Date.now()
      })
      const expired = value === '' || maxAgeExpired || expiresExpired

      if (expired) {
        this.cookies.delete(name)
        continue
      }
      this.cookies.set(name, value)
    }
  }
}

/** Creates an empty cookie jar. */
export function session(): Session {
  return new Session()
}

async function safeText(response: Response): Promise<string> {
  try {
    return await response.text()
  } catch {
    return '<unreadable body>'
  }
}
