import https from "https";
import http from "http";

/**
 * Fetches a URL with optional loopback IP override.
 * When PMS_API_LOOPBACK_IP is set, the request is routed through that IP
 * while preserving the original hostname for TLS SNI and Host header.
 * This bypasses hairpin NAT issues where a server cannot access its own public IP.
 */
export async function fetchWithLoopback(
  url: string,
  options: RequestInit = {},
  loopbackIp?: string
): Promise<Response> {
  if (!loopbackIp) {
    return fetch(url, options);
  }

  const parsed = new URL(url);
  const originalHost = parsed.host;
  const isHttps = parsed.protocol === "https:";

  // Replace hostname with loopback IP but keep port
  parsed.hostname = loopbackIp;
  const loopbackUrl = parsed.toString();

  const agent = isHttps
    ? new https.Agent({
        rejectUnauthorized: false,
        servername: originalHost.split(":")[0],
      })
    : new http.Agent({});

  const headers = new Headers(options.headers);
  headers.set("Host", originalHost);

  return fetch(loopbackUrl, {
    ...options,
    headers,
    // @ts-expect-error - Node.js fetch supports agent via dispatcher
    agent,
  });
}
