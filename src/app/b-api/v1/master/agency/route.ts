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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { departmentCode, agencyId } = body;

    const reqBody = {
      createdDateStart: "",
      createdDateEnd: "",
      modifiedDateStart: "",
      modifiedDateEnd: "",
    };

    const url = `${PTGPMS_BASE_URL}/v1/master/sections`;
    console.log("🚀 [getAgency] Requesting to:", url);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      accept: "application/json",
    };

    if (PTGPMS_AUTH_TOKEN) {
      headers["Authorization"] = `Bearer ${PTGPMS_AUTH_TOKEN}`;
    }

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(reqBody),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("❌ [getAgency] API returned error:", data);
      return NextResponse.json(
        { error: data?.message || "getAgency failed", status: response.status },
        { status: response.status }
      );
    }

    let agencyList: any[] = [];
    if (data?.status === "success" || data?.results) {
      const sections = data?.results?.sections || data?.sections || [];
      // Filter by departmentCode (matching parentOrgUnit1)
      if (departmentCode) {
        agencyList = sections.filter(
          (item: any) => item.parentOrgUnit1 === departmentCode
        );
      } else {
        agencyList = sections;
      }

      if (agencyId) {
        agencyList = agencyList.filter(
          (item: any) => item.orgUnitCode === agencyId
        );
      }
    }

    return NextResponse.json({ data: agencyList }, { status: response.status });
  } catch (error) {
    console.error("❌ [getAgency] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const departmentCode = searchParams.get("departmentCode") || "";
  const agencyId = searchParams.get("agencyId") || "";

  // Forward to POST handler
  const dummyRequest = new NextRequest(request.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ departmentCode, agencyId }),
  });

  return POST(dummyRequest);
}
