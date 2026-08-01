import Link from "next/link";
import { FiMonitor, FiSmartphone } from "react-icons/fi";

export default function UnsupportedMobileDevicePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-[0_20px_60px_rgba(15,23,42,0.08)] sm:p-8">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-[#0b67d8]">
          <FiSmartphone className="text-3xl" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-bold">หน้านี้รองรับเฉพาะมือถือและแท็บเล็ต</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          กรุณาเปิด Mobile Daily Work Record จากโทรศัพท์มือถือหรือ iPad/tablet เพื่อดำเนินการต่อ
        </p>
        <Link href="/login" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0769d9] px-4 py-3 text-base font-bold text-white transition hover:bg-[#055bbc]">
          <FiMonitor aria-hidden="true" />
          ไปหน้าเข้าสู่ระบบสำหรับ Desktop
        </Link>
      </section>
    </main>
  );
}
