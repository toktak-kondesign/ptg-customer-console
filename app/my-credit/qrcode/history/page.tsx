import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, House } from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import QrHistoryContent from "./QrHistoryContent";

export const metadata: Metadata = {
  title: "ประวัติการสร้าง QR Code | PTG Family",
};

export default async function QrHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const x = typeof params.X === "string" ? params.X : "";
  const qrCodeHref = `/my-credit/qrcode/${x ? `?X=${encodeURIComponent(x)}` : ""}`;

  return (
    <>
      <Header />
      <main className="min-h-[70vh] flex-1 bg-[#F5F8FC] px-3 py-4 sm:px-6">
        <div className="mx-auto w-full max-w-[90%]">
          <nav
            aria-label="เส้นทางนำทาง"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-gray-500"
          >
            <House aria-hidden="true" size={18} className="text-[#102957]" />
            <Link href="/" className="hover:text-sky-600">
              หน้าหลัก
            </Link>
            <ChevronRight aria-hidden="true" size={16} />
            <Link href="/my-credit/" className="hover:text-sky-600">
              ข้อมูลวงเงินเครดิต / เงินสด
            </Link>
            <ChevronRight aria-hidden="true" size={16} />
            <Link href={qrCodeHref} className="hover:text-sky-600">
              สร้าง QRCode
            </Link>
            <ChevronRight aria-hidden="true" size={16} />
            <span aria-current="page" className="font-medium text-sky-600">
              ประวัติการสร้าง QR Code
            </span>
          </nav>
          <Suspense
            fallback={
              <div className="py-10 text-center">
                <LoadingSpinner label="กำลังโหลดประวัติการสร้าง QR Code" />
              </div>
            }
          >
            <QrHistoryContent />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
