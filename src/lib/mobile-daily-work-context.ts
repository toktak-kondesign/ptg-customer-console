import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const MOBILE_CONTEXT_COOKIE = "mobileDailyWorkContext";

export type MobileAccessPayload = {
  purpose: "mobile-daily-work";
  repairId: string;
  repairCode: string;
  workId?: string;
  projectName?: string;
  workTitle?: string;
  fullAddress?: string;
  boundUserId?: string;
  expiresAt: number;
};

type MobileUserCookie = {
  user_id?: unknown;
  username?: unknown;
};

function getSecret() {
  // Reuse the existing Mobile Daily Work secret. No authentication token is
  // stored in the context cookie.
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

function sign(value: string) {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

function createSignedPayload<T extends object>(payload: T) {
  const encodedPayload = encode(JSON.stringify(payload));
  return `${encodedPayload}.${sign(encodedPayload)}`;
}

function verifySignedPayload<T>(token: string): T {
  const [encodedPayload, encodedSignature] = token.split(".");
  if (!encodedPayload || !encodedSignature) {
    throw new Error("Invalid mobile context");
  }

  const expected = Buffer.from(sign(encodedPayload));
  const received = Buffer.from(encodedSignature);
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    throw new Error("Invalid mobile context signature");
  }

  try {
    const parsed = JSON.parse(decode(encodedPayload));
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid payload");
    return parsed as T;
  } catch {
    throw new Error("Invalid mobile context payload");
  }
}

export function createMobileAccessToken(
  input: Omit<MobileAccessPayload, "purpose" | "expiresAt">,
) {
  const payload: MobileAccessPayload = {
    ...input,
    purpose: "mobile-daily-work",
    expiresAt: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
  };
  return createSignedPayload(payload);
}

export function verifyMobileAccessToken(token: string): MobileAccessPayload {
  const payload = verifySignedPayload<MobileAccessPayload>(token);
  if (
    payload.purpose !== "mobile-daily-work" ||
    !String(payload.repairId || "").trim() ||
    !String(payload.repairCode || "").trim()
  ) {
    throw new Error("Invalid mobile context");
  }

  if (Math.floor(Date.now() / 1000) >= payload.expiresAt) {
    throw new Error("Mobile context expired");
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

// Compatibility name for the QR creation Route Handler. Both web and mobile
// use the same accessToken cookie; there is no separate mobile session.
export const getWebAuthenticatedAccessToken = getAuthenticatedAccessToken;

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
    message === "Mobile context expired" ||
    message.startsWith("Invalid mobile context")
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

export function getMobileUpstreamBaseUrl(hostname?: string) {
  let configuredUrl = (
    process.env.API_URL ||
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    ""
  ).trim();

  // The deployed public host maps CI4 under /api. Using the request host keeps
  // the development and production deployments on their existing domain.
  if (hostname && /(^|\.)ptgpms\.com$/i.test(hostname)) {
    return `https://${hostname}/api/`;
  }

  if (
    hostname &&
    (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1") &&
    /^(https?:\/\/)?localhost(?::\d+)?\/?$/i.test(configuredUrl)
  ) {
    configuredUrl = (process.env.NEXT_PUBLIC_DOMAIN_DEV || configuredUrl).trim();
    if (configuredUrl && !/^https?:\/\//i.test(configuredUrl)) {
      configuredUrl = `https://${configuredUrl}`;
    }
    if (configuredUrl && /(^|\.)ptgpms\.com\//i.test(`${configuredUrl}/`)) {
      configuredUrl = `${configuredUrl.replace(/\/$/, "")}/api`;
    }
  }

  if (configuredUrl) {
    return configuredUrl.endsWith("/") ? configuredUrl : `${configuredUrl}/`;
  }

  const domain = (
    process.env.NEXT_PUBLIC_DOMAIN_DEV || "ptms-service-api:8888"
  ).replace(/^https?:\/\//, "");
  const protocol = domain.includes(".") ? "https" : "http";
  const apiPath = domain.includes("ptgpms.com") ? "api/" : "";
  return `${protocol}://${domain}/${apiPath}`;
}

export async function fetchMobileUpstream(
  accessToken: string,
  path: string,
  init: RequestInit = {},
  hostname?: string,
) {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  headers.set("Accept", "application/json");

  return fetch(`${getMobileUpstreamBaseUrl(hostname)}${path.replace(/^\//, "")}`, {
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
