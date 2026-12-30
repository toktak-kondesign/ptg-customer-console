import { BASE_PATH } from "@/lib/env";
import type {
  CashQRCodeHistoryResponse,
  CashQRCodeHistoryRow,
  GenCashQRCodeRequest,
  GenCashQRCodeResult,
  SaleTypeInfo,
} from "@/interfaces/qrcode";

// proxy ไป backend PTGWeb/CRM เดิม — ดู app/api/ptgweb/[...path]/route.ts
export const API_BASE = `${BASE_PATH}/api/ptgweb`;
const CUSTOMER_INFO_API = `${BASE_PATH}/api/customer-info`;

async function request(
  path: string,
  form?: Record<string, string>,
  timeoutMs = 10_000,
): Promise<Response> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: form ? "POST" : "GET",
      headers: form
        ? { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" }
        : undefined,
      body: form ? new URLSearchParams(form).toString() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new Error(`เชื่อมต่อระบบไม่สำเร็จ (${response.status})`);
    return response;
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error("หมดเวลาเชื่อมต่อระบบ กรุณาลองใหม่อีกครั้ง");
    }
    throw error;
  }
}

export async function encryptUrl(value: string): Promise<string> {
  return (await request("/PTGWeb/EncryptUrl/", { X: value })).text();
}

export async function decryptUrl(x: string): Promise<string[]> {
  const text = await (
    await request(`/PTGWeb/DecryptUrl/?X=${encodeURIComponent(x)}`)
  ).text();
  return text.split("_");
}

export async function findSaleType(custID: string): Promise<SaleTypeInfo> {
  const data = await (await request("/CRM/findSaleType/", { CustID: custID })).json();
  const saleType = String(data.Info1 ?? "").trim();
  if (Number(data.ErrorID) < 0 || Number(data.ErrorID) === 2 || !saleType) {
    throw new Error(data.ErrorMessage || "ไม่สามารถตรวจสอบประเภทการขายได้");
  }
  return {
    saleType,
    custName: String(data.Info2 ?? "").trim(),
    creditType: String(data.Info3 ?? "").trim(),
    creditTypeName: String(data.Info4 ?? "").trim(),
  };
}

export async function saveGenCashQRCode(
  form: GenCashQRCodeRequest,
): Promise<GenCashQRCodeResult> {
  const text = await (
    await request("/CRM/SaveGenCashQRCode/", { ...form }, 60_000)
  ).text();
  if (!text.startsWith("OK")) throw new Error(text || "ไม่สามารถสร้าง QR Code ได้");
  const [, qrCode = "", createDate = "", headQRCode = "", remarkQRCode = "", typeQRCode = ""] =
    text.split(",");
  return { qrCode, createDate, headQRCode, remarkQRCode, typeQRCode };
}

export async function getCashQRCodeHistory(
  custID: string,
  selectDate: string,
  signal?: AbortSignal,
): Promise<CashQRCodeHistoryRow[]> {
  const params = new URLSearchParams({ custID, selectDate });
  const response = await fetch(
    `${CUSTOMER_INFO_API}/qrcode-history/?${params.toString()}`,
    { cache: "no-store", signal },
  );
  const text = await response.text();
  let data: CashQRCodeHistoryResponse;
  try {
    data = JSON.parse(text) as CashQRCodeHistoryResponse;
  } catch {
    throw new Error("ไม่สามารถโหลดประวัติการสร้าง QR Code ได้");
  }
  if (!response.ok || data.status !== "success") {
    throw new Error(data.error || "ไม่สามารถโหลดประวัติการสร้าง QR Code ได้");
  }
  return data.results ?? [];
}

export const qrImageUrl = (qrCode: string) =>
  `${API_BASE}/CRM/GenQRCode/?QRCode=${encodeURIComponent(qrCode)}`;
