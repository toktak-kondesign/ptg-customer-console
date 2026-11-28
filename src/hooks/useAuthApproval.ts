"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/auth/AuthContext";
import {
  GetTokenApproval,
  GetApprovalToken,
  getStoredApprovalAuth,
  clearApprovalAuth,
  isTokenExpired,
  parseJwtPayload,
  ApprovalAuthResponse,
  ApprovalAuthEmployee,
  APPROVAL_AUTH_STORAGE_KEY,
} from "@/services/approvalAuth";

export interface UseAuthApprovalReturn {
  /** ข้อมูลเต็มที่ได้จากการ authenticate ระบบ Approval (เก็บใน localStorage 'data_authen_approval') */
  authData: ApprovalAuthResponse | null;
  /** JWT Token สำหรับส่งใน Bearer Authorization Header */
  token: string | null;
  /** ข้อมูลพนักงาน (emp) จากผลการ authenticate */
  employee: ApprovalAuthEmployee | null;
  /** สถานะกำลังเรียกขอ Token */
  isLoading: boolean;
  /** Error หากการขอ Token ไม่สำเร็จ */
  error: Error | null;
  /** ข้อมูล user จาก useAuth() */
  user: any;
  /** ฟังก์ชันดึง Token Response (ดึงจาก cache ก่อน ถ้าไม่มี/หมดอายุจะยิง API ใหม่อัตโนมัติ) */
  getToken: (forceRefresh?: boolean) => Promise<ApprovalAuthResponse | null>;
  /** ฟังก์ชันดึงเฉพาะ Token string สะดวกสำหรับใส่ header ทันที */
  getTokenString: (forceRefresh?: boolean) => Promise<string | null>;
  /** ล้าง Token ออกจาก state และ localStorage */
  clearToken: () => void;
}

/**
 * Hook สำหรับจัดการ Authentication ของระบบ Approval API
 * - ใช้ `const { user } = useAuth()` เป็นข้อมูลผู้ใช้งาน
 * - ตรวจสอบข้อมูลใน Local Storage ('data_authen_approval') ก่อนเสมอ
 * - หากมีข้อมูลและ Token ยังไม่หมดอายุ จะดึงมาใช้ทันที
 * - หากยังไม่มีหรือ Token หมดอายุ จะเรียก API ขอ Token ใหม่และบันทึกลง Local Storage
 */
export function useAuthApproval(autoFetch = false): UseAuthApprovalReturn {
  const { user } = useAuth();
  const [authData, setAuthData] = useState<ApprovalAuthResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  // โหลดค่าเริ่มต้นจาก Local Storage เมื่อ client render
  useEffect(() => {
    if (typeof window !== "undefined") {
      const cached = getStoredApprovalAuth();
      if (cached && cached?.results?.token) {
        if (!isTokenExpired(cached.results.token)) {
          setAuthData(cached);
        } else {
          clearApprovalAuth();
        }
      }
    }
  }, []);

  const getToken = useCallback(
    async (forceRefresh = false): Promise<ApprovalAuthResponse | null> => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await GetTokenApproval(user, forceRefresh);
        setAuthData(result);
        return result;
      } catch (err: any) {
        const fetchError =
          err instanceof Error
            ? err
            : new Error(err?.message || "Failed to authenticate approval API");
        setError(fetchError);
        console.error("[useAuthApproval] getToken error:", fetchError);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [user]
  );

  const getTokenString = useCallback(
    async (forceRefresh = false): Promise<string | null> => {
      // หากมี token อยู่ใน state และไม่ได้บังคับ refresh ให้ return ได้เลย
      if (!forceRefresh && authData?.results?.token && !isTokenExpired(authData.results.token)) {
        return authData.results.token;
      }
      const data = await getToken(forceRefresh);
      return data?.results?.token || null;
    },
    [authData, getToken]
  );

  const clearToken = useCallback(() => {
    clearApprovalAuth();
    setAuthData(null);
    setError(null);
  }, []);

  // กรณี autoFetch = true ให้ดึง Token ทันทีเมื่อเข้าสู่หน้าจอ
  useEffect(() => {
    if (autoFetch) {
      getToken();
    }
  }, [autoFetch, getToken]);

  const token = authData?.results?.token || null;
  const jwtPayload = token ? parseJwtPayload(token) : null;
  const employee: ApprovalAuthEmployee | null =
    authData?.results?.emp ||
    authData?.results?.employee ||
    jwtPayload?.emp ||
    jwtPayload?.employee ||
    (jwtPayload ? { ...jwtPayload } : null);

  return {
    authData,
    token,
    employee,
    isLoading,
    error,
    user,
    getToken,
    getTokenString,
    clearToken,
  };
}

export default useAuthApproval;
