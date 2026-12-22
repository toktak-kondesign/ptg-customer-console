import Image from "next/image";
import { Clock3 } from "lucide-react";
import { img } from "@/lib/env";
import type { MyCreditCardVariant } from "./types";
import { formatThaiCreditDateTime } from "./credit-utils";

interface CreditFooterProps {
  updatedAt: string;
  logoUrl?: string;
  variant?: MyCreditCardVariant;
}

export default function CreditFooter({ updatedAt, logoUrl, variant = "credit" }: CreditFooterProps) {
  return (
    <footer className={`relative overflow-hidden ${variant === "cash" ? "mt-5 px-5 pb-4 pt-9 sm:px-6" : "mt-0 px-[6.7cqw] pb-[4cqw] pt-[9.5cqw]"}`}>
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src={img("/images/my-credit/background_wave.jpg")}
          alt=""
          fill
          sizes="430px"
          className="object-cover object-bottom opacity-[0.08]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white via-white/70 to-[#DDF4FF]/85" />
        <div className="absolute bottom-[-76px] left-[-18%] h-32 w-[136%] rounded-[100%] border-t border-[#53C5F5]/30 bg-[#53C5F5]/15" />
        <div className="absolute bottom-[-92px] left-[-10%] h-36 w-[120%] rounded-[100%] bg-[#078BC9]/10 blur-[1px]" />
      </div>

      <div className="relative z-10 flex items-end justify-between gap-4">
        <time
          dateTime={updatedAt}
          className="flex min-w-0 items-center gap-1.5 text-[0.82rem] leading-5 text-[#667085]"
        >
          <Clock3 aria-hidden="true" size={15} className="shrink-0" />
          <span className="truncate">{formatThaiCreditDateTime(updatedAt)}</span>
        </time>

        <Image
          src={logoUrl ?? img("/logo/logo.svg")}
          alt="PTG"
          width={98}
          height={24}
          className={`${variant === "cash" ? "h-6" : "h-[7cqw]"} w-auto shrink-0 object-contain`}
        />
      </div>
    </footer>
  );
}
