import callApi, { API_BASE_URL, API_APPROVE_APIX_URL } from "@/services/api";
import { GetApprovalToken } from "@/services/approvalAuth";
import { PoRequestInterface } from "@/types/po";
import type {
  CancelErpPoApiResponse,
  CancelErpPoRequest,
  ErpGmData,
  GetPtgPoDetailResponse,
} from "@/types/erp";
import type {
  GetPurchaseOrderDocumentsRequest,
  GetPurchaseOrderDocumentsResponse,
} from "@/types/po-documents";

export interface PoCreateResponse {
  status?: boolean | string;
  statusCode?: number;
  message?: string;
  data?: any;
  result?: any;
  error?: any;
  [key: string]: any;
}

function buildPoRequestFormData(
  payload: Partial<PoRequestInterface>,
  pdfFile?: File | null
): FormData {
  const formData = new FormData();
  const binaryFile: Blob | null =
    (pdfFile as any)?.originFileObj instanceof Blob
      ? (pdfFile as any).originFileObj
      : pdfFile instanceof Blob
        ? pdfFile
        : null;
  const fileName =
    (pdfFile as any)?.name ||
    (binaryFile instanceof File ? binaryFile.name : "") ||
    "document.pdf";

  Object.entries(payload).forEach(([key, value]) => {
    if (key === "file_pdf") {
      if (binaryFile) {
        formData.append("file_pdf", binaryFile, fileName);
      } else if (typeof value === "string" && value) {
        formData.append("file_pdf", value);
      }
      return;
    }

    if (key === "items") {
      formData.append("items", JSON.stringify(value ?? []));
      return;
    }

    if (value !== null && value !== undefined) {
      formData.append(
        key,
        typeof value === "object" ? JSON.stringify(value) : String(value)
      );
    }
  });

  if (binaryFile && !formData.has("file_pdf")) {
    formData.append("file_pdf", binaryFile, fileName);
  }

  return formData;
}

function buildPoErrorResponse(error: any, context: string): PoCreateResponse {
  console.error(`${context} exception:`, error);
  const statusCode = error?.response?.status ?? 500;
  const errData = error?.response?.data;
  return {
    status: false,
    statusCode,
    message:
      errData?.message ||
      error?.message ||
      `Request failed with status ${statusCode}`,
    error: errData?.error || errData || String(error),
  };
}

/**
 * Service function สำหรับส่งคำขอสร้างใบจัดซื้อ (PO)
 * @param payload ข้อมูลใบสั่งซื้อตามโครงสร้าง PoRequestInterface
 * @param pdfFile ไฟล์ใบเสนอราคา (.pdf) ที่แนบ (ถ้ามี)
 * @returns ผลลัพธ์จาก API
 */
export async function createPoRequest(
  payload: PoRequestInterface,
  pdfFile?: File | null
): Promise<PoCreateResponse> {
  try {
    const formData = buildPoRequestFormData(payload, pdfFile);
    const baseUrl = API_BASE_URL.replace(/\/$/, "");
    const data = await callApi<PoCreateResponse>(
      `${baseUrl}/v1/po-request/create`,
      "POST",
      formData
    );

    return {
      status: true,
      statusCode: 200,
      ...data,
    };
  } catch (error: any) {
    return buildPoErrorResponse(error, "createPoRequest");
  }
}

export async function getPoRequestByTempNumber(
  poNumberTemp: string
): Promise<any> {
  try {
    const baseUrl = API_BASE_URL.replace(/\/$/, "");
    const data = await callApi<any>(
      `${baseUrl}/v1/po-request/by-po-number-temp/${encodeURIComponent(poNumberTemp)}`,
      "GET"
    );

    return {
      status: true,
      statusCode: 200,
      ...data,
    };
  } catch (error: any) {
    return buildPoErrorResponse(error, "getPoRequestByTempNumber");
  }
}

export async function updatePoRequest(
  poNumberTemp: string,
  payload: Partial<PoRequestInterface>,
  pdfFile?: File | null
): Promise<PoCreateResponse> {
  try {
    const formData = buildPoRequestFormData(payload, pdfFile);
    const baseUrl = API_BASE_URL.replace(/\/$/, "");
    const data = await callApi<PoCreateResponse>(
      `${baseUrl}/v1/po-request/update/${encodeURIComponent(poNumberTemp)}`,
      "POST",
      formData
    );

    return {
      status: true,
      statusCode: 200,
      ...data,
    };
  } catch (error: any) {
    return buildPoErrorResponse(error, "updatePoRequest");
  }
}

export function getPoQuotationFileUrl(filename: string): string {
  const safeFilename = (filename || "")
    .trim()
    .replace(/\.\./g, "")
    .replace(/[/\\]/g, "");
  if (!safeFilename) return "";
  const baseUrl = API_BASE_URL.replace(/\/+$/, "").replace(/\/v1$/, "");
  return `${baseUrl}/uploads/po-file/${encodeURIComponent(safeFilename)}`;
}

export async function getPtgPoDetailService(
  poNumber: string
): Promise<GetPtgPoDetailResponse> {
  try {
    const params = new URLSearchParams({ poNumber });
    const response = await fetch(`/b-api/ptg-po/po-detail?${params.toString()}`, {
      cache: "no-store",
    });
    const data: GetPtgPoDetailResponse = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error ?? `Failed to fetch PO detail: ${response.status} ${response.statusText}`,
      };
    }

    return data;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return {
      success: false,
      error: `An error occurred while fetching PO detail: ${message}`,
    };
  }
}

function isPurchaseOrderDocumentsResponse(value: unknown): value is GetPurchaseOrderDocumentsResponse {
  return typeof value === "object"
    && value !== null
    && !Array.isArray(value)
    && "success" in value
    && typeof value.success === "boolean"
    && "message" in value
    && typeof value.message === "string";
}

export async function getPurchaseOrderDocumentsService(
  payload: GetPurchaseOrderDocumentsRequest,
  options?: { signal?: AbortSignal },
): Promise<GetPurchaseOrderDocumentsResponse> {
  try {
    const approvalToken = await GetApprovalToken().catch(() => null);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (approvalToken) {
      const cleanToken = approvalToken.replace(/^Bearer\s+/i, "").trim();
      if (cleanToken) {
        headers.usertoken = cleanToken;
      }
    }

    const response = await fetch("/b-api/ptg-po/po-documents", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: options?.signal,
      // skipUnauthorizedRedirect: true,
    });
    const data: unknown = await response.json().catch(() => null);

    if (isPurchaseOrderDocumentsResponse(data)) {
      if (
        !data.success &&
        (response.status === 404 ||
          data.code === "NOT_FOUND" ||
          /no documents?\s+(reference|found)/i.test(data.message))
      ) {
        return {
          ...data,
          code: "DOCUMENTS_NOT_FOUND",
        };
      }
      return data;
    }

    return {
      success: false,
      code: "PO_DOCUMENTS_INVALID_RESPONSE",
      message: "ระบบ PO ส่งข้อมูลเอกสารกลับมาไม่ถูกต้อง",
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;

    return {
      success: false,
      code: "PO_DOCUMENTS_REQUEST_FAILED",
      message: "ไม่สามารถดึงเอกสารที่เกี่ยวข้องได้",
    };
  }
}

export async function cancelAdminPoRequestService(
  payload: CancelErpPoRequest
): Promise<CancelErpPoApiResponse> {
  try {
    const response = await fetch("/b-api/ptg-po/po-cancel", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const data: CancelErpPoApiResponse = await response.json().catch(() => ({
      success: false,
    }));

    if (!response.ok) {
      return {
        success: false,
        error: data.error ?? `Failed to cancel PO: ${response.status} ${response.statusText}`,
      };
    }

    return data;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return {
      success: false,
      error: `An error occurred while cancelling PO: ${message}`,
    };
  }
}

function extractGmData(json: any): ErpGmData | null {
  const raw = json?.results ?? json?.result ?? json?.data ?? json;
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  if (!candidate || typeof candidate !== "object") return null;

  const positionCode =
    typeof candidate.positionCode === "string"
      ? candidate.positionCode.trim()
      : candidate.positionCode != null
        ? String(candidate.positionCode).trim()
        : "";
  const positionName =
    typeof candidate.positionName === "string"
      ? candidate.positionName.trim()
      : candidate.positionName != null
        ? String(candidate.positionName).trim()
        : "";

  if (!positionCode && !positionName) return null;

  return {
    personCode:
      typeof candidate.personCode === "string"
        ? candidate.personCode.trim()
        : candidate.personCode != null
          ? String(candidate.personCode).trim()
          : "",
    personName:
      typeof candidate.personName === "string"
        ? candidate.personName.trim()
        : candidate.personName != null
          ? String(candidate.personName).trim()
          : "",
    positionCode,
    positionName,
  };
}

export async function fetchGmData(
  personCode: string,
  token?: string
): Promise<ErpGmData | null> {
  const code = personCode?.trim();
  if (!code) return null;

  try {
    const baseUrl = (
      API_APPROVE_APIX_URL ||
      process.env.NEXT_PUBLIC_API_APPROVALAPIEX ||
      "https://depwn2021.ptg.co.th/approvalapiex"
    ).replace(/\/$/, "");
    const url = `${baseUrl}/v1/emp/GetGMData/${encodeURIComponent(code)}`;

    let response = await fetch(url, {
      method: "GET",
      headers: {
        accept: "*/*",
      },
      cache: "no-store",
    });

    if (response.status === 401 && token) {
      response = await fetch(url, {
        method: "GET",
        headers: {
          accept: "*/*",
          Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`,
        },
        cache: "no-store",
      });
    }

    if (!response.ok) {
      console.warn("fetchGmData non-200 response:", response.status);
      return null;
    }

    const json = await response.json().catch(() => null);
    return extractGmData(json);
  } catch (error) {
    console.warn("fetchGmData error:", error);
    return null;
  }
}

export interface PoPermissionAgencyItem {
  code: string;
  name: string;
}

export interface PoPermissionDepartmentRule {
  majorCode: string;
  majorCodeName?: string | null;
  is_all: number;
  agencies?: PoPermissionAgencyItem[];
}

export interface PoPermissionRecord {
  running_no?: number;
  personCode?: string;
  majorCode?: string | null;
  personName?: string | null;
  majorCodeName?: string | null;
  agencyId?: string | PoPermissionDepartmentRule[] | null;
  is_all?: number;
}

export interface NormalizedPoPermission {
  canAccessAll: boolean;
  hasPermissionData: boolean;
  departmentRules: Record<
    string,
    {
      majorCode: string;
      majorCodeName: string;
      allAgencies: boolean;
      agencyCodes: Set<string>;
    }
  >;
}

function parsePermissionRulesFromAgencyId(
  agencyId: PoPermissionRecord["agencyId"]
): PoPermissionDepartmentRule[] {
  if (!agencyId) return [];
  if (Array.isArray(agencyId)) return agencyId;
  if (typeof agencyId === "string") {
    const trimmed = agencyId.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function normalizePoPermission(
  records: PoPermissionRecord[]
): NormalizedPoPermission {
  const canAccessAll = records.some((rec) => Number(rec?.is_all) === 1);
  const departmentRules: NormalizedPoPermission["departmentRules"] = {};

  if (!canAccessAll) {
    for (const rec of records) {
      const rules = parsePermissionRulesFromAgencyId(rec?.agencyId);
      for (const rule of rules) {
        const majorCode = String(rule?.majorCode ?? "").trim();
        const deptKey = majorCode.toUpperCase();
        if (!deptKey) continue;

        if (!departmentRules[deptKey]) {
          departmentRules[deptKey] = {
            majorCode,
            majorCodeName: String(rule?.majorCodeName ?? "").trim(),
            allAgencies: false,
            agencyCodes: new Set<string>(),
          };
        }

        const entry = departmentRules[deptKey];
        if (!entry.majorCodeName && rule?.majorCodeName) {
          entry.majorCodeName = String(rule.majorCodeName).trim();
        }
        if (Number(rule?.is_all) === 1) {
          entry.allAgencies = true;
        }
        if (Array.isArray(rule?.agencies)) {
          for (const ag of rule.agencies) {
            const agCode = String(ag?.code ?? "").trim().toUpperCase();
            if (agCode) {
              entry.agencyCodes.add(agCode);
            }
          }
        }
      }
    }
  }

  return {
    canAccessAll,
    hasPermissionData: records.length > 0,
    departmentRules,
  };
}

export function createOwnDepartmentPermission(
  orgUnitCode?: string | null,
  departName?: string | null
): NormalizedPoPermission | null {
  const code = String(orgUnitCode ?? "").trim();
  const deptKey = code.toUpperCase();
  if (!deptKey) return null;

  return {
    canAccessAll: false,
    hasPermissionData: true,
    departmentRules: {
      [deptKey]: {
        majorCode: code,
        majorCodeName: String(departName ?? "").trim(),
        allAgencies: true,
        agencyCodes: new Set<string>(),
      },
    },
  };
}

export async function fetchPoPermission(
  personCode: string,
  type: string = "po"
): Promise<NormalizedPoPermission | null> {
  const code = personCode?.trim();
  if (!code) return null;

  try {
    const params = new URLSearchParams({ type, personCode: code });
    const response = await fetch(`/b-api/ptg-po/permission?${params.toString()}`, {
      method: "GET",
      cache: "no-store",
    });

    if (!response.ok) {
      console.warn("fetchPoPermission non-200 response:", response.status);
      return null;
    }

    const json = await response.json().catch(() => null);
    const records: PoPermissionRecord[] = Array.isArray(json?.data)
      ? json.data
      : [];

    return normalizePoPermission(records);
  } catch (error) {
    console.warn("fetchPoPermission error:", error);
    return null;
  }
}
