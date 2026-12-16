import Image from "next/image";
import QRCode from "react-qr-code";

interface CreditHeaderProps {
  customerCode: string;
  qrCodeUrl?: string;
}

export default function CreditHeader({
  customerCode,
  qrCodeUrl,
}: CreditHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0 pt-1">
        <h2 className="text-[clamp(1.38rem,6.9vw,1.65rem)] font-bold leading-8 tracking-[-0.02em] text-[#102957]">
          ข้อมูลวงเงินเครดิต
        </h2>
        <p className="mt-1 text-[1.25rem] leading-6 text-[#7D879C]">
          My Credit
        </p>
      </div>

      <figure className="flex w-[70px] shrink-0 flex-col items-center rounded-2xl border border-[#DCE5F0] bg-white p-1.5 shadow-[0_8px_18px_rgba(16,41,87,0.08)]">
        <div
          className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-white p-1"
          aria-label="QR Code สำหรับชำระเงิน"
          role="img"
        >
          {qrCodeUrl ? (
            <Image
              src={qrCodeUrl}
              alt=""
              fill
              sizes="56px"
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
          <span
            aria-hidden="true"
            className="absolute left-1 right-1 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.65)]"
          />
        </div>
        <figcaption className="mt-1 text-[10px] font-medium leading-3 text-[#202B40]">
          ชำระเงิน
        </figcaption>
      </figure>
    </header>
  );
}
