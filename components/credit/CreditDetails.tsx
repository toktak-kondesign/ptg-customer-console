import type { CreditDetail } from "./types";
import { formatCurrencyParts } from "./credit-utils";

interface CreditDetailsProps {
  details: CreditDetail[];
  currency: string;
}

export default function CreditDetails({
  details,
  currency,
}: CreditDetailsProps) {
  return (
    <dl className="mt-3 space-y-2.5">
      {details.map((detail, index) => {
        const { symbol, amount } = formatCurrencyParts(detail.amount, currency);
        const isTotal = index === details.length - 1;

        return (
          <div
            key={detail.label}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 sm:gap-4"
          >
            <dt
              className={`min-w-0 text-[clamp(0.84rem,4.3vw,0.85rem)] leading-4 ${
                isTotal ? "font-semibold text-[#202B40]" : "text-[#7D879C]"
              }`}
            >
              {detail.label}
            </dt>
            <dd
              className={`whitespace-nowrap text-right text-[clamp(0.7rem,4.3vw,0.85rem)] leading-4 tabular-nums ${
                isTotal
                  ? "font-bold text-[#202B40]"
                  : "font-semibold text-[#3B4658]"
              }`}
            >
              <span className="mr-1.5 font-medium">{symbol}</span>
              {amount}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
