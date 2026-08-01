import { NextRequest, NextResponse } from "next/server";
import { SCALE_CHECK } from "@/services/weightMonitoringApiConfig";

const SCALE_CHECK_API = `${SCALE_CHECK.BASE_URL}/scale-check`;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const keyword = searchParams.get("keyword") ?? "";
    const month = searchParams.get("month") ?? "";

    const url = `${SCALE_CHECK_API}?keyword=${encodeURIComponent(
      keyword
    )}&month=${encodeURIComponent(month)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: SCALE_CHECK.TOKEN,
      },
    });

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
      {
        error: "Internal server error",
        debugMessage: error instanceof Error ? error.message : String(error),
        debugCause: error instanceof Error && error.cause ? String(error.cause) : undefined,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await fetch(SCALE_CHECK_API, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: SCALE_CHECK.TOKEN,
      },
      body: JSON.stringify(body),
    });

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
