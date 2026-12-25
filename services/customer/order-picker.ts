import type {
  OrderPickerResponse,
  PendingOrderSendResponse,
} from "@/interfaces/order-picker";
import { BASE_PATH } from "@/lib/env";

export async function getOrderPickerProductsService(
  custID: string,
  signal?: AbortSignal,
): Promise<OrderPickerResponse> {
  try {
    const params = new URLSearchParams({ custID });
    const response = await fetch(
      `${BASE_PATH}/api/customer-info/order-picker?${params.toString()}`,
      { cache: "no-store", signal },
    );
    const data: OrderPickerResponse = await response.json();
    if (!response.ok || data.status !== "success") {
      return { status: "error", results: [], error: data.error || "ไม่สามารถโหลดรายการสินค้าได้" };
    }
    return data;
  } catch {
    return { status: "error", results: [], error: "ไม่สามารถเชื่อมต่อบริการรายการสินค้าได้" };
  }
}

export async function getPendingOrderSendBillsService(
  custID: string,
  signal?: AbortSignal,
): Promise<PendingOrderSendResponse> {
  try {
    const params = new URLSearchParams({ custID });
    const response = await fetch(
      `${BASE_PATH}/api/customer-info/order-picker-pending?${params.toString()}`,
      { cache: "no-store", signal },
    );
    const data: PendingOrderSendResponse = await response.json();
    if (!response.ok || data.status !== "success") {
      return { status: "error", results: [], error: data.error || "ไม่สามารถโหลดใบขึ้นสินค้าที่ค้างอยู่ได้" };
    }
    return data;
  } catch {
    return { status: "error", results: [], error: "ไม่สามารถเชื่อมต่อบริการใบขึ้นสินค้าได้" };
  }
}

export interface CancelOrderSendResult {
  success: boolean;
  error?: string;
}

export async function cancelOrderSendService(
  orderCode: string,
  custID: string,
): Promise<CancelOrderSendResult> {
  try {
    const response = await fetch(
      `${BASE_PATH}/api/customer-info/order-send-cancel`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderCode, custID }),
      },
    );
    const data = (await response.json()) as { status?: string; error?: string };
    if (!response.ok || data.status !== "success") {
      return { success: false, error: data.error || "ไม่สามารถยกเลิกใบขึ้นสินค้าได้" };
    }
    return { success: true };
  } catch {
    return { success: false, error: "ไม่สามารถเชื่อมต่อบริการยกเลิกใบขึ้นสินค้าได้" };
  }
}
