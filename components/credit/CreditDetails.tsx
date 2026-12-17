import type { CreditDetail, MyCreditCardVariant } from "./types";
import { formatCurrencyParts } from "./credit-utils";

interface CreditDetailsProps {
  details: CreditDetail[];
  currency: string;
  variant?: MyCreditCardVariant;
  onOrderDetailClick?: () => void;
}

export default function CreditDetails({
  details,
  currency,
  variant = "credit",
  onOrderDetailClick,
}: CreditDetailsProps) {
  const isCash = variant === "cash";

  return (
    <dl className={isCash ? "mt-5 space-y-[18px]" : "mt-3 space-y-2.5"}>
      {details.map((detail, index) => {
        const { symbol, amount } = formatCurrencyParts(detail.amount, currency);
        const isTotal = index === details.length - 1;
        const clickable =
          detail.label === "ยอดจองสินค้า" && Boolean(onOrderDetailClick);

        return (
          <div
            key={detail.label}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 sm:gap-4"
          >
            <dt
              className={`min-w-0 ${isCash ? "text-[clamp(0.95rem,4.5vw,1.02rem)]" : "text-[clamp(0.84rem,4.3vw,0.85rem)]"} ${isCash ? "leading-5" : "leading-4"} ${
                isCash
                  ? "font-normal text-[#B8C0CC]"
                  : isTotal
                    ? "font-semibold text-[#202B40]"
                    : "text-[#7D879C]"
              }`}
            >
              {clickable ? (
                <button
                  type="button"
                  onClick={onOrderDetailClick}
                  className="cursor-pointer font-semibold text-[#078BC9] underline decoration-dotted underline-offset-4 transition-colors hover:text-[#0755B5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  {detail.label}
                </button>
              ) : (
                detail.label
              )}
            </dt>
            <dd
              className={`whitespace-nowrap text-right ${isCash ? "text-[clamp(0.95rem,4.5vw,1.05rem)]" : "text-[clamp(0.7rem,4.3vw,0.85rem)]"} ${isCash ? "leading-5" : "leading-4"} tabular-nums ${
                isCash
                  ? "font-normal text-[#202B40]"
                  : isTotal
                    ? "font-bold text-[#202B40]"
                    : "font-semibold text-[#3B4658]"
              }`}
            >
              {clickable ? (
                <button
                  type="button"
                  onClick={onOrderDetailClick}
                  aria-label={`ดูรายละเอียด${detail.label}`}
                  className="cursor-pointer transition-colors hover:text-[#078BC9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <span className="mr-1.5 font-medium">{symbol}</span>
                  {amount}
                </button>
              ) : (
                <>
                  <span className="mr-1.5 font-medium">{symbol}</span>
                  {amount}
                </>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
