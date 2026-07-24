import { NextRequest, NextResponse } from "next/server";
import {
  createMobileSession,
  MOBILE_SESSION_COOKIE,
  upstreamResponse,
} from "@/lib/mobile-daily-work-context";

export const runtime = "nodejs";

type UpstreamUser = {
  user_id?: string | number;
  username?: string;
  user_name?: string;
};

type UpstreamDailyWorkRecord = {
  work_id?: string | number;
  ticket_no?: string;
  Pj_ticket_no?: string;
  serviceReq_id?: string | number;
  PjserviceReq_id?: string | number;
  project_name?: string;
  problem_detail?: string;
  fullAddress?: string;
};

class MobileSessionError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly upstreamUrl?: string,
  ) {
    super(message);
  }
}

function logMobileSessionFailure(
  stage: string,
  details: Record<string, unknown> = {},
) {
  console.error("[mobile-session] failed", { stage, ...details });
}

function sameId(left: unknown, right: unknown) {
  return String(left ?? "").trim() === String(right ?? "").trim();
}

function getLoginUpstreamBaseUrl(hostname: string) {
  const developmentDomain = process.env.NEXT_PUBLIC_DOMAIN_DEV || "ptms-service-api:8888";
  const productionDomain = process.env.NEXT_PUBLIC_DOMAIN_PROD || "ptms-service-api:8888";

  if (
    hostname === "localhost" ||
    hostname.includes("127.0.0.1") ||
    hostname.includes(developmentDomain)
  ) {
    return `http://${developmentDomain}/`;
  }

  return `http://www.${productionDomain}/`;
}

function upstreamUrl(path: string, upstreamBaseUrl: string) {
  return `${upstreamBaseUrl}${path.replace(/^\//, "")}`;
}

async function requestUpstream(
  path: string,
  upstreamBaseUrl: string,
  init: RequestInit = {},
  accessToken?: string,
) {
  const headers = new Headers(init.headers);
  const url = upstreamUrl(path, upstreamBaseUrl);
  const method = init.method || "GET";
  headers.set("Accept", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  console.info("[mobile-session] upstream request", {
    method,
    url,
    hasAccessToken: Boolean(accessToken),
  });

  try {
    const response = await fetch(url, { ...init, headers, cache: "no-store" });
    console.info("[mobile-session] upstream response", {
      method,
      url,
      status: response.status,
      ok: response.ok,
    });
    return response;
  } catch (error) {
    console.error("[mobile-session] upstream network failure", {
      method,
      url,
      message: error instanceof Error ? error.message : String(error),
    });
    throw new MobileSessionError(
      "ไม่สามารถเชื่อมต่อระบบ API ได้",
      502,
      "UPSTREAM_UNAVAILABLE",
      url,
    );
  }
}

async function readUpstream(response: Response) {
  return upstreamResponse(response);
}

function getRecords(body: unknown) {
  if (Array.isArray(body)) return body as UpstreamDailyWorkRecord[];
  if (body && typeof body === "object" && Array.isArray((body as { data?: unknown }).data)) {
    return (body as { data: UpstreamDailyWorkRecord[] }).data;
  }
  return [];
}

async function verifyRepair(
  accessToken: string,
  upstreamBaseUrl: string,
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
  const response = await requestUpstream(
    `/v1/daily-work-record/list?${query.toString()}`,
    upstreamBaseUrl,
    { method: "GET" },
    accessToken,
  );
  const result = await readUpstream(response);
  if (!result.ok) {
    logMobileSessionFailure("verify-repair-upstream", {
      status: result.status,
      repairId,
      repairCode,
      workId,
    });
    throw new MobileSessionError(
      "ไม่สามารถตรวจสอบใบแจ้งซ่อมได้",
      result.status === 401 || result.status === 403 ? result.status : 502,
      result.status === 401 || result.status === 403 ? "UNAUTHORIZED" : "UPSTREAM_UNAVAILABLE",
      response.url,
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
    logMobileSessionFailure("verify-repair-not-found", {
      repairId,
      repairCode,
      workId,
      candidateCount: candidates.length,
    });
    throw new MobileSessionError(
      "ไม่พบใบแจ้งซ่อมจากข้อมูลระบบปัจจุบัน",
      404,
      "REPAIR_NOT_FOUND",
    );
  }
  return selected;
}

function errorResponse(error: unknown) {
  if (error instanceof MobileSessionError) {
    return NextResponse.json(
      {
        success: false,
        code: error.code,
        message: error.message,
        upstreamUrl: error.upstreamUrl,
      },
      { status: error.status },
    );
  }
  return NextResponse.json(
    { success: false, code: "INTERNAL_SERVER_ERROR", message: "ไม่สามารถเข้าสู่ระบบ Mobile ได้" },
    { status: 500 },
  );
}

export async function POST(request: NextRequest) {
  try {
    const upstreamBaseUrl = getLoginUpstreamBaseUrl(request.nextUrl.hostname);
    const body = await request.json();
    const repairId = String(body?.repairId || "").trim();
    const repairCode = String(body?.repairCode || "").trim();
    const workId = String(body?.workId || "").trim() || undefined;
    // const isPtgEmployee = body?.isPtgEmployee === true;
    const isPtgEmployee = false; // ปิดการใช้งานการ Login AD ของพนักงาน PTG ชั่วคราว
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");

    if (!repairId || !repairCode || !username || !password) {
      logMobileSessionFailure("validation", {
        hasRepairId: Boolean(repairId),
        hasRepairCode: Boolean(repairCode),
        hasUsername: Boolean(username),
        hasPassword: Boolean(password),
      });
      throw new MobileSessionError(
        "ข้อมูลเข้าสู่ระบบ Mobile ไม่ครบถ้วน",
        422,
        "VALIDATION_ERROR",
      );
    }

    const loginResponse = await requestUpstream(
      isPtgEmployee ? "/v1/auth/login-ad" : "/v1/auth/login",
      upstreamBaseUrl,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isPtgEmployee ? { username, password } : { email: username, password },
        ),
      },
    );
    const loginResult = await readUpstream(loginResponse);
    if (!loginResult.ok) {
      logMobileSessionFailure("login-upstream", {
        status: loginResult.status,
        username,
        isPtgEmployee,
      });
      throw new MobileSessionError(
        "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง",
        loginResult.status === 401 ? 401 : 502,
        loginResult.status === 401 ? "UNAUTHORIZED" : "UPSTREAM_UNAVAILABLE",
        loginResponse.url,
      );
    }

    const loginBody = loginResult.body as { access_token?: string; refresh_token?: string };
    const accessToken = String(loginBody?.access_token || "").trim();
    if (!accessToken) {
      logMobileSessionFailure("login-token-missing", {
        username,
        responseStatus: loginResult.status,
        responseBodyType: typeof loginResult.body,
      });
      throw new MobileSessionError(
        "ระบบ Login ไม่ส่ง access token กลับมา",
        502,
        "UPSTREAM_UNAVAILABLE",
        loginResponse.url,
      );
    }

    const verifyResponse = await requestUpstream(
      "/v1/auth/verify",
      upstreamBaseUrl,
      { method: "GET" },
      accessToken,
    );
    const verifyResult = await readUpstream(verifyResponse);
    if (!verifyResult.ok) {
      logMobileSessionFailure("verify-user-upstream", {
        status: verifyResult.status,
        username,
      });
      throw new MobileSessionError(
        "ไม่สามารถตรวจสอบผู้ใช้งานได้",
        verifyResult.status === 401 ? 401 : 502,
        verifyResult.status === 401 ? "UNAUTHORIZED" : "UPSTREAM_UNAVAILABLE",
        verifyResponse.url,
      );
    }

    const verifyBody = verifyResult.body as { valid?: boolean; user?: UpstreamUser };
    const user = verifyBody?.user;
    const userId = user?.user_id ?? user?.username;
    if (!verifyBody?.valid || userId == null || !String(userId).trim()) {
      logMobileSessionFailure("verify-user-invalid", {
        username,
        valid: verifyBody?.valid,
        hasUser: Boolean(user),
        hasUserId: userId != null && Boolean(String(userId).trim()),
      });
      throw new MobileSessionError("ไม่สามารถยืนยันผู้ใช้งานได้", 401, "UNAUTHORIZED");
    }

    const repair = await verifyRepair(
      accessToken,
      upstreamBaseUrl,
      repairId,
      repairCode,
      workId,
    );
    const { token, payload } = createMobileSession({
      userId,
      repairId,
      repairCode,
      workId: String(repair.work_id ?? workId ?? "").trim() || undefined,
      projectName: repair.project_name,
      workTitle: repair.problem_detail,
      fullAddress: repair.fullAddress,
      accessToken,
      refreshToken: loginBody.refresh_token,
    });

    const response = NextResponse.json({
      success: true,
      session: {
        userId: payload.userId,
        repairId: payload.repairId,
        repairCode: payload.repairCode,
        loginSource: payload.loginSource,
        createdAt: payload.createdAt,
        expiresAt: payload.expiresAt,
      },
    });
    response.cookies.set(MOBILE_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    console.error("[mobile-session] unexpected failure", {
      message: error instanceof Error ? error.message : String(error),
      name: error instanceof Error ? error.name : undefined,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return errorResponse(error);
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(MOBILE_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
