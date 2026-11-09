import { NextRequest, NextResponse } from "next/server";

const APPROVAL_BASE_URL =
  process.env.NEXT_PUBLIC_API_APPROVALAPIEX ||
  process.env.NEXT_PUBLIC_API_APPROVALAPIEX_PROD ||
  "https://depwn2021.ptg.co.th/approvalapiex";

interface RouteParams {
  params: {
    companyCode: string;
    partNum: string;
  } | Promise<{ companyCode: string; partNum: string }>;
}

/**
 * POST /api/v1/erp/getPartClass/[companyCode]/[partNum]
 * Proxy request ไปยัง External Approval API:
 * ${APPROVAL_BASE_URL}/v1/erp/getPartClass/${companyCode}/${partNum}
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const companyCode = resolvedParams.companyCode;
    const partNum = resolvedParams.partNum || "ALL";

    if (!companyCode) {
      return NextResponse.json(
        { error: "Company code is required" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const authHeader =
      request.headers.get("authorization") ||
      request.headers.get("Authorization");

    const targetUrl = `${APPROVAL_BASE_URL}/v1/erp/getPartClass/${encodeURIComponent(
      companyCode
    )}/${encodeURIComponent(partNum)}`;

    const headers: Record<string, string> = {
      accept: "*/*",
      "Content-Type": "application/json",
    };

    if (authHeader) {
      headers["Authorization"] = authHeader;
    }

    const externalResponse = await fetch(targetUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        searchTerm: body.searchTerm ?? "",
        ...body,
      }),
    });

    const data = await externalResponse.json().catch(() => null);

    if (!externalResponse.ok) {
      return NextResponse.json(
        data || { error: `External API error: ${externalResponse.status}` },
        { status: externalResponse.status }
      );
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error(
      "[API Error] /api/v1/erp/getPartClass/[companyCode]/[partNum]:",
      error
    );
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error?.message || "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
