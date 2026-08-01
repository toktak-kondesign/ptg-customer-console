import { NextRequest, NextResponse } from "next/server";
import { SCALE_CHECK } from "@/services/weightMonitoringApiConfig";
import { fetchWithLoopback } from "@/utils/loopbackFetch";

const SCALE_CHECK_API = `${SCALE_CHECK.BASE_URL}/scale-check`;
const LOOPBACK_IP = process.env.PMS_API_LOOPBACK_IP;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const keyword = searchParams.get("keyword") ?? "";
    const month = searchParams.get("month") ?? "";

    const url = `${SCALE_CHECK_API}?keyword=${encodeURIComponent(
      keyword
    )}&month=${encodeURIComponent(month)}`;

    const response = await fetchWithLoopback(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: SCALE_CHECK.TOKEN,
      },
    }, LOOPBACK_IP);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { error: data?.message || "Failed to fetch scale-check data" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[Scale Check GET] Exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await fetchWithLoopback(SCALE_CHECK_API, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: SCALE_CHECK.TOKEN,
      },
      body: JSON.stringify(body),
    }, LOOPBACK_IP);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { error: data?.message || "Failed to update scale-check record" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[Scale Check PUT] Exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
