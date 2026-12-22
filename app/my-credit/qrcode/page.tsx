import { Suspense } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, House } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import QrCodeContent from "./QrCodeContent";

export const metadata: Metadata = {
  title: "สร้าง QR Code | PTG Family",
};

export default function QrCodePage() {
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
            <span aria-current="page" className="font-medium text-sky-600">
              สร้าง QRCode
            </span>
          </nav>
          <Suspense
            fallback={
              <p
                role="status"
                className="py-10 text-center text-sm text-gray-500"
              >
                <LoadingSpinner />
              </p>
            }
          >
            <QrCodeContent />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
