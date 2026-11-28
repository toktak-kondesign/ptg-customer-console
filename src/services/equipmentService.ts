import callApi, { API_BASE_URL } from "@/services/api";

export interface EquipmentOptionItem {
  EquipID: string;
  EquipDescription: string;
  xVehicleID_c?: string;
  [key: string]: any;
}

export interface EquipmentApiResponse {
  status: boolean;
  message?: string;
  data: EquipmentOptionItem[];
}

/**
 * Fetch equipment list for a given serviceReq_id
 * ยิงตรงเข้า API หลังบ้านโดยใช้ token ของ user ผ่าน callApi
 */
export async function fetchEquipmentByServiceReq(
  serviceReqId: string
): Promise<EquipmentOptionItem[]> {
  try {
    const targetId = serviceReqId?.trim();
    if (!targetId) return [];

    const cleanBase = (API_BASE_URL || "").replace(/\/+$/, "");
    const endpoint = `${cleanBase}/v1/repair-request/get-equipment?serviceReq_id=${encodeURIComponent(
      targetId
    )}`;

    const res = await callApi<EquipmentApiResponse>(endpoint, "GET");

    if (res && Array.isArray(res.data)) {
      return res.data;
    }
    return [];
  } catch (error) {
    console.error("fetchEquipmentByServiceReq error:", error);
    return [];
  }
}
