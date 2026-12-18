import Image from "next/image";
import { img } from "@/lib/env";

export default function LoadingSpinner({
  label = "กำลังโหลดข้อมูล",
  size = 100,
}: {
  label?: string;
  size?: number;
}) {
  return (
    <span role="status" className="inline-flex items-center justify-center align-middle" style={{ width: size === 100 ? "100%" : size }}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="spinner-container inline-block shrink-0" style={{ width: size, height: size }}>
        <span className="spinner block" style={{ width: size, height: size, borderWidth: size * 0.08 }} />
        <Image src={img("/logo/logo.svg")} alt="" width={60} height={15} className="spinner-logo" style={{ width: size * 0.6 }} />
      </span>
    </span>
  );
}
