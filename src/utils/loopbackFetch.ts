import https from "https";
import http from "http";

/**
 * Fetches a URL using Node.js native https/http modules with certificate
 * verification disabled (rejectUnauthorized: false).
 *
 * This is needed because the upstream server's TLS certificate chain is
 * incomplete (missing intermediate certificate), causing Node.js's built-in
 * fetch (undici) to fail with "unable to verify the first certificate".
 * curl/browsers tolerate this because they build the chain differently,
 * but undici's fetch does not support disabling cert verification via any
 * public option, so we fall back to the native http/https modules here.
 *
 * Optionally accepts a loopbackIp to route the request through a different
 * IP while preserving the original hostname for TLS SNI and Host header
 * (useful for bypassing hairpin NAT issues).
 */
export async function fetchWithLoopback(
  url: string,
  options: RequestInit = {},
  loopbackIp?: string
): Promise<Response> {
  const parsed = new URL(url);
  const originalHost = parsed.host;
  const originalHostname = originalHost.split(":")[0];
  const isHttps = parsed.protocol === "https:";
  const port = parsed.port || (isHttps ? "443" : "80");
  const path = parsed.pathname + parsed.search;
  const targetHostname = loopbackIp || originalHostname;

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
      hostname: targetHostname,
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

/**
 * Convenience wrapper for fetchWithLoopback without a loopback IP.
 * Use this when the only concern is bypassing TLS certificate verification
 * (e.g. incomplete cert chain on the upstream server), not hairpin NAT.
 */
export async function fetchInsecure(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  return fetchWithLoopback(url, options);
}
