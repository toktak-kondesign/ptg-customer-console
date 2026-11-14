import { PoRequestInterface } from "@/types/po";

export interface PoCreateResponse {
  status?: boolean | string;
  statusCode?: number;
  message?: string;
  data?: any;
  result?: any;
  error?: any;
  [key: string]: any;
}

/**
 * Service function สำหรับส่งคำขอสร้างใบจัดซื้อ (PO)
 * @param payload ข้อมูลใบสั่งซื้อตามโครงสร้าง PoRequestInterface
 * @returns ผลลัพธ์จาก API
 */
export async function createPoRequest(
  payload: PoRequestInterface
): Promise<PoCreateResponse> {
  try {
    const res = await fetch("/api/v1/po-request/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      console.error("createPoRequest failed with status:", res.status, data);
      return {
        status: false,
        statusCode: res.status,
        message: data?.message || `Request failed with status ${res.status}`,
        error: data?.error || data,
      };
    }

    return {
      status: true,
      statusCode: res.status,
      ...data,
    };
  } catch (error: any) {
    console.error("createPoRequest exception:", error);
    return {
      status: false,
      statusCode: 500,
      message: error?.message || "Network error",
      error: String(error),
    };
  }
}

export async function getPoRequestByTempNumber(
  poNumberTemp: string
): Promise<any> {
  try {
    const res = await fetch(
      `/api/v1/po-request/by-po-number-temp/${encodeURIComponent(poNumberTemp)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        status: false,
        statusCode: res.status,
        message: data?.message || `Request failed with status ${res.status}`,
        error: data?.error || data,
      };
    }

    return {
      status: true,
      statusCode: res.status,
      ...data,
    };
  } catch (error: any) {
    console.error("getPoRequestByTempNumber exception:", error);
    return {
      status: false,
      statusCode: 500,
      message: error?.message || "Network error",
      error: String(error),
    };
  }
}
