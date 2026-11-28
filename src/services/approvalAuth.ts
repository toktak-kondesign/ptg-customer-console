import { encrypt } from "@/lib/encryption";
import { API_APPROVE_APIX_URL } from "@/services/api";

export const APPROVAL_AUTH_STORAGE_KEY = "data_authen_approval";

export interface ApprovalAuthEmployee {
  personCode?: string;
  personName?: string;
  title?: string;
  positionCode?: string;
  positionName?: string;
  positionLevel?: number;
  reportTo?: string;
  orgCode?: string;
  majorCode?: string;
  orgUnitName?: string;
  nickName?: string;
  orgUnitCode?: string;
  departName?: string;
  username?: string;
  orgUnitLow?: string;
  orgUnitLowName?: string;
  fullName?: string;
  [key: string]: any;
}

export interface ApprovalAuthResponse {
  status: string | boolean;
  message?: string;
  results: {
    emp?: ApprovalAuthEmployee | null;
    token?: string;
    [key: string]: any;
  } | null;
  [key: string]: any;
}

/**
 * แปลงข้อมูล Payload จาก JWT Token
 */
export function parseJwtPayload(token: string): any {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * ตรวจสอบความถูกต้องและวันหมดอายุของ JWT Token
 */
export function isTokenExpired(token: string): boolean {
  try {
    const payload = parseJwtPayload(token);
    if (payload?.exp) {
      // เผื่อเวลา buffer 30 วินาที
      return Math.floor(Date.now() / 1000) >= payload.exp - 30;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * ดึง username จาก localStorage ("user") หากไม่มีการส่ง user เข้ามา
 */
function getStoredUsername(): string {
  if (typeof window === "undefined") return "";
  try {
    const storedUserStr = localStorage.getItem("user");
    if (!storedUserStr) return "";
    const storedUser = JSON.parse(storedUserStr);
    return storedUser?.username || storedUser?.user_name || "";
  } catch {
    return "";
  }
}

/**
 * ดึงข้อมูล Approval Auth ที่บันทึกไว้ใน Local Storage
 */
export function getStoredApprovalAuth(): ApprovalAuthResponse | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(APPROVAL_AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ApprovalAuthResponse;
  } catch (error) {
    console.warn("Failed to parse data_authen_approval from localStorage:", error);
    return null;
  }
}

/**
 * ลบข้อมูล Approval Auth ออกจาก Local Storage
 */
export function clearApprovalAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(APPROVAL_AUTH_STORAGE_KEY);
}

/**
 * Function กลางสำหรับดึงและตรวจสอบ Token ของ Approval API
 * 1. ตรวจสอบข้อมูลใน Local Storage ('data_authen_approval') ก่อน
 * 2. หากมีข้อมูลและ Token ยังไม่หมดอายุ จะ return data ใน storage ทันที
 * 3. หากไม่มีหรือ Token หมดอายุ จะยิง API gentoken ใหม่
 * 4. เมื่อสำเร็จจะบันทึกทั้ง Object ลง Local Storage ('data_authen_approval') แล้ว return data
 * 
 * @param user ข้อมูล user จาก const { user } = useAuth(); (optional: ถ้าไม่ส่งมาจะดึงจาก localStorage('user') ให้อัตโนมัติ)
 * @param forceRefresh บังคับยิง API ใหม่โดยไม่ใช้ข้อมูลเดิมใน storage
 */
export async function GetTokenApproval(
  user?: any,
  forceRefresh = false
): Promise<ApprovalAuthResponse | null> {
  // 1. ตรวจสอบข้อมูลใน Local Storage ก่อน (ถ้าไม่ใช่การ force refresh)
  if (!forceRefresh && typeof window !== "undefined") {
    const cachedData = getStoredApprovalAuth();
    const cachedToken = cachedData?.results?.token;

    if (cachedData && cachedToken) {
      // ตรวจสอบว่า token ยังไม่หมดอายุ
      if (!isTokenExpired(cachedToken)) {
        return cachedData;
      }
      // หากหมดอายุ ลบข้อมูลเดิมทิ้งเพื่อเตรียมขอใหม่
      clearApprovalAuth();
    }
  }

  // 2. ดึง username จาก user object หรือ fallback ไปที่ storage
  const username = user?.username || user?.user_name || getStoredUsername();
  if (!username) {
    console.warn("[GetTokenApproval] No username found for approval authentication.");
    return null;
  }

  // 3. Encrypt username
  const tokenVal = encrypt(username);

  // 4. Resolve Base URL
  const baseUrl =
    API_APPROVE_APIX_URL ||
    process.env.NEXT_PUBLIC_API_APPROVALAPIEX ||
    "https://depwn2021.ptg.co.th/approvalapiex";

  // 5. เรียก API เพื่อแปลง tokenVal เป็น token จริง
  const authResponse = await fetch(
    `${baseUrl}/v1/auth/employee/gentoken/${encodeURIComponent(tokenVal)}`,
    {
      method: "POST",
      headers: {
        accept: "*/*",
      },
    }
  );

  if (!authResponse.ok) {
    throw new Error(`Failed to get auth token: ${authResponse.status}`);
  }

  const authData: ApprovalAuthResponse = await authResponse.json();
  const actualToken = authData?.results?.token;

  if (!actualToken) {
    throw new Error("Token not found in auth response");
  }

  // 6. บันทึกข้อมูลทั้ง object ลง Local Storage ('data_authen_approval')
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(APPROVAL_AUTH_STORAGE_KEY, JSON.stringify(authData));
    } catch (e) {
      console.warn("Failed to save data_authen_approval to localStorage:", e);
    }
  }

  return authData;
}

/**
 * Helper เสริม: ดึงเฉพาะ Token String ของ Approval API สะดวกสำหรับนำไปใส่ Bearer Header ทันที
 */
export async function GetApprovalToken(
  user?: any,
  forceRefresh = false
): Promise<string | null> {
  const authData = await GetTokenApproval(user, forceRefresh);
  return authData?.results?.token || null;
}

// Re-export hook เพื่อความสะดวกในการเรียกใช้
export { useAuthApproval } from "@/hooks/useAuthApproval";

