import type { NextRequest } from "next/server";
import { SITE_BASE_URL } from "@/lib/env";
import { getClientIp, logCustomerAccess } from "@/lib/access-log";

// Proxy ไปยัง backend PTGWeb/CRM เดิม (หลีกเลี่ยง CORS) — อนุญาตเฉพาะ endpoint ที่หน้า QR Code ใช้
const ROUTES: Record<string, { method: "GET" | "POST"; path: string }> = {
  "PTGWeb/DecryptUrl": { method: "GET", path: "/PTGWeb/DecryptUrl" },
  "PTGWeb/EncryptUrl": { method: "POST", path: "/PTGWeb/EncryptUrl" },
  "CRM/findSaleType": { method: "POST", path: "/CRM/findSaleType" },
  "CRM/SaveGenCashQRCode": { method: "POST", path: "/CRM/SaveGenCashQRCode" },
  "CRM/GenQRCode": { method: "GET", path: "/CRM/GenQRCode/" },
};

const QR_CREATE_ROUTE = "CRM/SaveGenCashQRCode";
const QR_MODULE = "my-credit-qrcode";
const TIMEOUT_MS = 10_000;
const textDecoder = new TextDecoder();

const formValue = (form: URLSearchParams, key: string) =>
  form.get(key)?.trim() || "-";

function logQrCodeGeneration(
  request: NextRequest,
  body: string,
  upstreamStatus: number | null,
  responseText: string,
  upstreamError?: string,
) {
  const form = new URLSearchParams(body);
  const success =
    upstreamStatus !== null &&
    upstreamStatus >= 200 &&
    upstreamStatus < 300 &&
    responseText.startsWith("OK");
  const createDate = responseText.split(",")[2]?.trim() ?? "";
  const upstreamMessage = responseText.trim();
  const errorMessage = success
    ? null
    : upstreamError ??
      (upstreamMessage && !upstreamMessage.startsWith("OK")
        ? upstreamMessage
        : `Upstream returned ${upstreamStatus ?? "error"}`);

  logCustomerAccess({
    custID: form.get("CustID"),
    username: form.get("EmpCode"),
    module: QR_MODULE,
    action: "CREATE",
    detail:
      `สร้าง QR Code จำนวน ${formValue(form, "Amount")} บาท ` +
      `Company=${formValue(form, "Company")} ` +
      `TypeQRCode=${formValue(form, "TypeQRCode")} ` +
      `SaleType=${formValue(form, "SaleType")}` +
      (success && createDate ? ` เวลาสร้าง=${createDate}` : ""),
    payload: Object.fromEntries(form),
    result: success ? "SUCCESS" : "FAIL",
    errorMessage,
    ipAddress: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
  });
}

async function proxy(request: NextRequest): Promise<Response> {
  const key = request.nextUrl.pathname
    .replace(/^\/api\/ptgweb\/?/, "")
    .replace(/\/$/, "");
  const route = ROUTES[key];
  if (!route || route.method !== request.method) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const base = (process.env.PTG_WEB_API_URL || SITE_BASE_URL).replace(/\/+$/, "");
  let body = "";

  try {
    if (route.method === "POST") body = await request.text();

    const upstream = await fetch(`${base}${route.path}${request.nextUrl.search}`, {
      method: route.method,
      headers:
        route.method === "POST"
          ? { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" }
          : undefined,
      body: route.method === "POST" ? body : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const responseBody = await upstream.arrayBuffer();

    if (key === QR_CREATE_ROUTE) {
      logQrCodeGeneration(
        request,
        body,
        upstream.status,
        textDecoder.decode(responseBody),
      );
    }

    return new Response(responseBody, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "text/plain",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    const message = timedOut ? "Upstream timeout" : "Upstream unreachable";
    if (key === QR_CREATE_ROUTE) {
      logQrCodeGeneration(request, body, null, "", message);
    }
    return Response.json(
      { error: message },
      { status: timedOut ? 504 : 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
