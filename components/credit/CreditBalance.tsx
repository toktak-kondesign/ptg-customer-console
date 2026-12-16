import { Wallet } from "lucide-react";
import type { CreditDetail } from "./types";
import CreditDetails from "./CreditDetails";
import { formatCurrencyParts } from "./credit-utils";

interface CreditBalanceProps {
  availableBalance: number;
  creditDetails: CreditDetail[];
  currency: string;
}

export default function CreditBalance({
  availableBalance,
  creditDetails,
  currency,
}: CreditBalanceProps) {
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
      className="mt-5 overflow-hidden rounded-[18px] border border-[#DCE5F0] bg-white shadow-[0_12px_28px_rgba(7,85,181,0.10)]"
    >
      <div className="flex items-center gap-2.5 bg-gradient-to-r from-[#0755B5] via-[#078BC9] to-[#53C5F5] px-4 py-2 text-white">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
          <Wallet aria-hidden="true" size={19} strokeWidth={2.2} />
        </span>
        <h3 className="text-[1rem] font-bold leading-5">ยอดคงเหลือ</h3>
      </div>

      <div className="px-3 pb-4 pt-3.5 sm:px-5">
        <div className="flex min-w-0 items-baseline gap-2 border-b border-[#DCE5F0] pb-3.5">
          <span className="shrink-0 text-[1.4rem] font-bold leading-none text-[#102957]">
            {symbol}
          </span>
          <p
            className={`min-w-0 flex-1 whitespace-nowrap ${balanceFontClass} font-bold leading-[0.95] tracking-[-0.03em] text-[#102957] tabular-nums`}
          >
            {amount}
          </p>
        </div>

        <CreditDetails details={creditDetails} currency={currency} />
      </div>
    </section>
  );
}
