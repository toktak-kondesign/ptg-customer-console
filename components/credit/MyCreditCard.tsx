"use client";

import { ChevronRight, ReceiptText } from "lucide-react";
import CreditHeader from "./CreditHeader";
import CreditHero from "./CreditHero";
import CustomerInfo from "./CustomerInfo";
import CreditBalance from "./CreditBalance";
import CreditFooter from "./CreditFooter";
import type { MyCreditCardProps } from "./types";

export type {
  CreditDetail,
  MyCreditCardProps,
  MyCreditCardVariant,
} from "./types";

export default function MyCreditCard({
  customerCode,
  customerName,
  creditType,
  creditLevel,
  availableBalance,
  creditDetails,
  qrCodeUrl,
  heroImageUrl,
  logoUrl,
  updatedAt,
  currency = "THB",
  variant = "credit",
  onTransactionClick,
  onOrderDetailClick,
  onQrClick,
}: MyCreditCardProps) {
  const isCash = variant === "cash";
  const transactionLabel = isCash ? "รายการเงินสด" : "รายการเดินบัญชี";

  return (
    <article
      aria-label={`${isCash ? "ข้อมูลเงินสด" : "ข้อมูลวงเงินเครดิต"}ของลูกค้า ${customerCode}`}
      className={`relative w-full max-w-[430px] [container-type:inline-size] overflow-hidden border border-[#DCE5F0] bg-white ${isCash ? "rounded-[24px] shadow-[0_22px_55px_rgba(7,85,181,0.16)]" : "rounded-[26px]"}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-white via-white to-[#F4F9FE]"
      />

      <div className={`relative z-10 ${isCash ? "px-4 pt-5 sm:px-6 sm:pt-6" : "px-[6.7cqw] pt-[6.7cqw] pb-[5.5cqw]"}`}>
        <CreditHeader
          customerCode={customerCode}
          qrCodeUrl={qrCodeUrl}
          variant={variant}
          onQrClick={onQrClick}
        />
        <CreditHero heroImageUrl={heroImageUrl} variant={variant} />
        <CustomerInfo
          customerCode={customerCode}
          customerName={customerName}
          creditType={creditType}
          creditLevel={creditLevel}
          variant={variant}
        />
        <CreditBalance
          availableBalance={availableBalance}
          creditDetails={creditDetails}
          currency={currency}
          variant={variant}
          onOrderDetailClick={onOrderDetailClick}
        />

        <button
          type="button"
          aria-label={isCash ? "ดูรายการเงินสด" : "ดูรายการเดินบัญชี"}
          onClick={onTransactionClick}
          className={`group mt-4 ${isCash ? "flex h-[54px] items-center justify-center rounded-md bg-[#078BC9]" : "grid h-[13cqw] grid-cols-[2rem_minmax(0,1fr)_2rem] items-center rounded-[4cqw] bg-gradient-to-r from-[#0096C9] to-[#0755B5]"} w-full px-4 text-white shadow-[0_12px_24px_rgba(7,85,181,0.28)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_rgba(7,85,181,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53C5F5] focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.99]`}
        >
          {!isCash && (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 transition group-hover:bg-white/20">
              <ReceiptText aria-hidden="true" size={20} strokeWidth={2.1} />
            </span>
          )}
          <span className={`text-center ${isCash ? "text-[1rem]" : "text-[4.5cqw]"} font-bold leading-5 tracking-[0.01em]`}>
            {transactionLabel}
          </span>
          {!isCash && (
            <ChevronRight
              aria-hidden="true"
              size={24}
              strokeWidth={2.5}
              className="justify-self-end transition-transform duration-200 group-hover:translate-x-1"
            />
          )}
        </button>
      </div>

      <div className="relative z-10">
        <CreditFooter updatedAt={updatedAt} logoUrl={logoUrl} variant={variant} />
      </div>
    </article>
  );
}
