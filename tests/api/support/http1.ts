import { request as httpRequest, type IncomingHttpHeaders } from 'node:http'

import { baseUrl } from './env'

/**
 * Raw HTTP/1.1 requests for cases the browser-grade `fetch` cannot express:
 * an explicit (lying) Content-Length header and hand-written chunked bodies.
 * Used to test the chat endpoint's body size enforcement.
 */

export interface RawRequestOptions {
  method: string
  path: string
  headers?: Record<string, string>
  /** Body pieces written to the socket in order. Buffers keep multibyte bytes intact. */
  bodyChunks?: Array<string | Uint8Array>
  /** Delay between pieces in ms; pacing avoids racing a server that answers while the body is still arriving. */
  chunkDelayMs?: number
  /** `number` sends that Content-Length (it may disagree with the body); `chunked` omits Content-Length so Node sends Transfer-Encoding: chunked. */
  contentLength?: number | 'chunked'
  cookie?: string
  /** `undefined` sends the app's own origin, `null` sends no Origin at all. */
  origin?: string | null
}

export interface RawResponse {
  status: number
  headers: IncomingHttpHeaders
  body: string
}

export function rawRequest(options: RawRequestOptions): Promise<RawResponse> {
  const url = new URL(options.path, baseUrl)
  const headers: Record<string, string> = { ...options.headers }
  if (options.cookie) headers.cookie = options.cookie
  // Same default as Session: Payload ignores cookies without an Origin header.
  if (!('origin' in headers) && options.origin !== null) headers.origin = baseUrl

  if (typeof options.contentLength === 'number') {
    headers['content-length'] = String(options.contentLength)
  } else if (options.contentLength === 'chunked') {
    // No Content-Length: Node's HTTP client falls back to chunked encoding.
  }

  return new Promise<RawResponse>((resolve, reject) => {
    let settled = false
    const settle = (settlement: () => void) => {
      if (!settled) {
        settled = true
        settlement()
      }
    }

    const request = httpRequest(
      {
        hostname: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        method: options.method,
        headers,
        // One connection per request: a server that answers without reading
        // the whole body (401/413 paths) leaves that connection unusable.
        agent: false,
      },
      (response) => {
        const chunks: Buffer[] = []
        response.on('data', (chunk: Buffer) => chunks.push(chunk))
        response.on('end', () => {
          settle(() =>
            resolve({
              status: response.statusCode ?? 0,
              headers: response.headers,
              body: Buffer.concat(chunks).toString('utf8'),
            }),
          )
        })
        // A server that answers before reading the body may reset the socket
        // afterwards; the response above is what the test asserts on.
        response.on('error', () => {})
      },
    )
    request.on('error', (error) => {
      settle(() => reject(error))
    })

    void (async () => {
      for (const chunk of options.bodyChunks ?? []) {
        if (options.chunkDelayMs !== undefined) {
          await new Promise((resolvePause) => setTimeout(resolvePause, options.chunkDelayMs))
        }
        request.write(chunk)
      }
      request.end()
    })()
  })
}
