import type {
  GetPtgPoDetailResponse,
  PtgPoDetail,
  PtgPoDetailItem,
} from "@/types/erp";
import { fetchWithLoopback } from "@/utils/loopbackFetch";
import { parsePurchaseReason } from "@/utils/poItemDisplayUtils";

const DEV_PO_REQUEST_API_URL = "http://deppo.ptg.co.th/api/ptg-reward/po-request";
const PROD_PO_REQUEST_API_URL = "https://po.ptg.co.th/api/ptg-reward/po-request";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getNullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function getNullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function getPoRequestApiUrl(request?: Request): string {
  const configuredUrl = process.env.PTG_PO_REQUEST_API_URL?.trim();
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
      return DEV_PO_REQUEST_API_URL;
    }
  }

  return process.env.NODE_ENV === "production"
    ? PROD_PO_REQUEST_API_URL
    : DEV_PO_REQUEST_API_URL;
}

function getPoAttachmentUrl(filePdf: string | null, request?: Request): string | null {
  if (!filePdf?.trim()) return null;

  try {
    const poRequestUrl = new URL(getPoRequestApiUrl(request));
    return new URL(`/po-files/${encodeURIComponent(filePdf)}`, poRequestUrl.origin).toString();
  } catch {
    return null;
  }
}

function getPoRequestHeaders(): Record<string, string> {
  const clientId = process.env.PTG_PO_CLIENT_ID;
  const clientSecret = process.env.PTG_PO_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("PTG_PO_CLIENT_ID and PTG_PO_CLIENT_SECRET are required");
  }

  return {
    "x-client-id": clientId,
    "x-client-secret": clientSecret,
  };
}

function normalizePoDetailItem(value: unknown, index: number): PtgPoDetailItem | null {
  if (!isRecord(value)) return null;

  const partNum = getNullableString(value.partNum);
  const partDescription = getNullableString(value.partDescription);

  if (!partNum || !partDescription) return null;

  return {
    poRequestList_id: getNullableString(value.poRequestList_id) ?? `line-${index + 1}`,
    CreateLine: getNullableNumber(value.CreateLine),
    partNum,
    partDescription,
    poDescription: getNullableString(value.poDescription),
    orderQty: getNullableNumber(value.orderQty),
    poQty: getNullableNumber(value.poQty),
    poUnit: getNullableString(value.poUnit),
    uomDesc: getNullableString(value.uomDesc),
    poPrice: getNullableNumber(value.poPrice),
    poTotal: getNullableNumber(value.poTotal),
    status_approve: getNullableNumber(value.status_approve),
    supplierId: getNullableString(value.supplierId),
    supplierName: getNullableString(value.supplierName),
    wareHouseCode: getNullableString(value.wareHouseCode),
    wareHouseName: getNullableString(value.wareHouseName),
    subWarehouse: getNullableString(value.subWarehouse),
    subWarehouseName: getNullableString(value.subWarehouseName),
    remark: getNullableString(value.remark),
    reason: parsePurchaseReason(value.reason),
    POType: getNullableString(value.POType),
    classID: getNullableString(value.classID),
    className: getNullableString(value.className),
    supplierAddress: getNullableString(value.supplierAddress),
    supplierDueDate: getNullableString(value.supplierDueDate),
    supplierPhoneNum: getNullableString(value.supplierPhoneNum),
    supplierTax: getNullableString(value.supplierTax),
  };
}

function normalizePoDetail(value: unknown, request?: Request): PtgPoDetail | null {
  if (!isRecord(value) || !isRecord(value.data)) return null;

  const responseStatus = getNullableNumber(value.status);
  const data = value.data;
  const poRequestId = getNullableString(data.poRequest_id);
  const poNumber = getNullableString(data.poNumber);
  const items = Array.isArray(data.items)
    ? data.items
      .map((item, index) => normalizePoDetailItem(item, index))
      .filter((item): item is PtgPoDetailItem => item !== null)
    : null;

  if (responseStatus !== 200 || !poRequestId || !poNumber || items === null) return null;

  const filePdf = getNullableString(data.file_pdf);

  return {
    poRequest_id: poRequestId,
    poNumber,
    company_code: getNullableString(data.company_code),
    requestDate: getNullableString(data.requestDate),
    poDate: getNullableString(data.poDate),
    sub_totals: getNullableNumber(data.sub_totals),
    vat_totals: getNullableNumber(data.vat_totals),
    totals: getNullableNumber(data.totals),
    TaxRegionCode: getNullableString(data.TaxRegionCode),
    status_id: getNullableNumber(data.status_id),
    status_name: getNullableString(data.status_name),
    step_done: getNullableNumber(data.step_done),
    status_approve: getNullableNumber(data.status_approve),
    create_date: getNullableString(data.create_date),
    create_personCode: getNullableString(data.create_personCode),
    create_personName: getNullableString(data.create_personName),
    approve_date: getNullableString(data.approve_date),
    approve_by_personName: getNullableString(data.approve_by_personName),
    approve_date2: getNullableString(data.approve_date2),
    approve_by_personName2: getNullableString(data.approve_by_personName2),
    approve_date3: getNullableString(data.approve_date3),
    approve_by_personName3: getNullableString(data.approve_by_personName3),
    approve_date4: getNullableString(data.approve_date4),
    approve_by_personName4: getNullableString(data.approve_by_personName4),
    approve_date5: getNullableString(data.approve_date5),
    approve_by_personName5: getNullableString(data.approve_by_personName5),
    approve_date6: getNullableString(data.approve_date6),
    approve_by_personName6: getNullableString(data.approve_by_personName6),
    refPoNumber_Epicor: getNullableString(data.refPoNumber_Epicor),
    orgCode: getNullableString(data.orgCode),
    majorCode: getNullableString(data.majorCode),
    orgUnitName: getNullableString(data.orgUnitName),
    reportTo_positionName: getNullableString(data.reportTo_positionName),
    orgUnitCode: getNullableString(data.orgUnitCode),
    departName: getNullableString(data.departName),
    agencyId: getNullableString(data.agencyId),
    agencyName: getNullableString(data.agencyName),
    remark_po: getNullableString(data.remark_po),
    refPOCancelNo: getNullableString(data.refPOCancelNo),
    filePdf,
    attachmentUrl: getPoAttachmentUrl(filePdf, request),
    items,
  };
}

function getFetchErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error ?? "Unknown error occurred");
  }

  const cause = (error as { cause?: unknown }).cause;
  if (cause instanceof Error) {
    return `${error.message} (${cause.message})`;
  }

  return error.message;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  return contentType.includes("application/json") ? response.json() : response.text();
}

function getExternalError(value: unknown, response: Response): string {
  if (isRecord(value) && typeof value.message === "string" && value.message.trim()) return value.message;
  if (typeof value === "string" && value.trim()) return value;
  return `PTG PO request failed: ${response.status} ${response.statusText}`;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const poNumber = searchParams.get("poNumber")?.trim();

    if (!poNumber) {
      const response: GetPtgPoDetailResponse = {
        success: false,
        error: "poNumber is required",
      };
      return Response.json(response, { status: 400 });
    }

    const externalUrl = new URL(getPoRequestApiUrl(request));
    externalUrl.searchParams.set("poNumber", poNumber);

    const externalResponse = await fetchWithLoopback(externalUrl.toString(), {
      headers: getPoRequestHeaders(),
      cache: "no-store",
    });
    const externalData = await parseResponseBody(externalResponse);

    if (!externalResponse.ok) {
      const response: GetPtgPoDetailResponse = {
        success: false,
        error: getExternalError(externalData, externalResponse),
      };
      return Response.json(response, { status: externalResponse.status });
    }
    const data = normalizePoDetail(externalData, request);
    if (!data) {
      const response: GetPtgPoDetailResponse = {
        success: false,
        error: "PTG PO detail response has an invalid structure",
      };
      return Response.json(response, { status: 502 });
    }

    const response: GetPtgPoDetailResponse = { success: true, data };
    return Response.json(response);
  } catch (error) {
    const message = getFetchErrorMessage(error);
    const response: GetPtgPoDetailResponse = {
      success: false,
      error: `Failed to fetch PTG PO detail from ${getPoRequestApiUrl(request)}: ${message}`,
    };
    return Response.json(response, { status: 500 });
  }
}
