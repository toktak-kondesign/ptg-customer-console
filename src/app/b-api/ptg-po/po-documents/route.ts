import type {
  GetPurchaseOrderDocumentsResponse,
} from "@/interfaces/po-documents";
import {
  AdminAuthorizationError,
  requireValidAdminAuthorization,
} from "@/lib/adminRouteAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PO_NUMBER_LENGTH = 100;
const PO_DOCUMENTS_TIMEOUT_MS = 20_000;
const NON_PRODUCTION_PO_NUMBER = "P6909-0911";

interface RequestBody {
  poNumber?: unknown;
}

function jsonResponse(
  body: GetPurchaseOrderDocumentsResponse,
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      Vary: "Authorization",
    },
  });
}

function errorResponse(code: string, message: string, status: number): Response {
  return jsonResponse({ success: false, code, message }, status);
}

function getPtgPoDocumentsUrl(): URL {
  const configuredUrl = process.env.PTG_PO_REQUEST_API_URL?.trim();
  if (!configuredUrl) {
    throw new Error("PTG_PO_REQUEST_API_URL is not configured");
  }

  const poRequestUrl = new URL(configuredUrl);
  return new URL("/api/purchase-orders/documents", poRequestUrl.origin);
}

function getAuthorization(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization : null;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export async function POST(request: Request): Promise<Response> {
  try {
    // await requireValidAdminAuthorization(request);
  } catch (error) {
    if (error instanceof AdminAuthorizationError) {
      return errorResponse(
        "UNAUTHORIZED",
        error.status === 401
          ? "กรุณาเข้าสู่ระบบผู้ดูแลก่อนเปิดเอกสาร"
          : "ไม่สามารถตรวจสอบสิทธิ์ผู้ดูแลได้ในขณะนี้",
        error.status,
      );
    }

    return errorResponse("UNAUTHORIZED", "ไม่สามารถตรวจสอบสิทธิ์ผู้ดูแลได้", 401);
  }

  const authorization = getAuthorization(request);
  if (!authorization) {
    return errorResponse("UNAUTHORIZED", "กรุณาระบุ Authorization แบบ Bearer token", 401);
  }

  let body: RequestBody;
  try {
    body = await request.json() as RequestBody;
  } catch {
    return errorResponse("INVALID_REQUEST", "request body ต้องเป็น JSON", 400);
  }

  const requestedPoNumber = typeof body.poNumber === "string" ? body.poNumber.trim() : "";
  if (!requestedPoNumber || requestedPoNumber.length > MAX_PO_NUMBER_LENGTH) {
    return errorResponse("INVALID_REQUEST", "poNumber is required.", 400);
  }
  const poNumber = process.env.NEXT_PUBLIC_ENVIRONMENT === "production"
    ? requestedPoNumber
    : NON_PRODUCTION_PO_NUMBER;

  let documentsUrl: URL;
  try {
    documentsUrl = getPtgPoDocumentsUrl();
  } catch {
    return errorResponse(
      "PO_DOCUMENTS_NOT_CONFIGURED",
      "ยังไม่ได้ตั้งค่าการเชื่อมต่อระบบ PO",
      503,
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PO_DOCUMENTS_TIMEOUT_MS);

  try {
    const upstreamResponse = await fetch(documentsUrl, {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ poNumber }),
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: {
        "Content-Type": upstreamResponse.headers.get("content-type") ?? "application/json; charset=utf-8",
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
        Vary: "Authorization",
      },
    });
  } catch (error) {
    if (isAbortError(error)) {
      return errorResponse(
        "PO_DOCUMENTS_TIMEOUT",
        "ระบบ PO ใช้เวลาตอบกลับนานเกินกำหนด",
        504,
      );
    }

    return errorResponse(
      "PO_DOCUMENTS_UNAVAILABLE",
      "ไม่สามารถเชื่อมต่อระบบ PO เพื่อดึงเอกสารได้",
      502,
    );
  } finally {
    clearTimeout(timeout);
  }
}
