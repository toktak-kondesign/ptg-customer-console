import { NextResponse } from "next/server";

const EMPLOYEES_BASE_URL = "https://www.ptg.co.th/PTGPmsApi/v1";
const EMPLOYEES_TOKEN =
  "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJUb2siLCJqdGkiOiJhYTI0YWMyMS05OTI2LTRkOTktYmViZi1lNTM5MTJhMzA1YzkiLCJTeXN0ZW1OYW1lIjoidG9rLWVxdWlwIiwiVG9rZW5Hcm91cCI6IkVRVUlQIiwiZXhwIjoyMDYwNTAwNzM5LCJpc3MiOiJodHRwczovL3d3dy5wdGcuY28udGgiLCJhdWQiOiJUT0tDb25uZWN0In0.zZdapYDFGXm8WKpt4aUjWjMMMLjQRuQpFdQA1oMFqtE";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      page?: number;
      pageSize?: number;
      searchText?: string;
      dateStart?: string;
      dateEnd?: string;
    };

    const response = await fetch(`${EMPLOYEES_BASE_URL}/emp/employees`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: EMPLOYEES_TOKEN,
      },
      body: JSON.stringify({
        page: body.page ?? 1,
        pageSize: body.pageSize ?? 2000,
        searchText: body.searchText ?? "",
        dateStart: body.dateStart ?? "",
        dateEnd: body.dateEnd ?? "",
      }),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to fetch employees" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("[API /emp/employees] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
