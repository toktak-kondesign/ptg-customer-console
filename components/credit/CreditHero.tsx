import Image from "next/image";
import { img } from "@/lib/env";
import type { MyCreditCardVariant } from "./types";

interface CreditHeroProps {
  heroImageUrl?: string;
  variant?: MyCreditCardVariant;
}

export default function CreditHero({
  heroImageUrl,
  variant = "credit",
}: CreditHeroProps) {
  const title = variant === "cash" ? "Credit Limit" : "My Credit";

  return (
    <section
      aria-label={title}
      className={`relative mt-1 ${variant === "cash" ? "h-[80px]" : "h-[21.5cqw]"} overflow-hidden rounded-[10px] border border-[#CDE9F8] bg-gradient-to-r from-[#DDF4FF] via-[#C8EEFF] to-[#F0FBFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]`}
    >
      <div
        aria-hidden="true"
        className="absolute -left-8 -top-10 h-28 w-28 rounded-full bg-[#53C5F5]/25 blur-xl"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[-54px] right-[-30px] h-32 w-32 rounded-full border-[14px] border-[#53C5F5]/20"
      />

      <div className="absolute inset-y-0 left-0 w-[58%] sm:w-[64%]">
        <Image
          src={heroImageUrl ?? img("/images/my-credit/credit_banner.jpg")}
          alt="ภาพประกอบบัตรเครดิต"
          fill
          sizes="(max-width: 430px) 260px, 275px"
          className="object-cover object-[42%_45%] opacity-90 brightness-[1.25] contrast-[0.95] saturate-[1.12] [mask-image:linear-gradient(90deg,#000_0%,#000_58%,transparent_100%)]"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-white/5 via-[#CDEFFF]/35 to-[#F0FBFF]"
      />

      <div className="relative z-10 flex h-full items-center justify-end pr-6 sm:pr-7">
        <span
          className={`${variant === "cash" ? "text-[clamp(1.25rem,6.5vw,1.72rem)]" : "text-[7.5cqw]"} leading-none tracking-[-0.025em] drop-shadow-[0_1px_0_rgba(255,255,255,0.8)] ${variant === "cash" ? "font-medium text-[#3B4658]" : "font-bold text-[#102957]"}`}
        >
          {title}
        </span>
      </div>
    </section>
  );
}
