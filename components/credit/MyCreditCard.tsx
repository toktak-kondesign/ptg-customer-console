"use client";

import { ChevronRight, ReceiptText } from "lucide-react";
import CreditHeader from "./CreditHeader";
import CreditHero from "./CreditHero";
import CustomerInfo from "./CustomerInfo";
import CreditBalance from "./CreditBalance";
import CreditFooter from "./CreditFooter";
import type { MyCreditCardProps } from "./types";

export type { CreditDetail, MyCreditCardProps } from "./types";

export default function MyCreditCard({
  customerCode,
  creditType,
  creditLevel,
  availableBalance,
  creditDetails,
  qrCodeUrl,
  heroImageUrl,
  logoUrl,
  updatedAt,
  currency = "THB",
  onTransactionClick,
}: MyCreditCardProps) {
  return (
    <article
      aria-label={`ข้อมูลวงเงินเครดิตของลูกค้า ${customerCode}`}
      className="relative w-full max-w-[430px] overflow-hidden rounded-[24px] border border-[#DCE5F0] bg-white shadow-[0_22px_55px_rgba(7,85,181,0.16)]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-white via-white to-[#F4F9FE]"
      />

      <div className="relative z-10 px-4 pt-5 sm:px-6 sm:pt-6">
        <CreditHeader customerCode={customerCode} qrCodeUrl={qrCodeUrl} />
        <CreditHero heroImageUrl={heroImageUrl} />
        <CustomerInfo
          customerCode={customerCode}
          creditType={creditType}
          creditLevel={creditLevel}
        />
        <CreditBalance
          availableBalance={availableBalance}
          creditDetails={creditDetails}
          currency={currency}
        />

        <button
          type="button"
          aria-label="ดูรายการเดินบัญชี"
          onClick={onTransactionClick}
          className="group mt-4 grid h-12 w-full grid-cols-[2rem_minmax(0,1fr)_2rem] items-center rounded-[14px] bg-gradient-to-r from-[#078BC9] via-[#1BA7DB] to-[#0755B5] px-4 text-white shadow-[0_12px_24px_rgba(7,85,181,0.28)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_rgba(7,85,181,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53C5F5] focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.99]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 transition group-hover:bg-white/20">
            <ReceiptText aria-hidden="true" size={20} strokeWidth={2.1} />
          </span>
          <span className="text-center text-[1rem] font-bold leading-5 tracking-[0.01em]">
            รายการเดินบัญชี
          </span>
          <ChevronRight
            aria-hidden="true"
            size={24}
            strokeWidth={2.5}
            className="justify-self-end transition-transform duration-200 group-hover:translate-x-1"
          />
        </button>
      </div>

      <div className="relative z-10">
        <CreditFooter updatedAt={updatedAt} logoUrl={logoUrl} />
      </div>
    </article>
  );
}
