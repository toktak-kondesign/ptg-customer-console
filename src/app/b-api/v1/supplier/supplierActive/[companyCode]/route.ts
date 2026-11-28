import { NextRequest, NextResponse } from "next/server";

const APPROVAL_BASE_URL =
  process.env.NEXT_PUBLIC_API_APPROVALAPIEX ||
  process.env.NEXT_PUBLIC_API_APPROVALAPIEX_PROD ||
  "https://depwn2021.ptg.co.th/approvalapiex";

interface RouteParams {
  params: {
    companyCode: string;
  } | Promise<{ companyCode: string }>;
}

/**
 * POST /b-api/v1/supplier/supplierActive/[companyCode]
 * Proxy request ไปยัง External Approval API:
 * ${APPROVAL_BASE_URL}/v1/supplier/supplierActive/${companyCode}
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const companyCode = resolvedParams.companyCode;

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

    const targetUrl = `${APPROVAL_BASE_URL}/v1/supplier/supplierActive/${encodeURIComponent(
      companyCode
    )}`;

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
        page: body.page ?? 1,
        pageSize: body.pageSize ?? 100,
        searchText: body.searchText ?? "",
        vendorID: body.vendorID ?? "",
        dateStart: body.dateStart ?? "",
        dateEnd: body.dateEnd ?? "",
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
      "[API Error] /b-api/v1/supplier/supplierActive/[companyCode]:",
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
