import { GetApprovalToken } from "@/services/approvalAuth";

export interface GetPartsParams {
  searchTerm?: string;
  page?: number;
  pageSize?: number;
  [key: string]: any;
}

export interface ErpPartItem {
  partNum: string;
  partDescription: string;
  ium?: string;
  uomDesc?: string;
  company?: string;
  [key: string]: any;
}

export interface GetPartsResponse {
  status?: string | boolean;
  message?: string;
  results?: ErpPartItem[];
  [key: string]: any;
}

/**
 * เรียก API /api/v1/erp/getParts/${companyCode}
 * Proxy ไปยัง External Approval API: /v1/erp/getParts/${companyCode}
 * 
 * @param companyCode รหัสบริษัท เช่น 'PTG', 'PTG24', 'AKE'
 * @param params พารามิเตอร์การค้นหา เช่น { searchTerm: 'ยาง', page: 1, pageSize: 50 }
 * @param token Optional Bearer token (ถ้าไม่ระบุ จะดึงจาก useAuthApproval / localStorage 'data_authen_approval' ให้อัตโนมัติ)
 */
export async function getParts(
  companyCode: string,
  params: GetPartsParams = {},
  token?: string
): Promise<GetPartsResponse> {
  const targetCompany = companyCode || "PTG";
  const authToken = token || (await GetApprovalToken());

  const headers: Record<string, string> = {
    accept: "*/*",
    "Content-Type": "application/json",
  };

  if (authToken) {
    headers["Authorization"] = authToken.startsWith("Bearer ")
      ? authToken
      : `Bearer ${authToken}`;
  }

  const endpoint = `/api/v1/erp/getParts/${encodeURIComponent(targetCompany)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      searchTerm: params.searchTerm ?? "",
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 50,
      ...params,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(
      errorBody?.message ||
        errorBody?.error ||
        `Failed to fetch parts: ${response.status}`
    );
  }

  const data: GetPartsResponse = await response.json();
  return data;
}

/**
 * Helper เสริม: ดึงรายการ Part พร้อม map ข้อมูลให้อยู่ในรูปแบบ ErpPartItem[] ทันที
 */
export async function fetchPartsList(
  companyCode: string,
  searchTerm = "",
  token?: string
): Promise<ErpPartItem[]> {
  try {
    const response = await getParts(
      companyCode,
      { searchTerm, page: 1, pageSize: 50 },
      token
    );

    const rawList =
      response?.results ||
      (Array.isArray(response) ? response : []);

    return rawList.map((item: any) => ({
      partNum: item.partNum?.trim() || item.code || item.partNo || "",
      partDescription:
        item.partDescription?.trim() || item.partName || item.name || "",
      ium: item.ium || item.uom || "",
      uomDesc: item.uomDesc || item.uom || "",
      company: item.company || companyCode,
      ...item,
    }));
  } catch (err) {
    console.error("[fetchPartsList] Error fetching parts list:", err);
    return [];
  }
}

export const erpService = {
  getParts,
  fetchPartsList,
};

export default erpService;
