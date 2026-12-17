import type { NextRequest } from "next/server";
import { SITE_BASE_URL } from "@/lib/env";

// Proxy ไปยัง backend PTGWeb/CRM เดิม (หลีกเลี่ยง CORS) — อนุญาตเฉพาะ endpoint ที่หน้า QR Code ใช้
const ROUTES: Record<string, { method: "GET" | "POST"; path: string }> = {
  "PTGWeb/DecryptUrl": { method: "GET", path: "/PTGWeb/DecryptUrl" },
  "PTGWeb/EncryptUrl": { method: "POST", path: "/PTGWeb/EncryptUrl" },
  "CRM/findSaleType": { method: "POST", path: "/CRM/findSaleType" },
  "CRM/SaveGenCashQRCode": { method: "POST", path: "/CRM/SaveGenCashQRCode" },
  "CRM/GenQRCode": { method: "GET", path: "/CRM/GenQRCode/" },
};

const TIMEOUT_MS = 10_000;

async function proxy(request: NextRequest): Promise<Response> {
  const key = request.nextUrl.pathname
    .replace(/^\/api\/ptgweb\/?/, "")
    .replace(/\/$/, "");
  const route = ROUTES[key];
  if (!route || route.method !== request.method) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const base = (process.env.PTG_WEB_API_URL || SITE_BASE_URL).replace(/\/+$/, "");

  try {
    const upstream = await fetch(`${base}${route.path}${request.nextUrl.search}`, {
      method: route.method,
      headers:
        route.method === "POST"
          ? { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" }
          : undefined,
      body: route.method === "POST" ? await request.text() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return new Response(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "text/plain",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return Response.json(
      { error: timedOut ? "Upstream timeout" : "Upstream unreachable" },
      { status: timedOut ? 504 : 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
