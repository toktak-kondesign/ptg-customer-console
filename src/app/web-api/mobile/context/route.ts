import { NextRequest, NextResponse } from "next/server";
import {
  createMobileAccessToken,
  getAuthenticatedAccessToken,
  getMobileAuthErrorCode,
  getMobileContext,
  MOBILE_CONTEXT_COOKIE,
  verifyMobileAccessToken,
} from "@/lib/mobile-daily-work-context";

export async function POST(request: NextRequest) {
  try {
    getAuthenticatedAccessToken(request);
    const body = await request.json();
    const payload = verifyMobileAccessToken(String(body?.access || ""));
    let boundUserId: string | undefined;
    try {
      const userCookie = request.cookies.get("user")?.value;
      const user = userCookie ? JSON.parse(userCookie) : null;
      const currentUserId =
        String(user?.user_id ?? "").trim() || String(user?.username ?? "").trim();
      if (currentUserId) {
        boundUserId = currentUserId;
      }
    } catch {
      // The access token is the primary authentication signal. A user cookie
      // can arrive later or be stale without invalidating this mobile context.
    }

    const contextToken = createMobileAccessToken({
      ...payload,
      boundUserId,
    });

    const response = NextResponse.json({ payload });
    response.cookies.set(MOBILE_CONTEXT_COOKIE, contextToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    return response;
  } catch (error) {
    const code = getMobileAuthErrorCode(error);
    return NextResponse.json(
      {
        message: "ไม่สามารถสร้างบริบทการทำงานบน Mobile ได้",
        ...(code ? { code } : {}),
      },
      { status: 401 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    getAuthenticatedAccessToken(request);
    return NextResponse.json({ payload: getMobileContext(request) });
  } catch (error) {
    const code = getMobileAuthErrorCode(error);
    return NextResponse.json(
      {
        message: "Mobile Daily Work Context หมดอายุหรือไม่ถูกต้อง",
        ...(code ? { code } : {}),
      },
      { status: 401 },
    );
  }
}
