import { MobileData } from "./mobile-types";

class MobileApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function fetchMobileApi<T>(url: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });
  const responseData = await response.json().catch(() => null);
  if (!response.ok) {
    throw new MobileApiError(
      responseData?.message || "ไม่สามารถดำเนินการได้",
      response.status,
      responseData?.code,
    );
  }
  return responseData as T;
}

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
  return fetchMobileApi<MobileData>(`/web-api/mobile/daily-work-record/${query}`, {
    method: "GET",
    cache: "no-store",
  });
}

export function writeMobileData(form: FormData) {
  return fetchMobileApi<unknown>("/web-api/mobile/daily-work-record/", {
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
