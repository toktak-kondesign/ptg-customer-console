import { NextRequest, NextResponse } from "next/server";
import {
  createMobileAccessToken,
  getAuthenticatedAccessToken,
  getMobileContext,
  MOBILE_CONTEXT_COOKIE,
  verifyMobileAccessToken,
} from "@/lib/mobile-daily-work-context";

export async function POST(request: NextRequest) {
  try {
    getAuthenticatedAccessToken(request);
    const body = await request.json();
    const payload = verifyMobileAccessToken(String(body?.access || ""));
    const userCookie = request.cookies.get("user")?.value;
    const user = JSON.parse(userCookie || "{}");
    const boundUserId = String(user.user_id || user.username || "");
    if (!boundUserId) throw new Error("Authenticated user is missing");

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
  } catch {
    return NextResponse.json(
      { message: "ไม่สามารถสร้างบริบทการทำงานบน Mobile ได้" },
      { status: 401 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    getAuthenticatedAccessToken(request);
    return NextResponse.json({ payload: getMobileContext(request) });
  } catch {
    return NextResponse.json(
      { message: "Mobile Daily Work Context หมดอายุหรือไม่ถูกต้อง" },
      { status: 401 },
    );
  }
}
