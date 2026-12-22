import { img } from "@/lib/env";

// ชื่อบริษัทอ้างอิงจากซอร์สเดิม (CRM/GenerateQRCode) — ภาพอ้างอิงสะกดต่างกัน
// ("เอกพรานเสปอร์ต", "โปรโมชเปียน") ต้องยืนยันชื่อก่อนใช้งานจริง
export const QR_COMPANIES = [
  {
    code: "PTG",
    name: "บริษัท ผาทองทุ่งสง จำกัด",
    label: "ผาทองทุ่งสง",
    taxId: "0805552000822",
    logo: img("/images/logo_company/logo_PTG_active.png"),
  },
  {
    code: "PTG24",
    name: "บริษัท ผาทอง24 จำกัด",
    label: "ผาทอง 24",
    taxId: "0805550000248",
    logo: img("/images/logo_company/logo_PTG24_active.png"),
  },
  {
    code: "AKET",
    name: "บริษัท เอกทรานสปอร์ต 2016 จำกัด",
    label: "เอกทรานสปอร์ต",
    taxId: "0805559001077",
    logo: img("/images/logo_company/logo_ake_active.png"),
  },
  {
    code: "MONO",
    name: "บริษัท โมโนเซเปียน จำกัด",
    label: "โมโนเซเปียน",
    taxId: "0805562002798",
    logo: img("/images/logo_company/logo_mono_active.png"),
  },
] as const;

export type QrCompany = (typeof QR_COMPANIES)[number];

export const QR_TYPES = [
  { code: "905", label: "Thai QR Code", logo: img("/images/Thai_QR_Logo.svg") },
  { code: "904", label: "BOT", logo: null },
] as const;

export const QR_PURPOSES = [
  { code: "905", label: "ชำระค่าสินค้าและบริการ", saleType: "2" },
  { code: "904", label: "เติมเงินเข้าระบบ", saleType: "4" },
] as const;
