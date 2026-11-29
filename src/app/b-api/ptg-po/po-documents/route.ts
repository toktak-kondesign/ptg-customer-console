import type {
  GetPurchaseOrderDocumentsResponse,
} from "@/types/po-documents";
import { fetchWithLoopback } from "@/utils/loopbackFetch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PO_NUMBER_LENGTH = 100;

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
  const configuredUrl =
    process.env.API_DOCUMENT_URL?.trim() ||
    process.env.PTG_PO_REQUEST_API_URL?.trim();
  if (!configuredUrl) {
    throw new Error("API_DOCUMENT_URL is not configured");
  }

  const baseUrl = new URL(configuredUrl);
  return new URL("/purchase-orders/documents", baseUrl.origin);
}

function getAuthorization(request: Request): string | null {
  const envToken = process.env.API_DOCUMENT_TOKEN?.trim();
  if (envToken) {
    return envToken.startsWith("Bearer ") ? envToken : `Bearer ${envToken}`;
  }
  const authorization = request.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization : null;
}

export async function POST(request: Request): Promise<Response> {
  const authorization = getAuthorization(request);
  if (!authorization) {
    return errorResponse(
      "PO_DOCUMENTS_NOT_CONFIGURED",
      "ยังไม่ได้ตั้งค่า API_DOCUMENT_TOKEN สำหรับเชื่อมต่อระบบเอกสาร",
      503,
    );
  }

  const usertoken =
    request.headers
      .get("usertoken")
      ?.replace(/^Bearer\s+/i, "")
      .trim() || "";
  if (!usertoken) {
    return errorResponse(
      "UNAUTHORIZED",
      "ไม่พบ usertoken จากระบบ Approval กรุณาเข้าสู่ระบบใหม่อีกครั้ง",
      401,
    );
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
  const poNumber = requestedPoNumber;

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

  try {
    const upstreamResponse = await fetchWithLoopback(documentsUrl.toString(), {
      method: "POST",
      headers: {
        Authorization: authorization,
        usertoken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ poNumber }),
      cache: "no-store",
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
  } catch {
    return errorResponse(
      "PO_DOCUMENTS_UNAVAILABLE",
      "ไม่สามารถเชื่อมต่อระบบ PO เพื่อดึงเอกสารได้",
      502,
    );
  }
}
