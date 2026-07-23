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

type MobileUserCookie = {
  user_id?: unknown;
  username?: unknown;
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

  let payload: MobileAccessPayload;
  try {
    const parsed = JSON.parse(decode(encodedPayload));
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid payload");
    payload = parsed as MobileAccessPayload;
  } catch {
    throw new Error("Invalid mobile access token payload");
  }
  if (payload.purpose !== "mobile-daily-work" || !payload.repairRequestId) {
    throw new Error("Invalid mobile access purpose");
  }

  if (payload.expiresAt && Math.floor(Date.now() / 1000) >= payload.expiresAt) {
    throw new Error("Mobile access token expired");
  }

  return payload;
}

export function getAuthenticatedAccessToken(request: NextRequest) {
  const accessToken = request.cookies.get("accessToken")?.value?.trim();
  if (!accessToken || accessToken === "undefined") {
    throw new Error("Authentication required");
  }
  return accessToken;
}

function normalizeUserId(value: unknown) {
  return String(value ?? "").trim();
}

function parseUserCookie(value?: string): MobileUserCookie | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object"
      ? (parsed as MobileUserCookie)
      : null;
  } catch {
    return null;
  }
}

export function getMobileAuthErrorCode(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "Authentication required") return "AUTH_REQUIRED";
  if (message === "Mobile context required") return "CONTEXT_MISSING";
  if (message === "Mobile context belongs to another user") {
    return "CONTEXT_USER_MISMATCH";
  }
  if (
    message === "Mobile access token expired" ||
    message.startsWith("Invalid mobile access token") ||
    message === "Invalid mobile access purpose"
  ) {
    return "CONTEXT_INVALID";
  }
  return undefined;
}

export function getMobileContext(request: NextRequest) {
  const contextToken = request.cookies.get(MOBILE_CONTEXT_COOKIE)?.value;
  if (!contextToken) throw new Error("Mobile context required");
  const payload = verifyMobileAccessToken(contextToken);
  const boundUserId = normalizeUserId(payload.boundUserId);
  if (boundUserId) {
    const user = parseUserCookie(request.cookies.get("user")?.value);
    const currentUserId =
      normalizeUserId(user?.user_id) || normalizeUserId(user?.username);
    if (currentUserId && currentUserId !== boundUserId) {
      throw new Error("Mobile context belongs to another user");
    }
  }
  return payload;
}

export function getMobileUpstreamBaseUrl() {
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
