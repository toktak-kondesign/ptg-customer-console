import { NextRequest, NextResponse } from "next/server";

const APPROVAL_BASE_URL =
  process.env.NEXT_PUBLIC_API_APPROVALAPIEX ||
  process.env.NEXT_PUBLIC_API_APPROVALAPIEX_PROD ||
  "https://depwn2021.ptg.co.th/approvalapiex";

interface RouteParams {
  params: {
    companyCode: string;
    warehouseCode: string;
  } | Promise<{ companyCode: string; warehouseCode: string }>;
}

/**
 * GET /b-api/v1/erp/getSubWarehouseAll/[companyCode]/[warehouseCode]
 * Proxy request ไปยัง External Approval API:
 * ${APPROVAL_BASE_URL}/v1/erp/getSubWarehouseAll/${companyCode}/${warehouseCode}
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const { companyCode, warehouseCode } = resolvedParams;

    if (!companyCode || !warehouseCode) {
      return NextResponse.json(
        { error: "companyCode and warehouseCode are required" },
        { status: 400 }
      );
    }

    const authHeader =
      request.headers.get("authorization") ||
      request.headers.get("Authorization");

    const targetUrl = `${APPROVAL_BASE_URL}/v1/erp/getSubWarehouseAll/${encodeURIComponent(
      companyCode
    )}/${encodeURIComponent(warehouseCode)}`;

    const headers: Record<string, string> = {
      accept: "*/*",
      "Content-Type": "application/json",
    };

    if (authHeader) {
      headers["Authorization"] = authHeader.startsWith("Bearer ")
        ? authHeader
        : `Bearer ${authHeader}`;
    }

    const externalResponse = await fetch(targetUrl, {
      method: "GET",
      headers,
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
      "[API Error] /b-api/v1/erp/getSubWarehouseAll/[companyCode]/[warehouseCode]:",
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
