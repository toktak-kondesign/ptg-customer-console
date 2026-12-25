"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Download } from "lucide-react";
import { img } from "@/lib/env";
import { downloadNodeAsImage } from "@/lib/download-node-image";
import { qrImageUrl } from "@/services/customer/qrcode";
import type { GenCashQRCodeResult } from "@/interfaces/qrcode";

const icon = (name: string) => img(`/images/thai-qr/icon-${name}.png`);

const amountFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

interface ThaiQrResultProps {
  result: GenCashQRCodeResult;
  companyName: string;
  custID: string;
  custName: string;
  amount: number;
  onBack: () => void;
  expired?: boolean;
  approval?: {
    text: string;
    date?: string;
  };
}

export default function ThaiQrResult({
  result,
  companyName,
  custID,
  custName,
  amount,
  onBack,
  expired = false,
  approval,
}: ThaiQrResultProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  const handleDownloadImage = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    setDownloadError("");
    try {
      const safeCustID = custID.replace(/[^\w-]/g, "") || "customer";
      await downloadNodeAsImage(
        cardRef.current,
        `thai-qr-${safeCustID}-${amount.toFixed(2)}.png`,
      );
    } catch {
      setDownloadError("ไม่สามารถบันทึกรูปภาพได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="pb-6">
      <div
        ref={cardRef}
        className="mx-auto w-full max-w-[500px] overflow-hidden border border-gray-300 bg-white pb-4"
      >
        <div className="flex h-[70px] items-center justify-center bg-[#243F6B] px-3">
          <img
            src={icon("ThaiQR")}
            alt="Thai QR Payment"
            className="h-10 w-auto max-w-full object-contain sm:h-12"
          />
        </div>

        <div className="mx-auto mt-5 grid w-[92%] grid-cols-5 items-center gap-x-1 gap-y-3 sm:mt-6 sm:w-[88%] sm:gap-x-2">
          <img
            src={icon("PromptPay")}
            alt="PromptPay"
            className="col-span-2 h-7 w-auto max-w-full object-contain sm:h-10"
          />
          <img
            src={icon("PromptCard")}
            alt="PromptCard"
            className="mx-auto h-7 w-auto max-w-full object-contain sm:h-10"
          />
          <img
            src={icon("ThaiPayment")}
            alt="Thai Payment Network"
            className="col-span-2 ml-auto h-7 w-auto max-w-full object-contain sm:h-10"
          />
          <img
            src={icon("Mastercard")}
            alt="Mastercard"
            className="h-7 w-auto max-w-full object-contain sm:h-10"
          />
          <img
            src={icon("VISA")}
            alt="VISA"
            className="mx-auto h-6 w-auto max-w-full object-contain sm:h-8"
          />
          <img
            src={icon("UnionPay")}
            alt="UnionPay"
            className="mx-auto h-7 w-auto max-w-full object-contain sm:h-10"
          />
          <img
            src={icon("JCB")}
            alt="JCB"
            className="mx-auto h-6 w-auto max-w-full object-contain sm:h-9"
          />
          <img
            src={icon("AmericanExpress")}
            alt="American Express"
            className="ml-auto h-7 w-auto max-w-full object-contain sm:h-10"
          />
        </div>

        <p className="mx-auto mt-6 w-[94%] break-words text-center text-sm text-gray-700 sm:text-base">
          โอนเข้าบัญชี : {companyName}
        </p>

        <div className="relative mx-auto mt-6 flex aspect-square w-[min(220px,68vw)] items-center justify-center border border-gray-300">
          <img
            src={
              expired ? img("/images/qr_expire.png") : qrImageUrl(result.qrCode)
            }
            alt={expired ? "QR Code หมดอายุ" : "QR Code สำหรับชำระเงิน"}
            className="h-[86%] w-[85%] object-contain"
          />
          {approval?.text && (
            <div className="absolute left-1/2 top-1/2 w-[76%] -translate-x-1/2 -translate-y-1/2 bg-[#8DC63F]/95 px-2 py-2 text-center text-white shadow-sm">
              <p className="text-sm font-semibold leading-5 sm:text-base">
                {approval.text}
              </p>
              {approval.date && (
                <p className="text-xs leading-4 sm:text-sm">{approval.date}</p>
              )}
            </div>
          )}
        </div>

        <p className="mx-auto mt-4 w-[88%] break-words text-center text-base text-gray-500 sm:text-lg">
          ลูกค้า : {custID} {custName}
        </p>

        <div className="mx-auto mt-6 flex w-[86%] flex-wrap items-start justify-center gap-x-4 gap-y-1 font-semibold text-black sm:w-[82%] sm:gap-x-10">
          <span className="text-base sm:text-lg">จำนวนเงิน :</span>
          <span className="text-right">
            <span className="block text-xl sm:text-2xl">
              ฿{amountFormat.format(amount)}
            </span>
            <span className="block text-xs sm:text-sm">บาท (Bath)</span>
          </span>
        </div>

        {result.remarkQRCode && (
          <p className="mx-auto mt-5 w-[94%] break-words rounded border border-red-500 px-2 py-2 text-center text-sm font-semibold text-red-600">
            {result.remarkQRCode}
          </p>
        )}

        <p className="mt-5 px-2 text-center text-sm text-gray-700 sm:text-base">
          เวลาสร้าง QR Code {result.createDate} น.
        </p>
      </div>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 px-3 sm:flex-row">
        <button
          type="button"
          disabled={downloading}
          onClick={handleDownloadImage}
          className="flex h-11 w-full max-w-[280px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1E7BE5] to-[#0755B5] px-6 font-semibold text-white shadow-[0_8px_18px_rgba(7,85,181,0.24)] transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:from-gray-300 disabled:to-gray-300 disabled:shadow-none sm:w-auto sm:min-w-[210px]"
        >
          <Download aria-hidden="true" size={18} />
          {downloading ? "กำลังบันทึกรูปภาพ…" : "ดาวน์โหลดรูปภาพ"}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 w-full max-w-[280px] items-center justify-center gap-2 rounded-full border border-[#1E7BE5] bg-white px-6 font-semibold text-[#1E7BE5] transition hover:bg-[#EEF5FF] sm:w-auto sm:min-w-[130px]"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          กลับ
        </button>
      </div>

      {downloadError && (
        <p
          role="alert"
          className="mx-auto mt-3 max-w-[500px] px-3 text-center text-sm text-red-600"
        >
          {downloadError}
        </p>
      )}
    </section>
  );
}
