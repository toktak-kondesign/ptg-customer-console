import { fetchWithLoopback } from "@/utils/loopbackFetch";

const DEV_PO_PERMISSION_API_URL =
  "https://deppo.ptg.co.th/api/permission-po-pr/external";
const PROD_PO_PERMISSION_API_URL =
  "https://po.ptg.co.th/api/permission-po-pr/external";

function getPoPermissionApiUrl(request?: Request): string {
  const configuredUrl = process.env.PTG_PO_PERMISSION_API_URL?.trim();
  if (configuredUrl) return configuredUrl;

  if (request) {
    const host =
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      new URL(request.url).hostname;
    const lowerHost = host.toLowerCase();
    if (
      lowerHost.includes("localhost") ||
      lowerHost.includes("127.0.0.1") ||
      lowerHost.includes("kdsdev")
    ) {
      return DEV_PO_PERMISSION_API_URL;
    }
  }

  return process.env.NODE_ENV === "production"
    ? PROD_PO_PERMISSION_API_URL
    : DEV_PO_PERMISSION_API_URL;
}

function getPermissionHeaders(): Record<string, string> {
  const clientId =
    process.env.PTG_PO_PERMISSION_CLIENT_ID ||
    process.env.PMS_API_CLIENT_ID ||
    "44ba3b95-469a-4a7c-9c60-6063bac48b44";
  const clientSecret =
    process.env.PTG_PO_PERMISSION_CLIENT_SECRET ||
    process.env.PMS_API_CLIENT_SECRET ||
    "c30bdb6086ebcb212d8461fee736bf7d5354c5c240f2fba4b73af5435a8bf75e";

  return {
    "x-client-id": clientId,
    "x-client-secret": clientSecret,
  };
}

export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const personCode = searchParams.get("personCode")?.trim() || "";
    const type = searchParams.get("type")?.trim() || "po";

    if (!personCode) {
      return Response.json(
        { status: 400, message: "personCode is required", data: [] },
        { status: 400 }
      );
    }

    const externalUrl = new URL(getPoPermissionApiUrl(request));
    externalUrl.searchParams.set("type", type);
    externalUrl.searchParams.set("personCode", personCode);

    const externalResponse = await fetchWithLoopback(externalUrl.toString(), {
      method: "GET",
      headers: getPermissionHeaders(),
      cache: "no-store",
    });

    const contentType = externalResponse.headers.get("content-type") ?? "";
    const body = contentType.includes("application/json")
      ? await externalResponse.json().catch(() => null)
      : await externalResponse.text().catch(() => "");

    if (!externalResponse.ok) {
      return Response.json(
        {
          status: externalResponse.status,
          message:
            (body && typeof body === "object" && "message" in body && String((body as any).message)) ||
            `Failed to fetch PO permission: ${externalResponse.status}`,
          data: [],
        },
        { status: externalResponse.status }
      );
    }

    return Response.json(body);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return Response.json(
      {
        status: 500,
        message: `Failed to fetch PO permission: ${message}`,
        data: [],
      },
      { status: 500 }
    );
  }
}
