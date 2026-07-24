"use client";

import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import {
  getPtgLoginUrl,
  loginWeightMonitoring,
} from "@/services/weightMonitoringAuth";

const VALID_SYSTEM_ID = "weight-monitoring";

function WeightMonitoringLoginContent() {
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
    const skipParam = searchParams?.get("skip");
    const isSkip = skipParam === "true";

    if (!id || !systemid) {
      setErrorMessage("พารามิเตอร์ไม่ครบถ้วน กรุณาตรวจสอบ URL");
      setStatus("error");
      setTimeout(() => {
        window.location.href = getPtgLoginUrl();
      }, 3000);
      return;
    }

    if (systemid !== VALID_SYSTEM_ID) {
      setErrorMessage("ระบบไม่ถูกต้อง (systemid invalid)");
      setStatus("error");
      setTimeout(() => {
        window.location.href = getPtgLoginUrl();
      }, 3000);
      return;
    }

    loginWeightMonitoring(id, isSkip)
      .then(() => {
        router.push("/weight-monitoring/");
      })
      .catch((err: Error) => {
        setErrorMessage(err.message || "ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง");
        setStatus("error");
        setTimeout(() => {
          window.location.href = getPtgLoginUrl();
        }, 3000);
      });
  }, [router, searchParams]);

  if (status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
         <div className="space-y-4">
              <div className="flex justify-center">
                <div className="spinner-container">
                  <div className="spinner"></div>
                  <img
                    src="/images/logo/logo.svg"
                    alt="Logo"
                    className="spinner-logo"
                  />
                </div>
              </div>
              <p className="text-gray-600 animate-pulse">
                กำลังตรวจสอบข้อมูลการเข้าสู่ระบบ...
              </p>
            </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="w-full max-w-sm rounded-xl bg-white p-10 text-center shadow-md dark:bg-gray-800">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 mx-auto">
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
        <h2 className="mt-4 text-lg font-semibold text-gray-800 dark:text-white">เข้าสู่ระบบไม่สำเร็จ</h2>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{errorMessage}</p>
        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">กำลังนำท่านไปยังหน้าเข้าสู่ระบบ PTG...</p>
      </div>
    </div>
  );
}

export default function WeightMonitoringHomePage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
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
      <WeightMonitoringLoginContent />
    </React.Suspense>
  );
}
