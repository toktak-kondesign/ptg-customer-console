import { NextRequest, NextResponse } from "next/server";

// kdsdev.ptgpms.com is only reachable from local dev machines, not from
// deployed server environments, so always use the production domain here.
const PMS_API_BASE = "https://www.ptgpms.com/api/v1";
const PMS_API_TOKEN =
  "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJUb2siLCJqdGkiOiJmNDU2NDc0Ny1lODA3LTQxOGUtOWY1My0xZDRkMTkxOWQyYWMiLCJTeXN0ZW1OYW1lIjoiUFRHUE8iLCJUb2tlbkdyb3VwIjoiUE9TWVNURU0iLCJleHAiOjIwNzAxMjc1MjUsImlzcyI6Imh0dHBzOi8vd3d3LnB0Zy5jby50aCIsImF1ZCI6IlRPS0Nvbm5lY3QifQ.Hh6GOL58yvF1LzQ4TgfWp4olcMZl0_ATVZGjc5cMetU";

const ACTIVE_DRIVERS_API = `${PMS_API_BASE}/select/activeDrivers`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    const response = await fetch(ACTIVE_DRIVERS_API, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: PMS_API_TOKEN,
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { error: data?.message || "Failed to fetch active drivers" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[Active Drivers POST] Exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
