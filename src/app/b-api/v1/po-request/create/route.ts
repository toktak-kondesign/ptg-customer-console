import { NextRequest, NextResponse } from "next/server";
import { PoRequestInterface } from "@/types/po";

const PO_API_BASE_URL =
  process.env.PO_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_BASE_URL ||
  "http://localhost";

const PO_CLIENT_ID =
  process.env.PO_CLIENT_ID ||
  process.env.REPAIR_REQUEST_CLIENT_ID ||
  "44ba3b95-469a-4a7c-9c60-6063bac48b44";

const PO_CLIENT_SECRET =
  process.env.PO_CLIENT_SECRET ||
  process.env.REPAIR_REQUEST_CLIENT_SECRET ||
  "c30bdb6086ebcb212d8461fee736bf7d5354c5c240f2fba4b73af5435a8bf75e";

/**
 * POST /b-api/v1/po-request/create
 * Proxy ไปยัง ${PO_API_BASE_URL}/v1/po-request/create
 */
export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    const targetUrl = `${PO_API_BASE_URL}/v1/po-request/create`;
    console.log("🚀 [createPoRequest] Forwarding to:", targetUrl);

    let upstreamHeaders: Record<string, string> = {
      accept: "application/json",
      "X-Client-Id": PO_CLIENT_ID,
      "X-Client-Secret": PO_CLIENT_SECRET,
    };
    let upstreamBody: BodyInit;

    if (contentType.includes("multipart/form-data")) {
      const incomingForm = await request.formData();
      const upstreamForm = new FormData();
      for (const [key, val] of incomingForm.entries()) {
        if (typeof val === "object" && val !== null && "arrayBuffer" in val) {
          const fileObj = val as File;
          upstreamForm.append(key, fileObj, fileObj.name || "document.pdf");
        } else {
          upstreamForm.append(key, String(val));
        }
      }
      upstreamBody = upstreamForm;
    } else {
      const body: PoRequestInterface = await request.json();
      upstreamHeaders["Content-Type"] = "application/json";
      upstreamBody = JSON.stringify(body);
    }

    const response = await fetch(targetUrl, {
      method: "POST",
      headers: upstreamHeaders,
      body: upstreamBody,
      cache: "no-store",
    });

    const data = await response.json().catch(async () => {
      const text = await response.text();
      return { raw: text };
    });

    if (!response.ok) {
      console.error("❌ [createPoRequest] Upstream returned error:", response.status, data);
      return NextResponse.json(
        {
          status: false,
          message: data?.message || `Upstream API error (${response.status})`,
          error: data,
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    console.error("❌ [createPoRequest] Internal Error:", error);
    return NextResponse.json(
      {
        status: false,
        message: error?.message || "Internal server error",
        error: String(error),
      },
      { status: 500 }
    );
  }
}
