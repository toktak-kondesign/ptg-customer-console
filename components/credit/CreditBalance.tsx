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
          : "relative mt-[9.5cqw] rounded-tr-[3cqw] border border-[#DCE5F0] bg-white shadow-[0_12px_28px_rgba(7,85,181,0.10)]"
      }
    >
      {isCash ? (
        <div className="px-1">
          <h3 className="text-[1.05rem] font-bold leading-1 text-[#078BC9]">
            ยอดคงเหลือ
          </h3>
        </div>
      ) : (
        <div className="absolute -left-px -top-[6.5cqw] flex h-[10cqw] items-center gap-[2.5cqw] rounded-tr-[6cqw] bg-[#D6D6D6] px-[4cqw] pr-[5cqw] text-black">
          <span className="flex h-[7cqw] w-[7cqw] items-center justify-center rounded-xl bg-white/15">
            <Wallet aria-hidden="true" size={19} strokeWidth={2.2} />
          </span>
          <h3 className="text-[4.5cqw] font-bold leading-6">ยอดคงเหลือ</h3>
        </div>
      )}

      <div
        className={`${isCash ? "px-1 pb-4 pt-3.5" : "px-[5.5cqw] pb-[4.5cqw] pt-[7cqw]"}`}
      >
        <div
          className={`flex min-w-0 items-baseline gap-2 ${isCash ? "pb-1" : "border-b border-[#DCE5F0] pb-[4cqw]"}`}
        >
          <span
            className={`shrink-0 ${isCash ? balanceFontClass : "text-[6cqw]"} font-bold leading-none ${isCash ? "text-black" : "text-[#102957]"}`}
          >
            {symbol}
          </span>
          <p
            className={`min-w-0 flex-1 whitespace-nowrap ${isCash ? balanceFontClass : amount.length > 13 ? "text-[6.2cqw]" : amount.length > 11 ? "text-[7cqw]" : "text-[8.5cqw]"} font-bold ${isCash ? "leading-[0.95]" : "leading-[1.1]"} tracking-[-0.03em] ${isCash ? "text-black" : "text-[#102957]"} tabular-nums`}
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
