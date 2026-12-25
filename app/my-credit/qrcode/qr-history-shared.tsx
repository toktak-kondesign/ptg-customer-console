import { CircleCheck, CircleX, Clock } from "lucide-react";
import { img } from "@/lib/env";
import { QR_COMPANIES } from "@/lib/qrcode-config";
import type { CashQRCodeHistoryRow } from "@/interfaces/qrcode";

export const amountFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const monthFormat = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
  month: "long",
  year: "numeric",
});

const dayFormat = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export const pad2 = (value: number) => String(value).padStart(2, "0");

export function currentMonth() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function isFlagged(value: number | boolean | null): boolean {
  return value === true || Number(value) === 1;
}

export function rowDateKey(row: CashQRCodeHistoryRow): string {
  const isoDate = row.CreateDate2?.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
  if (isoDate) return isoDate;

  const thaiDate = row.CreateDate3?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!thaiDate) return "";
  const year = Number(thaiDate[3]) - (Number(thaiDate[3]) > 2400 ? 543 : 0);
  return `${year}-${pad2(Number(thaiDate[2]))}-${pad2(Number(thaiDate[1]))}`;
}

export function rowSortKey(row: CashQRCodeHistoryRow): string {
  const time = row.CreateTime?.match(/(\d{1,2})\.(\d{2})/);
  const hour = time ? pad2(Number(time[1])) : "00";
  const minute = time?.[2] ?? "00";
  return `${rowDateKey(row)}T${hour}:${minute}`;
}

export function formatDay(key: string): string {
  if (!key) return "ไม่ทราบวันที่";
  return dayFormat.format(new Date(`${key}T12:00:00`));
}

export function formatApproveDate(value: string | null): string {
  const text = value?.trim() ?? "";
  if (!text) return "";

  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (iso) {
    const year = Number(iso[1]) + 543;
    const time = iso[4] ? ` ${iso[4]}:${iso[5]} น.` : "";
    return `${iso[3]}/${iso[2]}/${year}${time}`;
  }

  const thai = text.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2})[:.](\d{2}))?/,
  );
  if (thai) {
    const rawYear = Number(thai[3]);
    const year = rawYear > 2400 ? rawYear : rawYear + 543;
    const time = thai[4] ? ` ${pad2(Number(thai[4]))}:${thai[5]} น.` : "";
    return `${pad2(Number(thai[1]))}/${pad2(Number(thai[2]))}/${year}${time}`;
  }

  return text;
}

export function companyLogo(company: string | null): string {
  const item = QR_COMPANIES.find((entry) => entry.code === company?.trim());
  return item?.logo ?? img("/logo/logo-icon.svg");
}

export function searchableText(row: CashQRCodeHistoryRow): string {
  return [
    row.SearchList,
    row.Company,
    row.CompanyName,
    row.CashRunno,
    row.Ref1,
    row.Ref2,
    row.CreateBy,
    row.CreateName,
    row.CreateDate3,
    row.Amount?.toString(),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function StatusIcon({ row }: { row: CashQRCodeHistoryRow }) {
  const badgeClass =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] border px-2.5 py-1 text-[11px] font-semibold";

  if (isFlagged(row.IsApprove)) {
    return (
      <span
        className={`${badgeClass} border-green-200 bg-green-100 text-green-700`}
      >
        <CircleCheck aria-hidden="true" size={13} strokeWidth={2.5} />
        เติมเงินแล้ว
      </span>
    );
  }
  if (isFlagged(row.IsExpire)) {
    return (
      <span className={`${badgeClass} border-gray-200 bg-red-100 text-red-700`}>
        <CircleX aria-hidden="true" size={13} strokeWidth={2.5} />
        หมดอายุ
      </span>
    );
  }
  return (
    <span
      className={`${badgeClass} border-amber-200 bg-amber-100 text-amber-700`}
    >
      <Clock aria-hidden="true" size={13} strokeWidth={2.5} />
      รอเติมเงิน
    </span>
  );
}
