import { NextRequest, NextResponse } from "next/server";
import { SCALE_CHECK } from "@/services/weightMonitoringApiConfig";
import { fetchInsecure } from "@/utils/loopbackFetch";

const ACTIVE_DRIVERS_API = `${SCALE_CHECK.BASE_URL}/scale-check/active-driver`;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const personName = searchParams.get("personName") ?? "";
    const personCode = searchParams.get("personCode") ?? "";

    const url = `${ACTIVE_DRIVERS_API}?personName=${encodeURIComponent(personName)}&personCode=${encodeURIComponent(personCode)}`;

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
        { error: data?.message || "Failed to fetch active drivers" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[Active Drivers GET] Exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
