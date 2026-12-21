import type { MyCreditCardVariant } from "./types";

interface CustomerInfoProps {
  customerCode: string;
  customerName?: string;
  creditType: string;
  creditLevel: string;
  variant?: MyCreditCardVariant;
}

export default function CustomerInfo({
  customerCode,
  customerName,
  creditType,
  creditLevel,
  variant = "credit",
}: CustomerInfoProps) {
  if (variant === "cash") {
    return (
      <section
        aria-label="ชื่อลูกค้า"
        className="mt-4 border-b border-[#DCE5F0] px-1 pb-4 text-center"
      >
        <p className="break-words text-[clamp(1rem,4.6vw,1rem)] font-medium leading-6 text-[#C0C7D1]">
          {customerName || creditType}
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="ข้อมูลลูกค้าและประเภทวงเงิน"
      className="mt-[4.5cqw] space-y-[2.5cqw] px-1"
    >
      <dl className="grid min-w-0 grid-cols-[32%_minmax(0,1fr)] items-baseline gap-x-3">
        <dt className="text-[4.2cqw] leading-6 text-[#7D879C]">รหัสลูกค้า</dt>
        <dd className="break-words text-[5cqw] font-bold leading-7 tracking-[0.015em] text-[#202B40]">
          {customerCode}
        </dd>
      </dl>

      <dl className="grid min-w-0 grid-cols-[32%_minmax(0,1fr)] items-baseline gap-x-3 border-t border-[#DCE5F0] pt-[2.5cqw]">
        <dt className="text-[4.2cqw] leading-6 text-[#7D879C]">
          วงเงินเครดิต
        </dt>
        <dd className="min-w-0 break-words text-[3.8cqw] font-medium leading-6 text-[#202B40]">
          {creditType}
          <span className="mt-0.5 block text-[3.3cqw] font-normal leading-5 text-[#7D879C]">
            {creditLevel}
          </span>
        </dd>
      </dl>
    </section>
  );
}
