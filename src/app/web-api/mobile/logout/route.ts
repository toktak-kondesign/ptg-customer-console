import { NextRequest, NextResponse } from "next/server";
import { MOBILE_CONTEXT_COOKIE } from "@/lib/mobile-daily-work-context";

function cookieOptions(hostname: string) {
  const local = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  return {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    ...(local ? {} : { domain: hostname }),
  };
}

export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ success: true });
  const options = cookieOptions(request.nextUrl.hostname);
  const contextOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };

  for (const name of ["accessToken", "refreshToken", "user"]) {
    response.cookies.set(name, "", options);
  }
  // Context and the old session were host-only cookies. Delete both forms so
  // users upgrading from the previous Mobile flow cannot carry stale state.
  response.cookies.set(MOBILE_CONTEXT_COOKIE, "", contextOptions);
  response.cookies.set("mobile_app_session", "", contextOptions);

  return response;
}
