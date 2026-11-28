import { GetApprovalToken } from "@/services/approvalAuth";

export interface SupplierActiveParams {
  page?: number;
  pageSize?: number;
  searchText?: string;
  vendorID?: string;
  dateStart?: string;
  dateEnd?: string;
  [key: string]: any;
}

export interface SupplierItem {
  vendorID: string;
  name: string;
  xGroup_c?: string;
  address?: string;
  phone?: string;
  [key: string]: any;
}

export interface SupplierOptionItem {
  value: string;
  label: string;
  name: string;
  vendorID: string;
  tier?: string;
  [key: string]: any;
}

export interface SupplierActiveResponse {
  status: string | boolean;
  message?: string;
  results?: SupplierItem[];
  [key: string]: any;
}

/**
 * เรียก API /b-api/v1/supplier/supplierActive/${companyCode}
 * Proxy ไปยัง External Approval API: /v1/supplier/supplierActive/${companyCode}
 * 
 * @param companyCode รหัสบริษัท เช่น 'PTG', 'PTG24', 'AKE'
 * @param params พารามิเตอร์การค้นหา เช่น { searchText: 'ยาง', page: 1, pageSize: 100 }
 * @param token Optional Bearer token (ถ้าไม่ระบุ จะดึงจาก Token Approval Authen / localStorage ให้อัตโนมัติ)
 */
export async function getSupplierActive(
  companyCode: string,
  params: SupplierActiveParams = {},
  token?: string
): Promise<SupplierActiveResponse> {
  const targetCompany = companyCode || "PTG24";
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

  const endpoint = `/b-api/v1/supplier/supplierActive/${encodeURIComponent(
    targetCompany
  )}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 100,
      searchText: params.searchText ?? "",
      vendorID: params.vendorID ?? "",
      dateStart: params.dateStart ?? "",
      dateEnd: params.dateEnd ?? "",
      ...params,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(
      errorBody?.message ||
        errorBody?.error ||
        `Failed to fetch suppliers: ${response.status}`
    );
  }

  const data: SupplierActiveResponse = await response.json();
  return data;
}

/**
 * Helper เสริม: ดึงรายการ Supplier ที่พร้อมใช้งานสำหรับนำไปใส่ Dropdown หรือ Autocomplete
 */
export async function fetchSupplierActiveList(
  companyCode: string,
  searchText = "",
  token?: string
): Promise<SupplierOptionItem[]> {
  try {
    const response = await getSupplierActive(
      companyCode,
      { searchText, page: 1, pageSize: 100 },
      token
    );

    const rawList =
      response?.results ||
      (Array.isArray(response) ? response : []);

    return rawList
      .map((item: any) => ({
        value: item.vendorID || "",
        label: item.vendorID && item.name ? `${item.vendorID} | ${item.name}` : (item.name || item.vendorID || ""),
        name: item.name || "",
        vendorID: item.vendorID || "",
        tier: item.xGroup_c || "",
        ...item,
      }))
      .filter((item: SupplierOptionItem) => item.value && item.name);
  } catch (err) {
    console.error("[fetchSupplierActiveList] Error fetching suppliers:", err);
    return [];
  }
}

export const supplierService = {
  getSupplierActive,
  fetchSupplierActiveList,
};

export default supplierService;
