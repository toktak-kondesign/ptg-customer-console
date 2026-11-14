import { NextRequest, NextResponse } from "next/server";
import { API_CONFIG } from "@/services/weightMonitoringApiConfig";

const PTGPMS_BASE_URL =
  process.env.PTGPMS_API_BASE_URL ||
  API_CONFIG?.PTGPMS?.BASE_URL ||
  process.env.NEXT_PUBLIC_API_PTGPMSAPI_PROD ||
  process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV ||
  "https://www.ptg.co.th/ptgpmsapi";

const PTGPMS_AUTH_TOKEN =
  process.env.NEXT_PUBLIC_PTGPMS_AUTH_TOKEN ||
  process.env.PTGPMS_AUTH_TOKEN ||
  API_CONFIG?.PTGPMS?.AUTH_TOKEN ||
  process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_DEV ||
  process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_PROD ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJUb2siLCJqdGkiOiJhYTI0YWMyMS05OTI2LTRkOTktYmViZi1lNTM5MTJhMzA1YzkiLCJTeXN0ZW1OYW1lIjoidG9rLWVxdWlwIiwiVG9rZW5Hcm91cCI6IkVRVUlQIiwiZXhwIjoyMDYwNTAwNzM5LCJpc3MiOiJodHRwczovL3d3dy5wdGcuY28udGgiLCJhdWQiOiJUT0tDb25uZWN0In0.zZdapYDFGXm8WKpt4aUjWjMMMLjQRuQpFdQA1oMFqtE";

/**
 * POST /b-api/v1/master/divisions
 * Proxy to ${PTGPMS_BASE_URL}/v1/master/divisions
 */
export async function POST(request: NextRequest) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds timeout

  try {
    const body = await request.json().catch(() => ({}));

    const reqBody = {
      createdDateStart: body?.createdDateStart || "",
      createdDateEnd: body?.createdDateEnd || "",
      modifiedDateStart: body?.modifiedDateStart || "",
      modifiedDateEnd: body?.modifiedDateEnd || "",
    };

    const targetUrl = `${PTGPMS_BASE_URL}/v1/master/divisions`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    if (PTGPMS_AUTH_TOKEN) {
      headers["Authorization"] = `Bearer ${PTGPMS_AUTH_TOKEN}`;
    }

    const response = await fetch(targetUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(reqBody),
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn("External master divisions API non-200:", response.status);
      const errText = await response.text();
      return NextResponse.json(
        { status: false, message: `Failed with status ${response.status}`, error: errText },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    clearTimeout(timeoutId);
    console.error("Error in /b-api/v1/master/divisions proxy:", error);
    return NextResponse.json(
      { status: false, message: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /b-api/v1/master/divisions
 * Support GET requests for convenience
 */
export async function GET(request: NextRequest) {
  return POST(request);
}
