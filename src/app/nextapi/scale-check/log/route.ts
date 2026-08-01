import { NextRequest, NextResponse } from "next/server";
import { SCALE_CHECK } from "@/services/weightMonitoringApiConfig";
import { fetchInsecure } from "@/utils/loopbackFetch";

const SCALE_CHECK_LOG_API = `${SCALE_CHECK.BASE_URL}/scale-check/log`;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const keyword = searchParams.get("keyword") ?? "";

    const url = `${SCALE_CHECK_LOG_API}?keyword=${encodeURIComponent(keyword)}`;

    const response = await fetchInsecure(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: SCALE_CHECK.TOKEN,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { error: data?.message || "Failed to fetch scale-check logs" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[Scale Check Log GET] Exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
