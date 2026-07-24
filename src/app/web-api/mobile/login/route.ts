import { NextRequest, NextResponse } from "next/server";
import {
  createMobileAccessToken,
  getMobileUpstreamBaseUrl,
  MOBILE_CONTEXT_COOKIE,
  upstreamResponse,
} from "@/lib/mobile-daily-work-context";

export const runtime = "nodejs";

type UpstreamUser = {
  user_id?: string | number;
  username?: string;
  user_name?: string;
  [key: string]: unknown;
};

type UpstreamRecord = {
  work_id?: string | number;
  ticket_no?: string;
  Pj_ticket_no?: string;
  serviceReq_id?: string | number;
  PjserviceReq_id?: string | number;
  project_name?: string;
  problem_detail?: string;
  fullAddress?: string;
};

type LoginBody = {
  access_token?: string;
  refresh_token?: string;
};

class MobileLoginError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly upstreamUrl?: string,
  ) {
    super(message);
  }
}

function sameId(left: unknown, right: unknown) {
  return String(left ?? "").trim() === String(right ?? "").trim();
}

function logFailure(method: string, url: string | undefined, status: number | undefined, message: string) {
  console.error("[web-api/mobile/login] failure", { method, upstreamUrl: url, status, message });
}

function upstreamUrl(path: string, hostname: string) {
  return `${getMobileUpstreamBaseUrl(hostname)}${path.replace(/^\//, "")}`;
}

async function requestUpstream(
  method: string,
  path: string,
  hostname: string,
  init: RequestInit = {},
  accessToken?: string,
) {
  const url = upstreamUrl(path, hostname);
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15_000);
    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        headers,
        signal: init.signal || controller.signal,
        cache: "no-store",
      });
    } finally {
      clearTimeout(timeoutId);
    }
    return { response, url };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    const timedOut = error instanceof Error && (
      error.name === "AbortError" || /aborted/i.test(error.message)
    );
    logFailure(method, url, undefined, message);
    throw new MobileLoginError(
      timedOut
        ? "Backend ใช้เวลาตอบกลับนานเกินกำหนด"
        : "ไม่สามารถเชื่อมต่อระบบ API ได้",
      timedOut ? 504 : 502,
      timedOut ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNAVAILABLE",
      url,
    );
  }
}

async function readJson(response: Response, url: string, method: string) {
  let result: Awaited<ReturnType<typeof upstreamResponse>>;
  try {
    result = await upstreamResponse(response);
  } catch {
    logFailure(method, url, response.status, "Backend ตอบ JSON ที่อ่านไม่ได้");
    throw new MobileLoginError(
      "Backend ตอบข้อมูลที่ไม่ถูกต้อง",
      502,
      "UPSTREAM_INVALID_RESPONSE",
      url,
    );
  }
  if (!result.ok) {
    const message = typeof result.body === "string"
      ? "Backend ตอบข้อมูลที่ไม่ใช่ JSON"
      : `Backend ตอบ HTTP ${result.status}`;
    logFailure(method, url, result.status, message);
  }
  return result;
}

function getRecords(body: unknown) {
  if (Array.isArray(body)) return body as UpstreamRecord[];
  if (body && typeof body === "object" && Array.isArray((body as { data?: unknown }).data)) {
    return (body as { data: UpstreamRecord[] }).data;
  }
  return [];
}

async function verifyRepair(
  accessToken: string,
  hostname: string,
  repairId: string,
  repairCode: string,
  workId?: string,
) {
  const query = new URLSearchParams({
    page: "1",
    perPage: "100",
    order: "id",
    sort: "desc",
    search: repairCode,
    project_id: "",
    status: "",
    start_date: "",
    end_date: "",
    engineer_id: "",
    foreman_id: "",
    contractor_id: "",
  });
  const { response, url } = await requestUpstream(
    "GET",
    `/v1/daily-work-record/list?${query.toString()}`,
    hostname,
    {},
    accessToken,
  );
  const result = await readJson(response, url, "GET");
  if (!result.ok) {
    throw new MobileLoginError(
      "ไม่สามารถตรวจสอบใบแจ้งซ่อมได้",
      result.status === 401 || result.status === 403 ? result.status : 502,
      result.status === 401 || result.status === 403 ? "UNAUTHORIZED" : "UPSTREAM_UNAVAILABLE",
      url,
    );
  }

  const candidates = getRecords(result.body).filter((item) =>
    sameId(item.PjserviceReq_id ?? item.serviceReq_id, repairId) &&
    String(item.Pj_ticket_no ?? item.ticket_no ?? "").trim() === repairCode,
  );
  const selected = workId
    ? candidates.find((item) => sameId(item.work_id, workId))
    : candidates[0];
  if (!selected) {
    throw new MobileLoginError(
      "ไม่พบใบแจ้งซ่อมจากข้อมูลระบบปัจจุบัน",
      404,
      "REPAIR_NOT_FOUND",
      url,
    );
  }
  return selected;
}

async function verifyUser(accessToken: string, hostname: string) {
  const { response, url } = await requestUpstream("GET", "/v1/auth/verify", hostname, {}, accessToken);
  const result = await readJson(response, url, "GET");
  if (!result.ok) {
    throw new MobileLoginError(
      "ไม่สามารถตรวจสอบผู้ใช้งานได้",
      result.status === 401 ? 401 : 502,
      result.status === 401 ? "UNAUTHORIZED" : "UPSTREAM_UNAVAILABLE",
      url,
    );
  }

  if (!result.body || typeof result.body !== "object" || Array.isArray(result.body)) {
    throw new MobileLoginError("Backend ตอบข้อมูลผู้ใช้งานไม่ถูกต้อง", 502, "UPSTREAM_INVALID_RESPONSE", url);
  }

  const body = result.body as { valid?: boolean; user?: UpstreamUser };
  if (!body?.valid || !body.user) {
    throw new MobileLoginError("ไม่สามารถยืนยันผู้ใช้งานได้", 401, "UNAUTHORIZED", url);
  }
  return body.user;
}

async function refreshAccessToken(refreshToken: string, hostname: string) {
  const { response, url } = await requestUpstream(
    "POST",
    "/v1/auth/refresh",
    hostname,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    },
  );
  const result = await readJson(response, url, "POST");
  const body = result.body as LoginBody;
  if (!result.ok || !body?.access_token || !body.refresh_token) {
    throw new MobileLoginError(
      "Session หมดอายุ กรุณาเข้าสู่ระบบใหม่",
      401,
      "AUTH_REQUIRED",
      url,
    );
  }
  return body;
}

function userData(user: UpstreamUser, fallbackUsername?: string) {
  return {
    username: fallbackUsername || user.username || user.user_name || "",
    name: user.user_name || user.username || fallbackUsername || "",
    role: "admin",
    ...user,
  };
}

function cookieOptions(hostname: string) {
  const local = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  return {
    // Match the existing Login cookies: readable by the existing client-side
    // auth storage and available to Next.js middleware/Route Handlers.
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
    ...(local ? {} : { domain: hostname }),
  };
}

function setAuthCookies(response: NextResponse, hostname: string, auth: {
  accessToken: string;
  refreshToken: string;
  user: Record<string, unknown>;
}) {
  const options = cookieOptions(hostname);
  response.cookies.set("accessToken", auth.accessToken, options);
  response.cookies.set("refreshToken", auth.refreshToken, options);
  response.cookies.set("user", JSON.stringify(auth.user), options);
}

function setContextCookie(
  response: NextResponse,
  context: Parameters<typeof createMobileAccessToken>[0],
) {
  response.cookies.set(MOBILE_CONTEXT_COOKIE, createMobileAccessToken(context), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
}

function errorResponse(error: unknown) {
  if (error instanceof MobileLoginError) {
    return NextResponse.json(
      { success: false, code: error.code, message: error.message },
      { status: error.status },
    );
  }
  return NextResponse.json(
    { success: false, code: "INTERNAL_SERVER_ERROR", message: "ไม่สามารถเข้าสู่ระบบ Mobile ได้" },
    { status: 500 },
  );
}

async function createMobileAuth(input: {
  request: NextRequest;
  repairId: string;
  repairCode: string;
  workId?: string;
  accessToken: string;
  refreshToken: string;
  username?: string;
}) {
  const hostname = input.request.nextUrl.hostname;
  const user = await verifyUser(input.accessToken, hostname);
  const repair = await verifyRepair(
    input.accessToken,
    hostname,
    input.repairId,
    input.repairCode,
    input.workId,
  );
  const authUser = userData(user, input.username);
  const context = {
    repairId: input.repairId,
    repairCode: input.repairCode,
    workId: String(repair.work_id ?? input.workId ?? "").trim() || undefined,
    projectName: repair.project_name,
    workTitle: repair.problem_detail,
    fullAddress: repair.fullAddress,
    boundUserId: String(user.user_id ?? user.username ?? "").trim() || undefined,
  };

  const response = NextResponse.json({
    success: true,
    user: authUser,
    accessToken: input.accessToken,
    refreshToken: input.refreshToken,
    context,
  });
  setAuthCookies(response, hostname, {
    accessToken: input.accessToken,
    refreshToken: input.refreshToken,
    user: authUser,
  });
  setContextCookie(response, context);
  return response;
}

export async function GET(request: NextRequest) {
  const repairId = request.nextUrl.searchParams.get("repairId")?.trim() || "";
  const repairCode = request.nextUrl.searchParams.get("repairCode")?.trim() || "";
  const workId = request.nextUrl.searchParams.get("workId")?.trim() || undefined;
  if (!repairId || !repairCode) {
    return NextResponse.json({ success: false, code: "QR_INVALID", message: "ไม่พบ QR Code สำหรับเข้าใช้งาน" }, { status: 400 });
  }

  try {
    let accessToken = request.cookies.get("accessToken")?.value?.trim();
    let refreshToken = request.cookies.get("refreshToken")?.value?.trim();
    if (!accessToken || accessToken === "undefined") {
      if (!refreshToken || refreshToken === "undefined") {
        throw new MobileLoginError("กรุณาเข้าสู่ระบบก่อนใช้งาน Mobile", 401, "AUTH_REQUIRED");
      }
      const refreshed = await refreshAccessToken(refreshToken, request.nextUrl.hostname);
      accessToken = refreshed.access_token;
      refreshToken = refreshed.refresh_token;
    }

    const hostname = request.nextUrl.hostname;
    try {
      await verifyUser(accessToken, hostname);
    } catch (error) {
      if (!(error instanceof MobileLoginError) || error.status !== 401 || !refreshToken) throw error;
      const refreshed = await refreshAccessToken(refreshToken, hostname);
      accessToken = refreshed.access_token;
      refreshToken = refreshed.refresh_token;
    }

    const response = await createMobileAuth({
      request,
      repairId,
      repairCode,
      workId,
      accessToken,
      refreshToken: refreshToken || "",
    });
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const repairId = String(body?.repairId || "").trim();
    const repairCode = String(body?.repairCode || "").trim();
    const workId = String(body?.workId || "").trim() || undefined;
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");
    const isPtgEmployee = body?.isPtgEmployee === true;

    if (!repairId || !repairCode || !username || !password) {
      throw new MobileLoginError("ข้อมูลเข้าสู่ระบบ Mobile ไม่ครบถ้วน", 422, "VALIDATION_ERROR");
    }

    const hostname = request.nextUrl.hostname;
    const endpoint = isPtgEmployee ? "/v1/auth/login-ad" : "/v1/auth/login";
    const { response: loginResponse, url } = await requestUpstream("POST", endpoint, hostname, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isPtgEmployee ? { username, password } : { email: username, password }),
    });
    const loginResult = await readJson(loginResponse, url, "POST");
    if (!loginResult.ok) {
      throw new MobileLoginError(
        loginResponse.status === 401 ? "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง" : "ไม่สามารถเข้าสู่ระบบผ่าน Backend ได้",
        loginResponse.status === 401 ? 401 : 502,
        loginResponse.status === 401 ? "INVALID_CREDENTIALS" : "UPSTREAM_UNAVAILABLE",
        url,
      );
    }

    const loginBody = loginResult.body as LoginBody;
    if (!loginBody?.access_token || !loginBody.refresh_token) {
      throw new MobileLoginError("Backend ไม่ส่ง Token สำหรับ Login กลับมา", 502, "UPSTREAM_INVALID_RESPONSE", url);
    }

    return createMobileAuth({
      request,
      repairId,
      repairCode,
      workId,
      accessToken: loginBody.access_token,
      refreshToken: loginBody.refresh_token,
      username,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
