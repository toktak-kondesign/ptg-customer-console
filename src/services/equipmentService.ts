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
 */
export async function fetchEquipmentByServiceReq(
  serviceReqId: string
): Promise<EquipmentOptionItem[]> {
  try {
    const targetId =
      serviceReqId || "75087739-C966-47A9-80C2-82AC570855AA";
    const res = await fetch(
      `/b-api/v1/repair-request/get-equipment?serviceReq_id=${encodeURIComponent(
        targetId
      )}`,
      {
        method: "GET",
        headers: {
          accept: "application/json",
        },
      }
    );

    if (!res.ok) {
      console.warn("fetchEquipmentByServiceReq non-200 response:", res.status);
      return [];
    }

    const json: EquipmentApiResponse = await res.json();
    if (json && Array.isArray(json.data)) {
      return json.data;
    }
    return [];
  } catch (error) {
    console.error("fetchEquipmentByServiceReq error:", error);
    return [];
  }
}
