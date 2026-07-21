import { MobileData } from "./mobile-types";

function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export async function readMobileData(include?: string, params?: Record<string, string>) {
  const searchParams = new URLSearchParams();
  if (include) {
    searchParams.set("include", include);
    searchParams.set("date", localDate());
  }
  Object.entries(params || {}).forEach(([key, value]) => searchParams.set(key, value));
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  const response = await fetch(`/mobile-api/mobile/daily-work-record${query}`, { cache: "no-store" });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "ไม่สามารถอ่านข้อมูลปัจจุบันได้");
  return result as MobileData;
}

export function appendValue(form: FormData, key: string, value: unknown) {
  form.append(key, String(value ?? ""));
}

export function localMobileDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
