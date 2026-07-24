import { NextRequest, NextResponse } from "next/server";
import { API_CONFIG, getApiUrl } from "@/services/weightMonitoringApiConfig";

export async function POST(request: NextRequest) {
  try {
    const { username, timestamp } = await request.json();

    if (!username || !timestamp) {
      return NextResponse.json(
        { error: "Missing required parameters" },
        { status: 400 }
      );
    }

    const url = getApiUrl.validateLogin(username, timestamp);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_CONFIG.PTGPMS.AUTH_TOKEN}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.message || "Validation failed", status: response.status },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[Weight Monitoring Validate Login] Exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
