"use client";

import Cookies from "js-cookie";
import { encryptionServicePTG } from "@/services/encryptionServicePTG";

export interface WeightMonitoringUser {
  personCode?: string;
  username?: string;
  personName?: string;
  fullName?: string;
  [key: string]: unknown;
}

const TOKEN_KEY = "weightMonitoringToken";
const USER_KEY = "weightMonitoringUser";

const COOKIE_OPTIONS = {
  path: "/",
  sameSite: "strict" as const,
  secure: typeof window !== "undefined" && window.location.protocol === "https:",
  expires: 7,
};

function isUuid(value: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

function getPtgLoginUrlFromHostname(): string {
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  if (hostname.includes("www.ptg.co.th")) {
    return "https://www.ptg.co.th/Site/Authentication/login";
  }
  return "https://depwn2021.ptg.co.th/Site/Authentication/login";
}

export function getPtgLoginUrl(): string {
  if (process.env.NEXT_PUBLIC_PTG_LOGIN_URL) {
    return process.env.NEXT_PUBLIC_PTG_LOGIN_URL;
  }
  return getPtgLoginUrlFromHostname();
}

export function isWeightMonitoringTokenExpired(token?: string | null): boolean {
  const value = token ?? getWeightMonitoringToken();
  if (!value) return true;

  try {
    const base64Url = value.split(".")[1];
    if (!base64Url) return true;

    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    const payload = JSON.parse(jsonPayload);
    const exp = payload.exp;
    if (!exp) return true;

    return Math.floor(Date.now() / 1000) >= exp;
  } catch {
    return true;
  }
}

export function storeWeightMonitoringAuth(token: string, user: WeightMonitoringUser): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  Cookies.set(TOKEN_KEY, token, COOKIE_OPTIONS);
  Cookies.set(USER_KEY, JSON.stringify(user), COOKIE_OPTIONS);
}

export function clearWeightMonitoringAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  Cookies.remove(TOKEN_KEY, { path: "/" });
  Cookies.remove(USER_KEY, { path: "/" });
}

export function getWeightMonitoringToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY) || Cookies.get(TOKEN_KEY) || null;
}

export function getWeightMonitoringUser(): WeightMonitoringUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY) || Cookies.get(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as WeightMonitoringUser;
  } catch {
    return null;
  }
}

export function checkWeightMonitoringSession(): void {
  if (typeof window === "undefined") return;
  const token = getWeightMonitoringToken();
  if (!token || isWeightMonitoringTokenExpired(token)) {
    clearWeightMonitoringAuth();
    window.location.href = getPtgLoginUrl();
  }
}

export async function validateLogin(username: string): Promise<void> {
  const response = await fetch("/nextapi/weight-monitoring/auth/validate-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, timestamp: Date.now() }),
  });

  const data = await response.json();

  if (!response.ok || data?.status === "error" || data?.status === false) {
    throw new Error(data?.message || "Validate login failed");
  }
}

interface EmployeeLoginResponse {
  status?: string | boolean;
  results?: {
    token?: string;
    emp?: WeightMonitoringUser;
  };
  message?: string;
}

export async function employeeLogin(
  encryptedUsername: string,
  skip: boolean
): Promise<EmployeeLoginResponse> {
  const response = await fetch("/nextapi/weight-monitoring/auth/employee-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ encryptedUsername, skip }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.message || "Employee login failed");
  }

  return data as EmployeeLoginResponse;
}

export async function loginWeightMonitoring(id: string, skip = false): Promise<void> {
  const encryptedUsername = encryptionServicePTG.encrypt(id);
  const isUuidLogin = isUuid(id);

  // UUID login: skip validateLogin and use gentoken endpoint
  if (!skip && !isUuidLogin) {
    await validateLogin(id);
  }

  const data = await employeeLogin(encryptedUsername, skip || isUuidLogin);

  if (data?.status !== "true" && data?.status !== true) {
    throw new Error(data?.message || "Authentication failed");
  }

  const token = data.results?.token;
  const emp = data.results?.emp;

  if (!token) {
    throw new Error("No token received");
  }

  storeWeightMonitoringAuth(token, emp ?? {});
}
