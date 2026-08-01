import https from "https";
import http from "http";

/**
 * Fetches a URL with optional loopback IP override.
 * When PMS_API_LOOPBACK_IP is set, the request is routed through that IP
 * while preserving the original hostname for TLS SNI and Host header.
 * This bypasses hairpin NAT issues where a server cannot access its own public IP.
 *
 * Uses Node.js native https/http modules because undici's fetch (used by Next.js)
 * does not support the `agent` option for SNI override.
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
  const originalHostname = originalHost.split(":")[0];
  const isHttps = parsed.protocol === "https:";
  const port = parsed.port || (isHttps ? "443" : "80");
  const path = parsed.pathname + parsed.search;

  const method = (options.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    Host: originalHost,
  };

  if (options.headers) {
    const optsHeaders = new Headers(options.headers);
    optsHeaders.forEach((value, key) => {
      if (key.toLowerCase() !== "host") headers[key] = value;
    });
  }

  return new Promise<Response>((resolve, reject) => {
    const requestOptions: https.RequestOptions = {
      hostname: loopbackIp,
      port: parseInt(port, 10),
      path,
      method,
      headers,
      servername: isHttps ? originalHostname : undefined,
      rejectUnauthorized: false,
    };

    const lib = isHttps ? https : http;

    const req = lib.request(requestOptions, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => {
        const body = Buffer.concat(chunks);
        const responseHeaders = new Headers();
        for (const [key, value] of Object.entries(res.headers)) {
          if (value) {
            const val = Array.isArray(value) ? value.join(", ") : value;
            responseHeaders.set(key, val);
          }
        }
        resolve(
          new Response(body, {
            status: res.statusCode || 200,
            statusText: res.statusMessage || "",
            headers: responseHeaders,
          })
        );
      });
      res.on("error", reject);
    });

    req.on("error", reject);

    if (options.body) {
      if (typeof options.body === "string") {
        req.write(options.body);
      } else if (options.body instanceof Uint8Array) {
        req.write(options.body);
      }
    }

    req.end();
  });
}
