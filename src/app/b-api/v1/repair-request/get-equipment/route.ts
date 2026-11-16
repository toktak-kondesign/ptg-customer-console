import { NextRequest, NextResponse } from "next/server";
import callApi, { API_BASE_URL } from "@/services/api";


// const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://kdsdev.ptgpms.com/api";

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
    console.log("targetUrl ===> ", targetUrl)
    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        accept: "application/json",
        "Content-Type": "application/json",
        "X-Client-Id": CLIENT_ID,
        "X-Client-Secret": CLIENT_SECRET,
      },
      cache: "no-store",
    });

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
