"use client";

import { useAuth } from "@/context/auth/AuthContext";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

const SSO_GROUP_EQUIPMENT_DASHBOARD = "14A86C63-D71C-F011-B84B-B17262ACD1DC";
const VALID_SYSTEM_ID = "ptgpms";

function SSOLoginContent() {
  const { loginSSO } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const hasAttempted = useRef(false);

  useEffect(() => {
    if (hasAttempted.current) return;
    hasAttempted.current = true;

    const id = searchParams?.get("id");
    const systemid = searchParams?.get("systemid");

    if (!id || !systemid) {
      setErrorMessage("พารามิเตอร์ไม่ครบถ้วน กรุณาตรวจสอบ URL");
      setStatus("error");
      return;
    }

    if (systemid !== VALID_SYSTEM_ID) {
      setErrorMessage("ระบบไม่ถูกต้อง (systemid invalid)");
      setStatus("error");
      return;
    }

    loginSSO({ id, systemid })
      .then((success) => {
        if (success) {
          const storedUser = localStorage.getItem("user");
          const userData = storedUser ? JSON.parse(storedUser) : null;
          const redirectPath =
            userData?.hasSuperAdminAccess === true ||
            userData?.group_id === SSO_GROUP_EQUIPMENT_DASHBOARD
              ? "/statistic/equipment-dashboard/"
              : "/dashboard";
          router.push(redirectPath);
        } else {
          setErrorMessage("ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง");
          setStatus("error");
        }
      })
      .catch((err: Error) => {
        if (err.message === "SSO_LINK_EXPIRED") {
          setErrorMessage(
            "ลิงก์เข้าสู่ระบบหมดอายุหรือถูกใช้งานไปแล้ว กรุณาเข้าสู่ระบบใหม่จากหน้า PTG"
          );
        } else if (err.message === "SSO_ID_NOT_FOUND") {
          setErrorMessage("ไม่พบข้อมูลผู้ใช้งานจากระบบ PTG กรุณาติดต่อผู้ดูแลระบบ");
        } else if (err.message === "USER_NOT_FOUND") {
          setErrorMessage("ไม่พบข้อมูลผู้ใช้งานในระบบ กรุณาติดต่อผู้ดูแลระบบ");
        } else {
          setErrorMessage("เกิดข้อผิดพลาดในการเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง");
        }
        setStatus("error");
      });
  }, [loginSSO, router, searchParams]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4 text-center">
          <svg
            className="h-10 w-10 animate-spin text-blue-600"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <p className="text-gray-600 text-sm">กำลังเข้าสู่ระบบ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-4 rounded-xl bg-white p-10 shadow-md text-center max-w-sm w-full">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
          <svg
            className="h-6 w-6 text-red-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-gray-800">เข้าสู่ระบบไม่สำเร็จ</h2>
        <p className="text-sm text-gray-500">{errorMessage}</p>
        <a
          href="/login"
          className="mt-2 inline-block rounded-lg bg-blue-600 px-5 py-2 text-sm text-white hover:bg-blue-700"
        >
          ไปหน้าเข้าสู่ระบบ
        </a>
      </div>
    </div>
  );
}

export default function SSOLoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
          <svg
            className="h-10 w-10 animate-spin text-blue-600"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        </div>
      }
    >
      <SSOLoginContent />
    </React.Suspense>
  );
}
