import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/services/weightMonitoringApiConfig";

export async function POST(request: NextRequest) {
  try {
    const { encryptedUsername, skip } = await request.json();

    if (!encryptedUsername) {
      return NextResponse.json(
        { error: "Missing encrypted username" },
        { status: 400 }
      );
    }

    const url = skip === true
      ? getApiUrl.employeeGenToken(encryptedUsername)
      : getApiUrl.employeeLogin(encryptedUsername);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.message || "Employee login failed", status: response.status },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[Weight Monitoring Employee Login] Exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
