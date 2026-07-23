import { fetchAppApi } from "@/services/api";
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
  return fetchAppApi<MobileData>(`/api/daily-work-record${query}`, {
    method: "GET",
    cache: "no-store",
  });
}

export function writeMobileData(form: FormData) {
  return fetchAppApi<unknown>("/api/daily-work-record", {
    method: "POST",
    body: form,
  });
}

export function appendValue(form: FormData, key: string, value: unknown) {
  form.append(key, String(value ?? ""));
}

export function localMobileDate() {
  return localDate();
}
