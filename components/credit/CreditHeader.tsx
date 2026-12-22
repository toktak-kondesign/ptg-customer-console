import Image from "next/image";
import QRCode from "react-qr-code";
import type { MyCreditCardVariant } from "./types";

interface CreditHeaderProps {
  customerCode: string;
  qrCodeUrl?: string;
  variant?: MyCreditCardVariant;
  onQrClick?: () => void;
}

export default function CreditHeader({
  customerCode,
  qrCodeUrl,
  variant = "credit",
  onQrClick,
}: CreditHeaderProps) {
  const isCash = variant === "cash";
  const title = isCash ? "ข้อมูลเงินสด" : "ข้อมูลวงเงินเครดิต";
  const subtitle = isCash ? "Credit Limit" : "My Credit";
  const qrCaption = isCash ? "เติมเงิน" : "ชำระเงิน";

  return (
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0 pt-1">
        <h2
          className={`${isCash ? "text-[clamp(1rem,5.2cqw,1.3rem)] leading-2" : "text-[5cqw] leading-[1.2]"} font-bold tracking-[-0.02em] ${isCash ? "text-[#078BC9]" : "text-[#102957]"}`}
        >
          {title}
        </h2>
        <p className={`${isCash ? "mt-0 text-[1rem] leading-2" : "mt-0.5 text-[4.3cqw] leading-6"} text-[#7D879C]`}>{subtitle}</p>
      </div>

      <figure
        role={onQrClick ? "button" : undefined}
        tabIndex={onQrClick ? 0 : undefined}
        onClick={onQrClick}
        onKeyDown={(event) => {
          if (onQrClick && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            onQrClick();
          }
        }}
        className={`flex ${isCash ? "w-[60px]" : "w-[16cqw]"} shrink-0 flex-col items-center rounded-xl border border-[#DCE5F0] bg-white p-1 shadow-[0_8px_18px_rgba(16,41,87,0.08)] ${onQrClick ? "cursor-pointer transition hover:-translate-y-0.5 hover:border-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500" : ""}`}
      >
        <div
          className={`relative flex ${isCash ? "h-8 w-8 rounded-xl" : "h-[10cqw] w-[10cqw]"} items-center justify-center overflow-hidden bg-white p-1`}
          aria-label={`QR Code สำหรับ${qrCaption}`}
          role="img"
        >
          {qrCodeUrl ? (
            <Image
              src={qrCodeUrl}
              alt=""
              fill
              sizes="52px"
              className="object-contain p-1"
            />
          ) : (
            <QRCode
              value={`PTG-PAYMENT:${customerCode}`}
              size={52}
              bgColor="#FFFFFF"
              fgColor="#102957"
              style={{ height: "auto", maxWidth: "100%", width: "100%" }}
            />
          )}
          {isCash ? (
            <span
              aria-hidden="true"
              className="absolute flex h-5 w-5 items-center justify-center rounded-full bg-[#78C000] text-[15px] font-bold leading-none text-white"
            >
              $
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="absolute left-1 right-1 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.65)]"
            />
          )}
        </div>
        <figcaption className={`mt-1 ${isCash ? "text-[10px] leading-3" : "text-[2.8cqw] leading-5"} font-medium text-[#202B40]`}>
          {qrCaption}
        </figcaption>
      </figure>
    </header>
  );
}
