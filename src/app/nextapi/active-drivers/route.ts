import { NextRequest, NextResponse } from "next/server";
import https from "node:https";

const PMS_API_HOST = "kdsdev.ptgpms.com";
const PMS_API_PATH = "/api/v1/select/activeDrivers";
const PMS_API_TOKEN =
  "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJUb2siLCJqdGkiOiJmNDU2NDc0Ny1lODA3LTQxOGUtOWY1My0xZDRkMTkxOWQyYWMiLCJTeXN0ZW1OYW1lIjoiUFRHUE8iLCJUb2tlbkdyb3VwIjoiUE9TWVNURU0iLCJleHAiOjIwNzAxMjc1MjUsImlzcyI6Imh0dHBzOi8vd3d3LnB0Zy5jby50aCIsImF1ZCI6IlRPS0Nvbm5lY3QifQ.Hh6GOL58yvF1LzQ4TgfWp4olcMZl0_ATVZGjc5cMetU";

const ACTIVE_DRIVERS_API = `https://${PMS_API_HOST}${PMS_API_PATH}`;

// When this Next.js app is deployed on the SAME server as kdsdev.ptgpms.com,
// hairpin NAT prevents the server from reaching its own public domain/IP,
// causing a connect timeout. Set PMS_API_LOOPBACK_IP=127.0.0.1 in that
// server's environment to route the request through loopback instead, while
// still sending the correct Host header and TLS SNI so nginx routes it
// correctly and the certificate validates.
const LOOPBACK_IP = process.env.PMS_API_LOOPBACK_IP;

function fetchViaLoopback(body: string): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: LOOPBACK_IP,
        servername: PMS_API_HOST,
        path: PMS_API_PATH,
        method: "POST",
        headers: {
          Host: PMS_API_HOST,
          Accept: "application/json",
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          Authorization: PMS_API_TOKEN,
        },
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => resolve({ status: res.statusCode || 0, text: data }));
      }
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const bodyStr = JSON.stringify(body);

    let status: number;
    let data: unknown;

    if (LOOPBACK_IP) {
      const result = await fetchViaLoopback(bodyStr);
      status = result.status;
      data = JSON.parse(result.text || "{}");
    } else {
      const response = await fetch(ACTIVE_DRIVERS_API, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: PMS_API_TOKEN,
        },
        body: bodyStr,
      });
      status = response.status;
      data = await response.json().catch(() => ({}));
    }

    if (status < 200 || status >= 300) {
      const errData = data as { message?: string } | undefined;
      return NextResponse.json(
        { error: errData?.message || "Failed to fetch active drivers" },
        { status }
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
