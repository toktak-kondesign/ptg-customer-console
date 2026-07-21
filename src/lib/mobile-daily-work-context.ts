import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const MOBILE_CONTEXT_COOKIE = "mobileDailyWorkContext";

export type MobileAccessPayload = {
  purpose: "mobile-daily-work";
  repairRequestId: string | number;
  repairRequestNo?: string;
  workId?: string;
  projectName?: string;
  workTitle?: string;
  fullAddress?: string;
  boundUserId?: string;
  expiresAt?: number;
};

function getSecret() {
  // Keep the mobile token key separate when configured. The existing server-only
  // cron secret is a migration fallback for deployments that have not added the
  // new variable yet; it is never exposed to the browser.
  const configuredSecret =
    process.env.MOBILE_DAILY_WORK_SECRET || process.env.CRON_SECRET_TOKEN;
  if (configuredSecret) return configuredSecret;

  if (process.env.NODE_ENV !== "production") {
    return "dev-only-mobile-daily-work-secret";
  }

  throw new Error("MOBILE_DAILY_WORK_SECRET is not configured");
}

function encode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signature(value: string) {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

export function createMobileAccessToken(
  input: Omit<MobileAccessPayload, "purpose" | "expiresAt">,
) {
  const expiresAt = Math.floor(Date.now() / 1000) + 24 * 60 * 60;
  const payload: MobileAccessPayload = {
    ...input,
    purpose: "mobile-daily-work",
    expiresAt,
  };
  const encodedPayload = encode(JSON.stringify(payload));
  return `${encodedPayload}.${signature(encodedPayload)}`;
}

export function verifyMobileAccessToken(token: string): MobileAccessPayload {
  const [encodedPayload, encodedSignature] = token.split(".");
  if (!encodedPayload || !encodedSignature) {
    throw new Error("Invalid mobile access token");
  }

  const expectedSignature = signature(encodedPayload);
  const expected = Buffer.from(expectedSignature);
  const received = Buffer.from(encodedSignature);
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    throw new Error("Invalid mobile access token signature");
  }

  const payload = JSON.parse(decode(encodedPayload)) as MobileAccessPayload;
  if (payload.purpose !== "mobile-daily-work" || !payload.repairRequestId) {
    throw new Error("Invalid mobile access purpose");
  }

  if (payload.expiresAt && Math.floor(Date.now() / 1000) >= payload.expiresAt) {
    throw new Error("Mobile access token expired");
  }

  return payload;
}

export function getAuthenticatedAccessToken(request: NextRequest) {
  const user = request.cookies.get("user")?.value;
  const accessToken = request.cookies.get("accessToken")?.value;
  if (!user || !accessToken || accessToken === "undefined") {
    throw new Error("Authentication required");
  }
  return accessToken;
}

export function getMobileContext(request: NextRequest) {
  const contextToken = request.cookies.get(MOBILE_CONTEXT_COOKIE)?.value;
  if (!contextToken) throw new Error("Mobile context required");
  const payload = verifyMobileAccessToken(contextToken);
  if (payload.boundUserId) {
    const userCookie = request.cookies.get("user")?.value;
    if (!userCookie) throw new Error("Authentication required");
    const user = JSON.parse(userCookie) as { user_id?: string; username?: string };
    const currentUserId = user.user_id || user.username;
    if (!currentUserId || currentUserId !== payload.boundUserId) {
      throw new Error("Mobile context belongs to another user");
    }
  }
  return payload;
}

export function getMobileUpstreamBaseUrl() {
  const explicitUrl = process.env.MOBILE_DAILY_WORK_UPSTREAM_URL;
  if (explicitUrl) return explicitUrl.endsWith("/") ? explicitUrl : `${explicitUrl}/`;

  // Keep Mobile on the same API base as the regular Daily Work page when it
  // is configured. Localhost is intentionally ignored here because this code
  // runs on the server, where localhost would point to the Next.js process.
  const regularApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (regularApiUrl && !/localhost|127\.0\.0\.1/.test(regularApiUrl)) {
    return regularApiUrl.endsWith("/") ? regularApiUrl : `${regularApiUrl}/`;
  }

  const configuredDomain =
    process.env.NEXT_PUBLIC_DOMAIN_DEV || "ptms-service-api:8888";
  const protocol =
    configuredDomain.startsWith("https://") || configuredDomain.includes(".")
      ? "https://"
      : "http://";
  const domain = configuredDomain.replace(/^https?:\/\//, "");
  const apiPath = domain.includes("ptgpms.com") ? "api/" : "";
  return `${protocol}${domain}/${apiPath}`;
}

export async function fetchMobileUpstream(
  accessToken: string,
  path: string,
  init: RequestInit = {},
) {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  headers.set("Accept", "application/json");

  return fetch(`${getMobileUpstreamBaseUrl()}${path.replace(/^\//, "")}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}

export async function upstreamResponse(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return { body, status: response.status, ok: response.ok };
}
