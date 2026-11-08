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

export interface GetWarehouseParams {
  searchTerm?: string;
  [key: string]: any;
}

export interface ErpWarehouseItem {
  company: string;
  wareHouseCode: string;
  wareHouseName: string;
  [key: string]: any;
}

export interface WarehouseOptionItem {
  company: string;
  wareHouseCode: string;
  wareHouseName: string;
  value: string;
  label: string;
  code?: string;
  name?: string;
  [key: string]: any;
}

export interface GetWarehouseResponse {
  status?: string | boolean;
  message?: string;
  results?: ErpWarehouseItem[];
  [key: string]: any;
}

/**
 * เรียก API /api/v1/erp/getWarehouseListAll/${companyCode}
 * Proxy ไปยัง External Approval API: /v1/erp/getWarehouseListAll/${companyCode}
 * 
 * @param companyCode รหัสบริษัท เช่น 'PTG', 'PTG24', 'AKE'
 * @param params พารามิเตอร์การค้นหา เช่น { searchTerm: '' }
 * @param token Optional Bearer token (ถ้าไม่ระบุ จะดึงจาก Token Approval Authen ให้อัตโนมัติ)
 */
export async function getWarehouseListAll(
  companyCode: string,
  params: GetWarehouseParams = {},
  token?: string
): Promise<GetWarehouseResponse> {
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

  const endpoint = `/api/v1/erp/getWarehouseListAll/${encodeURIComponent(
    targetCompany
  )}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      searchTerm: params.searchTerm ?? "",
      ...params,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(
      errorBody?.message ||
      errorBody?.error ||
      `Failed to fetch warehouses: ${response.status}`
    );
  }

  const data: GetWarehouseResponse = await response.json();
  return data;
}

/**
 * Helper เสริม: ดึงรายการคลังสินค้าหลัก พร้อม map ให้อยู่ในรูปแบบ WarehouseOptionItem[] สำหรับใส่ Select
 */
export async function fetchWarehouseListAll(
  companyCode: string,
  searchTerm = "",
  token?: string
): Promise<WarehouseOptionItem[]> {
  try {
    const response = await getWarehouseListAll(
      companyCode,
      { searchTerm },
      token
    );

    const rawList =
      response?.results ||
      response?.data ||
      response?.result ||
      (Array.isArray(response) ? response : []);

    return (Array.isArray(rawList) ? rawList : []).map((item: any) => {
      const wareHouseCode = (
        item.wareHouseCode ??
        item.warehouseCode ??
        item.whCode ??
        item.code ??
        ""
      ).toString().trim();

      const wareHouseName = (
        item.wareHouseName ??
        item.warehouseName ??
        item.whName ??
        item.name ??
        ""
      ).toString().trim();

      const company = item.company ?? companyCode ?? "PTG";
      const label = wareHouseCode && wareHouseName ? `${wareHouseCode} | ${wareHouseName}` : (wareHouseName || wareHouseCode);

      return {
        company,
        wareHouseCode,
        wareHouseName,
        value: wareHouseCode,
        label,
        code: wareHouseCode,
        name: wareHouseName,
        ...item,
      };
    });
  } catch (err) {
    console.error("[fetchWarehouseListAll] Error fetching warehouses:", err);
    return [];
  }
}

export const erpService = {
  getParts,
  fetchPartsList,
  getWarehouseListAll,
  fetchWarehouseListAll,
};

export default erpService;
