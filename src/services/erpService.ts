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
 * เรียก API /b-api/v1/erp/getParts/${companyCode}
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

  const endpoint = `/b-api/v1/erp/getParts/${encodeURIComponent(targetCompany)}`;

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
 * เรียก API /b-api/v1/erp/getWarehouseListAll/${companyCode}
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

  const endpoint = `/b-api/v1/erp/getWarehouseListAll/${encodeURIComponent(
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

export interface ErpSubWarehouseItem {
  company?: string;
  wareHouseCode?: string;
  warehouseCode?: string;
  subWareHouseCode?: string;
  subWarehouseCode?: string;
  binNum?: string;
  binName?: string;
  binDesc?: string;
  subWareHouseName?: string;
  subWarehouseName?: string;
  code?: string;
  name?: string;
  description?: string;
  [key: string]: any;
}

export interface SubWarehouseOptionItem {
  value: string;
  label: string;
  code: string;
  name: string;
  subWareHouseCode?: string;
  subWareHouseName?: string;
  binNum?: string;
  binName?: string;
  company?: string;
  [key: string]: any;
}

export interface GetSubWarehouseResponse {
  status?: string | boolean;
  message?: string;
  results?: ErpSubWarehouseItem[];
  data?: ErpSubWarehouseItem[];
  [key: string]: any;
}

/**
 * เรียก API /b-api/v1/erp/getSubWarehouseAll/${companyCode}/${warehouseCode}
 * Proxy ไปยัง External Approval API: /v1/erp/getSubWarehouseAll/${companyCode}/${warehouseCode}
 * 
 * @param companyCode รหัสบริษัท เช่น 'PTG', 'PTG24', 'AKE'
 * @param warehouseCode รหัสคลังสินค้าหลัก เช่น 'WH01', 'KK01'
 * @param token Optional Bearer token (ถ้าไม่ระบุ จะดึงจาก Token Approval Authen ให้อัตโนมัติ)
 */
export async function getSubWarehouseAll(
  companyCode: string,
  warehouseCode: string,
  token?: string
): Promise<GetSubWarehouseResponse> {
  const targetCompany = companyCode || "PTG";
  const targetWarehouse = warehouseCode || "";

  if (!targetWarehouse) {
    return { results: [] };
  }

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

  const endpoint = `/b-api/v1/erp/getSubWarehouseAll/${encodeURIComponent(
    targetCompany
  )}/${encodeURIComponent(targetWarehouse)}`;

  const response = await fetch(endpoint, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(
      errorBody?.message ||
      errorBody?.error ||
      `Failed to fetch sub-warehouses: ${response.status}`
    );
  }

  const data: GetSubWarehouseResponse = await response.json();
  return data;
}

/**
 * Helper เสริม: ดึงรายการคลังสินค้าย่อย พร้อม map ให้อยู่ในรูปแบบ SubWarehouseOptionItem[] สำหรับใส่ Select
 */
export async function fetchSubWarehouseListAll(
  companyCode: string,
  warehouseCode: string,
  token?: string
): Promise<SubWarehouseOptionItem[]> {
  if (!warehouseCode) return [];
  try {
    const response = await getSubWarehouseAll(
      companyCode,
      warehouseCode,
      token
    );

    const rawList =
      response?.results ||
      response?.data ||
      response?.result ||
      (Array.isArray(response) ? response : []);

    return (Array.isArray(rawList) ? rawList : [])
      .map((item: any) => {
        const code = (
          item.subWareHouseCode ??
          item.subWarehouseCode ??
          item.binNum ??
          item.binCode ??
          item.code ??
          item.id ??
          ""
        ).toString().trim();

        const name = (
          item.subWareHouseName ??
          item.subWarehouseName ??
          item.binName ??
          item.binDesc ??
          item.description ??
          item.name ??
          ""
        ).toString().trim();

        const label =
          code && name && code !== name
            ? `${code} | ${name}`
            : name || code || "";

        const value = code || name;

        return {
          value,
          label: label || value,
          code,
          name,
          subWareHouseCode: code,
          subWareHouseName: name,
          binNum: item.binNum || code,
          binName: item.binName || name,
          company: item.company || companyCode,
          ...item,
        };
      })
      .filter((item: SubWarehouseOptionItem) => Boolean(item.value));
  } catch (err) {
    console.error("[fetchSubWarehouseListAll] Error fetching sub warehouses:", err);
    return [];
  }
}

export interface ErpPartClassItem {
  classID?: string;
  class_id?: string;
  classCode?: string;
  code?: string;
  id?: string;
  description?: string;
  Description?: string;
  className?: string;
  name?: string;
  xFName?: string;
  [key: string]: any;
}

export interface PartClassOptionItem {
  value: string;
  label: string;
  classID: string;
  description: string;
  code?: string;
  name?: string;
  [key: string]: any;
}

export interface GetPartClassResponse {
  status?: string | boolean;
  message?: string;
  results?: ErpPartClassItem[];
  data?: ErpPartClassItem[];
  [key: string]: any;
}

/**
 * เรียก API /b-api/v1/erp/getPartClass/${companyCode}/${partNum}
 * Proxy ไปยัง External Approval API: /v1/erp/getPartClass/${companyCode}/${partNum}
 * 
 * @param companyCode รหัสบริษัท เช่น 'PTG', 'PTG24', 'AKE'
 * @param partNum รหัสสินค้า เช่น 'M07-2231' หรือ 'ALL'
 * @param params พารามิเตอร์การค้นหา เช่น { searchTerm: '' }
 * @param token Optional Bearer token (ถ้าไม่ระบุ จะดึงจาก Token Approval Authen ให้อัตโนมัติ)
 */
export async function getPartClass(
  companyCode: string,
  partNum = "ALL",
  params: { searchTerm?: string;[key: string]: any } = {},
  token?: string
): Promise<GetPartClassResponse> {
  const targetCompany = companyCode || "PTG";
  const targetPart = partNum || "ALL";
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

  const endpoint = `/b-api/v1/erp/getPartClass/${encodeURIComponent(
    targetCompany
  )}/${encodeURIComponent(targetPart)}`;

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
      `Failed to fetch part classes: ${response.status}`
    );
  }

  const data: GetPartClassResponse = await response.json();
  return data;
}

/**
 * Helper เสริม: ดึงรายการ CLASS ของสินค้า พร้อม map ให้อยู่ในรูปแบบ PartClassOptionItem[] สำหรับใส่ Select
 */
export async function fetchPartClassList(
  companyCode: string,
  partNum = "ALL",
  searchTerm = "",
  token?: string
): Promise<PartClassOptionItem[]> {
  try {
    const response = await getPartClass(
      companyCode,
      partNum,
      { searchTerm },
      token
    );

    const rawList =
      response?.results ||
      response?.data ||
      response?.result ||
      (Array.isArray(response) ? response : []);

    return rawList
  } catch (err) {
    console.error("[fetchPartClassList] Error fetching part classes:", err);
    return [];
  }
}

export const erpService = {
  getParts,
  fetchPartsList,
  getWarehouseListAll,
  fetchWarehouseListAll,
  getSubWarehouseAll,
  fetchSubWarehouseListAll,
  getPartClass,
  fetchPartClassList,
};

export default erpService;
