import { NextRequest, NextResponse } from "next/server";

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

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ poNumberTemp: string }> }
) {
  try {
    const { poNumberTemp } = await context.params;

    if (!poNumberTemp || !poNumberTemp.trim()) {
      return NextResponse.json(
        { status: false, message: "poNumberTemp is required" },
        { status: 400 }
      );
    }

    const encodedTempNo = encodeURIComponent(poNumberTemp.trim());
    const upstreamUrl = `${PO_API_BASE_URL}/v1/po-request/by-po-number-temp/${encodedTempNo}`;

    const upstreamRes = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Client-Id": PO_CLIENT_ID,
        "X-Client-Secret": PO_CLIENT_SECRET,
      },
      cache: "no-store",
    });

    const rawText = await upstreamRes.text();
    let parsed: unknown;
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = { raw: rawText };
    }

    return NextResponse.json(parsed, { status: upstreamRes.status });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to proxy PO request lookup";
    return NextResponse.json(
      {
        status: false,
        message,
      },
      { status: 500 }
    );
  }
}
