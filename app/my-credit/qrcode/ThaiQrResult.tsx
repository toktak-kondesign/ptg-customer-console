"use client";

import { ArrowLeft } from "lucide-react";
import { img } from "@/lib/env";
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
}

export default function ThaiQrResult({
  result,
  companyName,
  custID,
  custName,
  amount,
  onBack,
}: ThaiQrResultProps) {
  return (
    <section className="pb-6">
      <div className="mx-auto w-full max-w-[500px] border border-gray-300 bg-white pb-4">
        <div className="flex h-[70px] items-center justify-center bg-[#243F6B]">
          <img src={icon("ThaiQR")} alt="Thai QR Payment" className="h-12 w-auto" />
        </div>

        <div className="mx-auto mt-6 grid w-[88%] grid-cols-5 items-center gap-y-3">
          <img src={icon("PromptPay")} alt="PromptPay" className="col-span-2 h-10 w-auto" />
          <img src={icon("PromptCard")} alt="PromptCard" className="mx-auto h-10 w-auto" />
          <img src={icon("ThaiPayment")} alt="Thai Payment Network" className="col-span-2 ml-auto h-10 w-auto" />
          <img src={icon("Mastercard")} alt="Mastercard" className="h-10 w-auto" />
          <img src={icon("VISA")} alt="VISA" className="mx-auto h-8 w-auto" />
          <img src={icon("UnionPay")} alt="UnionPay" className="mx-auto h-10 w-auto" />
          <img src={icon("JCB")} alt="JCB" className="mx-auto h-9 w-auto" />
          <img src={icon("AmericanExpress")} alt="American Express" className="ml-auto h-10 w-auto" />
        </div>

        <p className="mx-auto mt-6 w-[94%] text-center text-gray-700">
          โอนเข้าบัญชี : {companyName}
        </p>

        <div className="mx-auto mt-6 flex h-[220px] w-[220px] items-center justify-center border border-gray-300">
          <img
            src={qrImageUrl(result.qrCode)}
            alt="QR Code สำหรับชำระเงิน"
            className="h-[86%] w-[85%]"
          />
        </div>

        <p className="mx-auto mt-4 w-[82%] text-center text-lg text-gray-500">
          ลูกค้า : {custID} {custName}
        </p>

        <div className="mx-auto mt-6 flex w-[82%] items-start justify-center gap-10 font-semibold text-black">
          <span className="text-lg">จำนวนเงิน :</span>
          <span className="text-right">
            <span className="block text-2xl">฿{amountFormat.format(amount)}</span>
            <span className="block text-sm">บาท (Bath)</span>
          </span>
        </div>

        {result.remarkQRCode && (
          <p className="mx-auto mt-5 w-[94%] rounded border border-red-500 px-2 py-2 text-center text-sm font-semibold text-red-600">
            {result.remarkQRCode}
          </p>
        )}

        <p className="mt-5 text-center text-gray-700">
          เวลาสร้าง QR Code {result.createDate} น.
        </p>
      </div>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 items-center gap-2 rounded-full border border-[#1E7BE5] bg-white px-6 font-semibold text-[#1E7BE5] transition hover:bg-[#EEF5FF]"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          กลับ
        </button>
      </div>
    </section>
  );
}
