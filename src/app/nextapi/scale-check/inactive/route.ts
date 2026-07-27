import { NextResponse } from "next/server";
import { SCALE_CHECK } from "@/services/weightMonitoringApiConfig";

const SCALE_CHECK_INACTIVE_API = `${SCALE_CHECK.BASE_URL}/scale-check/inactive`;

export async function GET() {
  try {
    const response = await fetch(SCALE_CHECK_INACTIVE_API, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: SCALE_CHECK.TOKEN,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { error: data?.message || "Failed to fetch inactive records" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[Scale Check Inactive GET] Exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
