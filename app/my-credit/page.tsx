import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MyCreditContent from "./MyCreditContent";

export const metadata: Metadata = {
  title: "ข้อมูลวงเงินเครดิต/เงินสด | PTG Family",
};

export default function MyCreditPage() {
  return (
    <>
      <Header />
      <main className="min-h-[70vh] text-sm flex-1 bg-[#f1f1f1] px-3 py-4 sm:px-6">
        <div className="mx-auto w-full max-w-none sm:max-w-[90%]">
          <nav
            aria-label="เส้นทางนำทาง"
            className="mb-2 flex flex-wrap items-center gap-2 text-gray-500"
          >
            <Link href="/" className="hover:text-sky-600">
              หน้าหลัก
            </Link>
            <span aria-hidden="true">|</span>
            <span aria-current="page" className="text-sky-500">
              ข้อมูลวงเงินเครดิต / เงินสด
            </span>
          </nav>
          <section
            aria-labelledby="credit-page-title"
            className="rounded-sm bg-white px-4 py-5 sm:px-6"
          >
            <MyCreditContent />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
