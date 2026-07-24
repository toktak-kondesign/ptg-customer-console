"use client";

import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { FiEye, FiEyeOff, FiLock, FiUser } from "react-icons/fi";
import { setAccessToken, setRefreshToken } from "@/services/authStorage";

type AccessPayload = {
  repairId: string;
  repairCode: string;
  workId?: string;
  projectName?: string;
  workTitle?: string;
  fullAddress?: string;
};

type LoginResult = {
  accessToken?: string;
  refreshToken?: string;
  user?: Record<string, unknown>;
};

function rememberExistingAuth(result: LoginResult) {
  if (result.accessToken) setAccessToken(result.accessToken);
  if (result.refreshToken) setRefreshToken(result.refreshToken);
  if (result.user) localStorage.setItem("user", JSON.stringify(result.user));
}

function MobileLoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const repairId = searchParams?.get("repairId")?.trim() || "";
  const repairCode = searchParams?.get("repairCode")?.trim() || "";
  const workId = searchParams?.get("workId")?.trim() || "";
  const [payload, setPayload] = useState<AccessPayload | null>(null);
  const [pageError, setPageError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isPtgEmployee, setIsPtgEmployee] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!repairId || !repairCode) {
        setPageError("ไม่พบ QR Code สำหรับเข้าใช้งาน");
        return;
      }

      try {
        const accessQuery = new URLSearchParams({ repairId, repairCode });
        if (workId) accessQuery.set("workId", workId);
        const accessResponse = await fetch(`/web-api/mobile/access?${accessQuery.toString()}`, {
          credentials: "include",
          cache: "no-store",
        });
        const accessResult = await accessResponse.json().catch(() => null);
        if (!accessResponse.ok) throw new Error(accessResult?.message || "QR Code ไม่ถูกต้อง");
        if (!cancelled) setPayload(accessResult.payload);

        // Reuse the existing access/refresh-cookie session when the user is
        // already logged in; the route refreshes it using the original flow.
        const existingResponse = await fetch(`/web-api/mobile/login?${accessQuery.toString()}`, {
          credentials: "include",
          cache: "no-store",
        });
        const existingResult = await existingResponse.json().catch(() => null);
        if (existingResponse.ok) {
          rememberExistingAuth(existingResult);
          router.replace("/mobile/daily-work-record");
          return;
        }
        if (existingResult?.code === "REPAIR_NOT_FOUND") {
          throw new Error(existingResult.message || "ไม่พบใบแจ้งซ่อมจากข้อมูลระบบปัจจุบัน");
        }
      } catch (error: unknown) {
        if (!cancelled) setPageError(error instanceof Error ? error.message : "QR Code ไม่ถูกต้อง");
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [repairCode, repairId, router, workId]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPageError("");
    if (!username || !password) {
      setPageError("กรุณากรอกชื่อผู้ใช้งานและรหัสผ่าน");
      return;
    }
    setIsLoading(true);

    try {
      const loginResponse = await fetch("/web-api/mobile/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          repairId,
          repairCode,
          workId: workId || undefined,
          username,
          password,
          isPtgEmployee,
        }),
      });
      const loginResult = await loginResponse.json().catch(() => null);
      if (!loginResponse.ok) {
        throw new Error(loginResult?.message || "ไม่สามารถเข้าสู่ระบบได้");
      }
      rememberExistingAuth(loginResult);
      router.replace("/mobile/daily-work-record");
    } catch (error: unknown) {
      setPageError(error instanceof Error ? error.message : "เกิดข้อผิดพลาดในการเข้าสู่ระบบ");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <section className="w-full max-w-[440px] rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)] sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src="/images/logo/logo.svg" alt="PMS Services" width={198} height={49} className="h-auto w-[168px] sm:w-[198px]" priority />
          <p className="mt-4 text-sm text-slate-500">เข้าสู่หน้าปฏิบัติงานผ่าน QR Code</p>
        </div>

        {payload && (
          <div className="mb-6 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm">
            <p className="font-semibold text-blue-900">เลขที่ใบแจ้งซ่อม</p>
            <p className="mt-1 text-lg font-bold text-blue-950">{payload.repairCode}</p>
            {payload.workTitle && <p className="mt-2 text-blue-900">{payload.workTitle}</p>}
            {payload.projectName && <p className="mt-1 text-blue-800">โครงการ: {payload.projectName}</p>}
            {payload.fullAddress && <p className="mt-1 text-blue-800">สถานที่: {payload.fullAddress}</p>}
          </div>
        )}

        {pageError && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{pageError}</div>}

        {payload && (
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="mobile-username" className="mb-2 block text-sm font-medium text-slate-700">ชื่อผู้ใช้งาน</label>
              <div className="relative">
                <FiUser aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-400" />
                <input id="mobile-username" value={username} onChange={(event) => setUsername(event.target.value)} type="text" autoComplete="username" disabled={isLoading} className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-base outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10" />
              </div>
            </div>
            <div>
              <label htmlFor="mobile-password" className="mb-2 block text-sm font-medium text-slate-700">รหัสผ่าน</label>
              <div className="relative">
                <FiLock aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-400" />
                <input id="mobile-password" value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? "text" : "password"} autoComplete="current-password" disabled={isLoading} className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-12 text-base outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10" />
                <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-lg text-slate-400 hover:bg-slate-100">
                  {showPassword ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
                </button>
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-600">
              <input type="checkbox" checked={isPtgEmployee} onChange={(event) => setIsPtgEmployee(event.target.checked)} disabled={isLoading} className="h-5 w-5 rounded border-slate-300 text-brand-500 focus:ring-brand-500/30" />
              สำหรับพนักงานบริษัท ผาทองและบริษัทในเครือ
            </label>
            <button type="submit" disabled={isLoading} className="h-12 w-full rounded-xl bg-brand-500 px-4 text-base font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60">
              {isLoading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

export default function MobileLoginPage() {
  return <Suspense fallback={<div className="min-h-screen bg-slate-50" />}><MobileLoginForm /></Suspense>;
}
