import { NextRequest, NextResponse } from "next/server";

const RAW_API_BASE_URL =
  process.env.REPAIR_REQUEST_API_BASE_URL ||
  process.env.PO_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_BASE_URL ||
  "https://kdsdev.ptgpms.com/api";

const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, "");

const CLIENT_ID =
  process.env.PMS_API_CLIENT_ID ||
  process.env.X_CLIENT_ID ||
  "44ba3b95-469a-4a7c-9c60-6063bac48b44";

const CLIENT_SECRET =
  process.env.PMS_API_CLIENT_SECRET ||
  process.env.X_CLIENT_SECRET ||
  "c30bdb6086ebcb212d8461fee736bf7d5354c5c240f2fba4b73af5435a8bf75e";

/**
 * GET /b-api/v1/repair-request/get-equipment?serviceReq_id=...
 * Proxy ไปยัง ${API_BASE_URL}/v1/repair-request/get-equipment
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceReqId = searchParams.get("serviceReq_id") || "";
    const targetUrl = `${API_BASE_URL}/v1/repair-request/get-equipment?serviceReq_id=${encodeURIComponent(
      serviceReqId
    )}`;
    console.log("targetUrl ===> ", targetUrl);

    let response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        accept: "application/json",
        "Content-Type": "application/json",
        "X-Client-Id": CLIENT_ID,
        "X-Client-Secret": CLIENT_SECRET,
      },
      cache: "no-store",
    });

    // หากได้ 404 และใน URL มี /api/v1 ให้ลอง fallback ไปที่ /v1 โดยตรง
    if (response.status === 404 && targetUrl.includes("/api/v1/")) {
      const fallbackUrl = targetUrl.replace("/api/v1/", "/v1/");
      console.log("fallbackUrl (no /api) ===> ", fallbackUrl);
      const fallbackRes = await fetch(fallbackUrl, {
        method: "GET",
        headers: {
          accept: "application/json",
          "Content-Type": "application/json",
          "X-Client-Id": CLIENT_ID,
          "X-Client-Secret": CLIENT_SECRET,
        },
        cache: "no-store",
      });
      if (fallbackRes.ok) {
        response = fallbackRes;
      }
    }

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        {
          status: false,
          message: `External API error (${response.status})`,
          error: errText,
          data: [],
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error in get-equipment proxy route:", error);
    return NextResponse.json(
      {
        status: false,
        message: "Internal server error",
        error: error?.message || String(error),
        data: [],
      },
      { status: 500 }
    );
  }
}
