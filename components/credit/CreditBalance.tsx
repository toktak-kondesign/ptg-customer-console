import { Wallet } from "lucide-react";
import type { CreditDetail, MyCreditCardVariant } from "./types";
import CreditDetails from "./CreditDetails";
import { formatCurrencyParts } from "./credit-utils";

interface CreditBalanceProps {
  availableBalance: number;
  creditDetails: CreditDetail[];
  currency: string;
  variant?: MyCreditCardVariant;
  onOrderDetailClick?: () => void;
}

export default function CreditBalance({
  availableBalance,
  creditDetails,
  currency,
  variant = "credit",
  onOrderDetailClick,
}: CreditBalanceProps) {
  const isCash = variant === "cash";

  const { symbol, amount } = formatCurrencyParts(availableBalance, currency);
  const balanceFontClass =
    amount.length > 11
      ? "text-[clamp(1.5rem,7.2vw,1.8rem)]"
      : amount.length > 10
        ? "text-[clamp(1.7rem,8vw,1.8rem)]"
        : "text-[clamp(1.9rem,10vw,1.8rem)]";

  return (
    <section
      aria-label="ยอดคงเหลือ"
      className={
        isCash
          ? "mt-4 bg-white"
          : "mt-5 overflow-hidden rounded-[18px] border border-[#DCE5F0] bg-white shadow-[0_12px_28px_rgba(7,85,181,0.10)]"
      }
    >
      {isCash ? (
        <div className="px-1">
          <h3 className="text-[1.05rem] font-bold leading-6 text-[#078BC9]">
            ยอดคงเหลือ
          </h3>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 bg-gradient-to-r from-[#0755B5] via-[#078BC9] to-[#53C5F5] px-4 py-2 text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
            <Wallet aria-hidden="true" size={19} strokeWidth={2.2} />
          </span>
          <h3 className="text-[1rem] font-bold leading-5">ยอดคงเหลือ</h3>
        </div>
      )}

      <div className={`${isCash ? "px-1" : "px-3 sm:px-5"} pb-4 pt-3.5`}>
        <div
          className={`flex min-w-0 items-baseline gap-2 ${isCash ? "pb-1" : "border-b border-[#DCE5F0] pb-3.5"}`}
        >
          <span className={`shrink-0 ${isCash ? balanceFontClass : "text-[1.4rem]"} font-bold leading-none ${isCash ? "text-black" : "text-[#102957]"}`}>
            {symbol}
          </span>
          <p
            className={`min-w-0 flex-1 whitespace-nowrap ${balanceFontClass} font-bold leading-[0.95] tracking-[-0.03em] ${isCash ? "text-black" : "text-[#102957]"} tabular-nums`}
          >
            {amount}
          </p>
        </div>

        <CreditDetails
          details={creditDetails}
          currency={currency}
          variant={variant}
          onOrderDetailClick={onOrderDetailClick}
        />
      </div>
    </section>
  );
}
