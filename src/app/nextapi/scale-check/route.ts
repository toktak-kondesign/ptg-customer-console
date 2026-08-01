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
      redirect: "manual",
    });

    // If redirected (301/302), follow manually preserving auth header
    if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
      const redirectUrl = response.headers.get("location")!;
      const redirectResponse = await fetch(redirectUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: SCALE_CHECK.TOKEN,
        },
      });
      const redirectData = await redirectResponse.json().catch(() => ({}));
      if (!redirectResponse.ok) {
        return NextResponse.json(
          { error: redirectData?.message || "Failed to fetch scale-check data" },
          { status: redirectResponse.status }
        );
      }
      return NextResponse.json(redirectData);
    }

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
