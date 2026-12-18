import { Suspense } from "react";
import AuthHandler from "@/components/AuthHandler";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function HomeAuthPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-[#F5F7FA]">
      <Suspense fallback={<LoadingSpinner label="กำลังตรวจสอบสิทธิ์ผู้ใช้งาน" />}>
        <AuthHandler />
      </Suspense>
    </main>
  );
}
