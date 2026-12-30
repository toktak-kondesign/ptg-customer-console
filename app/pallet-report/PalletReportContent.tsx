"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  History,
  House,
  X,
} from "lucide-react";
import { DatePicker, Popover } from "antd";
import dayjs, { Dayjs } from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import LoadingSpinner from "@/components/LoadingSpinner";
import {
  CUSTOMER_SESSION_CHANGED_EVENT,
  getAuthUser,
  getSessionCustomerId,
} from "@/lib/auth";
import { BASE_PATH, img } from "@/lib/env";

type PalletRow = {
  id: number;
  code: string;
  type: string;
  productDetail: string;
  vehicle: string | null;
  registeredAt: string | null;
  registeredBy: string | null;
  returnAt: string | null;
  returnBy: string | null;
  days: number | null;
  status: string | null;
  raw: Record<string, unknown>;
};

type PalletSummary = {
  TotalPallet: number;
  OneWayPallet: number;
  TwoWayPallet: number;
  SteelPallet: number;
};

type PalletReportResponse = {
  status: string;
  results?: {
    summary?: Record<string, unknown>[];
    details?: Record<string, unknown>[];
  };
  error?: string;
};

type PalletHistoryResponse = {
  status: string;
  results?: Record<string, unknown>[];
  error?: string;
};

dayjs.extend(buddhistEra);
dayjs.locale("th");

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

function formatMonthTitle(value: Dayjs): string {
  return `${value.format("MMMM")} ${value.year() + 543}`;
}

const num = (value: unknown) => Number(value) || 0;
const text = (value: unknown) => String(value ?? "").trim();
const nullableText = (value: unknown) => {
  const s = text(value);
  return s && s !== "-" ? s : null;
};

function toPalletRows(rows: Record<string, unknown>[]): PalletRow[] {
  return rows.map((row, index) => ({
    id: index + 1,
    code: text(row.RfidUUID),
    type:
      text(row.TypePalletType) ||
      text(row.PalletTxtType) ||
      text(row.PalletType),
    productDetail:
      text(row.PartDescription) || text(row.PartNum) || text(row.PalletTxtType),
    vehicle: nullableText(row.CarRegisterOnStore),
    registeredAt: nullableText(row.DateOnStore),
    registeredBy: nullableText(row.UserOnStore),
    returnAt: nullableText(row.DateReturn),
    returnBy: nullableText(row.UserReturn),
    days:
      row.NumDay === null || row.NumDay === undefined ? null : num(row.NumDay),
    status: nullableText(row.TxtStatusPallet),
    raw: row,
  }));
}

const PAGE_SIZE = 10;

function DaysBadge({ days }: { days: number | null }) {
  if (days === null) {
    return (
      <span className="inline-flex min-w-[74px] items-center justify-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-400 shadow-sm">
        - วัน
      </span>
    );
  }

  return (
    <span className="inline-flex min-w-[74px] items-center justify-center rounded-full bg-[#ef334b] px-3 py-1.5 text-xs font-bold text-white shadow-sm shadow-red-200">
      {days} วัน
    </span>
  );
}

const palletIcon = img("/images/pallet_icon.svg");

export default function PalletReportContent() {
  const [mode, setMode] = useState<"store" | "history">("store");
  const [historyMonth, setHistoryMonth] = useState<Dayjs>(() =>
    dayjs().startOf("month"),
  );
  const [pickerYear, setPickerYear] = useState<number>(historyMonth.year());
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [summary, setSummary] = useState<PalletSummary | null>(null);
  const [rows, setRows] = useState<PalletRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<string[] | null>(null);
  const [selectedRow, setSelectedRow] = useState<PalletRow | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let controller: AbortController | undefined;
    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      const custID = getAuthUser()?.custID?.trim() || getSessionCustomerId();
      setSummary(null);
      setRows([]);
      setPage(1);
      setTypeFilter(null);
      setError("");
      setLoading(Boolean(custID));
      if (!custID) return;
      try {
        if (mode === "history") {
          const params = new URLSearchParams({
            custID,
            date: historyMonth.format("YYYY-MM-01"),
          });
          const response = await fetch(
            `${BASE_PATH}/api/customer-info/pallet-history/?${params}`,
            { cache: "no-store", signal },
          );
          const data: PalletHistoryResponse = await response.json();
          if (signal.aborted) return;
          if (!response.ok || data.status !== "success") {
            throw new Error(data.error || "ไม่สามารถโหลดประวัติพาเลทได้");
          }
          setRows(toPalletRows(data.results ?? []));
          return;
        }
        const params = new URLSearchParams({ custID });
        const response = await fetch(
          `${BASE_PATH}/api/customer-info/pallet-report/?${params}`,
          { cache: "no-store", signal },
        );
        const data: PalletReportResponse = await response.json();
        if (signal.aborted) return;
        if (!response.ok || data.status !== "success" || !data.results) {
          throw new Error(data.error || "ไม่สามารถโหลดรายงานพาเลทได้");
        }
        const summaryRow = data.results.summary?.[0] ?? {};
        setSummary({
          TotalPallet: num(summaryRow.TotalPallet),
          OneWayPallet: num(summaryRow.OneWayPallet),
          TwoWayPallet: num(summaryRow.TwoWayPallet),
          SteelPallet: num(summaryRow.SteelPallet),
        });
        setRows(toPalletRows(data.results.details ?? []));
      } catch {
        if (!signal.aborted)
          setError(
            mode === "history"
              ? "ไม่สามารถโหลดประวัติพาเลทได้ กรุณาลองใหม่"
              : "ไม่สามารถโหลดรายงานพาเลทได้ กรุณาลองใหม่",
          );
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    };
    void load();
    const syncCustomer = () => {
      void load();
    };
    window.addEventListener(CUSTOMER_SESSION_CHANGED_EVENT, syncCustomer);
    return () => {
      controller?.abort();
      window.removeEventListener(CUSTOMER_SESSION_CHANGED_EVENT, syncCustomer);
    };
  }, [retry, mode, historyMonth]);

  const exportPdf = async () => {
    const custID = getAuthUser()?.custID?.trim() || getSessionCustomerId();
    if (!custID || exporting) return;
    setExporting(true);
    try {
      const params = new URLSearchParams({ custID, type: mode });
      if (mode === "history") {
        params.set("date", historyMonth.format("YYYY-MM-01"));
      }
      if (typeFilter) {
        const filter = typeFilter.includes("one way")
          ? "one way"
          : typeFilter.includes("two way")
            ? "two way"
            : "steel";
        params.set("filter", filter);
      }
      const response = await fetch(
        `${BASE_PATH}/api/customer-info/pallet-report-pdf/?${params}`,
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download =
        mode === "history"
          ? `pallet-history-${custID}-${historyMonth.format("YYYY-MM")}.pdf`
          : `pallet-report-${custID}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      window.alert("ไม่สามารถส่งออก PDF ได้ กรุณาลองใหม่");
    } finally {
      setExporting(false);
    }
  };

  const summaryCards = useMemo(
    () => [
      {
        label: "ทั้งหมด",
        value: summary?.TotalPallet ?? 0,
        iconClass: "bg-blue-50 text-[#0866E9]",
        valueClass: "text-[#101B45]",
        filterKeys: null as string[] | null,
      },
      {
        label: "พาเลท One Way",
        value: summary?.OneWayPallet ?? 0,
        iconClass: "bg-sky-50 text-sky-500",
        valueClass: "text-[#0866E9]",
        filterKeys: ["one way"],
      },
      {
        label: "พาเลท Two Way",
        value: summary?.TwoWayPallet ?? 0,
        iconClass: "bg-emerald-50 text-emerald-500",
        valueClass: "text-emerald-500",
        filterKeys: ["two way"],
      },
      {
        label: "พาเลท เหล็ก",
        value: summary?.SteelPallet ?? 0,
        iconClass: "bg-orange-50 text-orange-400",
        valueClass: "text-orange-400",
        filterKeys: ["เหล็ก", "steel"],
      },
    ],
    [summary],
  );

  const filteredRows = typeFilter
    ? rows.filter((row) =>
        typeFilter.some((key) => row.type.toLowerCase().includes(key)),
      )
    : rows;

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const rangeStart = filteredRows.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, filteredRows.length);

  const monthPickerContent = (
    <div className="w-64 p-1">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="ปีก่อนหน้า"
          onClick={() => setPickerYear((year) => year - 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-blue-600"
        >
          ‹
        </button>
        <span className="text-sm font-semibold text-gray-800">
          {pickerYear + 543}
        </span>
        <button
          type="button"
          aria-label="ปีถัดไป"
          onClick={() => setPickerYear((year) => year + 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-blue-600"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {THAI_MONTHS_SHORT.map((month, index) => {
          const isSelected =
            index === historyMonth.month() &&
            pickerYear === historyMonth.year();
          return (
            <button
              key={month}
              type="button"
              onClick={() => {
                setHistoryMonth(dayjs().year(pickerYear).month(index).date(1));
                setIsMonthPickerOpen(false);
              }}
              className={[
                "rounded-md px-1 py-2 text-sm font-medium transition",
                isSelected
                  ? "bg-blue-600 text-white"
                  : "text-gray-700 hover:bg-gray-100",
              ].join(" ")}
            >
              {month}
            </button>
          );
        })}
      </div>
      <div className="mt-3 border-t border-gray-200 pt-2">
        <button
          type="button"
          onClick={() => {
            setHistoryMonth(dayjs().startOf("month"));
            setPickerYear(dayjs().year());
            setIsMonthPickerOpen(false);
          }}
          className="w-full rounded-md py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50"
        >
          เดือนปัจจุบัน
        </button>
      </div>
    </div>
  );

  return (
    <main className="relative min-h-[70vh] flex-1 overflow-hidden bg-[#ffffff] px-4 py-6 text-[#101B45] sm:px-8 lg:px-10 lg:py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[310px] bg-[linear-gradient(135deg,#fff%,#fff%,#f7fbff_100%)]"
      >
        <div className="absolute -right-48 -top-40 h-[420px] w-[820px] rotate-[-8deg] rounded-[100%] bg-blue-200/35 blur-sm" />
        <div className="absolute -right-28 top-16 h-56 w-[680px] rotate-[-8deg] rounded-[100%] bg-sky-300/20" />
        <div className="absolute -left-40 top-28 h-56 w-[620px] rounded-[100%] bg-white/45" />
      </div>

      <div className="relative mx-auto w-full max-w-[1360px]">
        <nav
          aria-label="เส้นทางนำทาง"
          className="mb-5 flex flex-wrap items-center gap-2 text-sm"
        >
          <Link href="/" className="text-gray-500 hover:text-gray-700">
            หน้าหลัก
          </Link>
          <span aria-hidden="true" className="text-gray-400">
            |
          </span>
          <span aria-current="page" className="font-medium text-blue-600">
            รายงานพาเลท
          </span>
        </nav>

        <section className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center text-[#0866E9]">
              <Image
                src={img("/images/paller_report.svg")}
                alt=""
                width={80}
                height={80}
              />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#101B45] sm:text-3xl">
                รายงานพาเลท
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                ข้อมูลรายการพาเลท และสถานะการใช้งาน
              </p>
            </div>
          </div>

          <aside
            aria-label="ข้อมูลลูกค้า"
            className={`flex w-full max-w-[70%] items-center justify-end gap-4 rounded-2xl border border-l-transparent border-white/80 bg-gradient-to-r from-transparent via-white/40 to-white/80 px-4 py-3 shadow-[8px_8px_16px_-4px_rgba(30,58,138,0.12)] backdrop-blur ${
              mode === "history" ? "hidden" : ""
            }`}
          >
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:w-[780px]">
              {summaryCards.map((card) => {
                const selected =
                  card.filterKeys === null
                    ? typeFilter === null
                    : typeFilter === card.filterKeys;
                return (
                  <button
                    key={card.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setTypeFilter(card.filterKeys);
                      setPage(1);
                    }}
                    className={`w-full cursor-pointer rounded-2xl border bg-white px-4 py-3 text-left shadow-[4px_4px_12px_-2px_rgba(30,58,138,0.08)] transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0866E9]/40 ${
                      selected
                        ? "border-[#0866E9]/70 ring-1 ring-[#0866E9]/15"
                        : "border-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-auto w-9 items-center justify-center rounded-lg`}
                      >
                        <Image
                          src={palletIcon}
                          alt=""
                          width={32}
                          height={32}
                          className="h-8 w-8 object-contain"
                        />
                      </span>
                      <h2 className="text-xs font-bold text-slate-600 sm:text-sm">
                        {card.label}
                      </h2>
                    </div>
                    <p className="mt-2 text-center">
                      <span
                        className={`text-4xl font-bold leading-[0] tracking-tight ${card.valueClass}`}
                      >
                        {card.value}
                      </span>
                      <span className="ml-1 text-xs font-semibold text-slate-500">
                        พาเลท
                      </span>
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {mode === "history" && (
            <div
              aria-label="เลือกเดือนรายงานประวัติพาเลท"
              className="flex w-full max-w-[70%] items-center justify-end gap-4 rounded-2xl border border-l-transparent border-white/80 bg-gradient-to-r from-transparent via-white/40 to-white/80 px-4 py-3 shadow-[8px_8px_16px_-4px_rgba(30,58,138,0.12)] backdrop-blur "
            >
              <Image
                src="/images/triangleIcon.svg"
                alt="calendar"
                width={72}
                height={72}
              />
              <div className="fit-content mr-2">
                <p className="text-xs font-medium text-slate-500">
                  รายงานประจำเดือน
                </p>
                <DatePicker
                  picker="month"
                  value={historyMonth}
                  onChange={(value: Dayjs | null) => {
                    if (value) setHistoryMonth(value.startOf("month"));
                  }}
                  allowClear={false}
                  variant="borderless"
                  suffixIcon={null}
                  inputReadOnly
                  format={(value) => formatMonthTitle(value)}
                  className="!w-auto !p-0 [&_input]:!w-auto [&_input]:!cursor-pointer [&_input]:!caret-transparent [&_input]:!text-xl [&_input]:!font-bold [&_input]:!text-[#0866E9]"
                />
              </div>
              <div className="inline-flex items-center gap-1.5 mt-2">
                <button
                  type="button"
                  onClick={() =>
                    setHistoryMonth((prev) =>
                      prev.subtract(1, "month").startOf("month"),
                    )
                  }
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
                >
                  ‹
                </button>
                <Popover
                  content={monthPickerContent}
                  trigger="click"
                  open={isMonthPickerOpen}
                  onOpenChange={(open) => {
                    if (open) setPickerYear(historyMonth.year());
                    setIsMonthPickerOpen(open);
                  }}
                  placement="bottom"
                >
                  <button
                    type="button"
                    aria-label="เลือกเดือน"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-400 transition hover:bg-gray-100 hover:text-blue-600"
                  >
                    <span className="block h-2 w-2 rounded-full bg-current" />
                  </button>
                </Popover>
                <button
                  type="button"
                  onClick={() =>
                    setHistoryMonth((prev) =>
                      prev.add(1, "month").startOf("month"),
                    )
                  }
                  aria-label="เดือนถัดไป"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="mt-4 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div
            aria-label="ตัวเลือกรายงานพาเลท"
            className="flex w-fit items-center gap-3"
          >
            <button
              type="button"
              aria-current={mode === "store" ? "page" : undefined}
              onClick={() => setMode("store")}
              className={
                mode === "store"
                  ? "inline-flex items-center gap-2 rounded-lg bg-[#0866E9] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/25"
                  : "inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-500 shadow-sm transition hover:border-blue-200 hover:text-[#0866E9]"
              }
            >
              <House className="h-4 w-4" />
              พาเลทที่ร้าน
            </button>
            <button
              type="button"
              aria-current={mode === "history" ? "page" : undefined}
              onClick={() => setMode("history")}
              className={
                mode === "history"
                  ? "inline-flex items-center gap-2 rounded-lg bg-[#0866E9] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/25"
                  : "inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-500 shadow-sm transition hover:border-blue-200 hover:text-[#0866E9]"
              }
            >
              <History className="h-4 w-4" />
              ประวัติพาเลท
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3 xl:justify-end">
            <button
              type="button"
              onClick={() => void exportPdf()}
              disabled={exporting || loading}
              className="inline-flex items-center gap-2 rounded-lg border border-[#0866E9]/40 bg-white px-5 py-2.5 text-sm font-semibold text-[#0866E9] shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              {exporting ? "กำลังส่งออก…" : "Export PDF"}
            </button>
          </div>
        </section>

        <section
          aria-label="ตารางข้อมูลพาเลท"
          aria-busy={loading}
          className="mt-5 overflow-hidden rounded-2xl border border-blue-50 bg-white shadow-lg shadow-blue-900/10"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] border-collapse text-left">
              <thead>
                <tr className="bg-[#19368f] text-sm font-bold text-[#ffffff]">
                  <th scope="col" className="w-[86px] px-5 py-4">
                    ลำดับที่
                  </th>
                  <th scope="col" className="w-[150px] px-4 py-4">
                    รหัสพาเลท
                  </th>
                  <th scope="col" className="w-[150px] px-4 py-4">
                    ประเภท
                  </th>
                  <th scope="col" className="min-w-[280px] px-4 py-4">
                    รายละเอียดสินค้า
                  </th>
                  <th scope="col" className="w-[150px] px-4 py-4">
                    ทะเบียนรถ
                  </th>
                  <th scope="col" className="w-[205px] px-4 py-4">
                    วันที่ลงพาเลท (User)
                  </th>
                  {mode === "history" && (
                    <th scope="col" className="w-[205px] px-4 py-4">
                      วันที่รับพาเลท (User)
                    </th>
                  )}
                  <th scope="col" className="w-[145px] px-4 py-4 text-center">
                    จำนวนวันที่อยู่
                  </th>
                  {mode === "history" && (
                    <th scope="col" className="w-[145px] px-4 py-4 text-center">
                      สถานะพาเลท
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={mode === "history" ? 9 : 8}
                      className="px-5 py-10 text-center"
                    >
                      <LoadingSpinner
                        label={
                          mode === "history"
                            ? "กำลังโหลดประวัติพาเลท"
                            : "กำลังโหลดรายงานพาเลท"
                        }
                      />
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td
                      colSpan={mode === "history" ? 9 : 8}
                      className="px-5 py-10 text-center"
                    >
                      <p role="alert" className="text-sm text-red-600">
                        {error}
                      </p>
                      <button
                        type="button"
                        onClick={() => setRetry((value) => value + 1)}
                        className="mt-3 rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        ลองใหม่
                      </button>
                    </td>
                  </tr>
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={mode === "history" ? 9 : 8}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      ไม่พบข้อมูลพาเลท
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => (
                    <tr
                      key={`${row.id}-${row.code}`}
                      onClick={() => setSelectedRow(row)}
                      className="cursor-pointer transition-colors hover:bg-blue-50/35"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-500">
                        {row.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="cursor-pointer font-bold text-[#0866E9] hover:underline">
                          {row.code || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-600">
                        {row.type || "-"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#182b5c]">
                        {row.productDetail || "-"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#182b5c]">
                        {row.vehicle ?? "-"}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold leading-5 text-[#182b5c]">
                          {row.registeredAt ?? "-"}
                        </div>
                        <div className="mt-0.5 text-xs leading-4 text-slate-400">
                          โดย: {row.registeredBy ?? "-"}
                        </div>
                      </td>
                      {mode === "history" && (
                        <td className="px-4 py-3.5">
                          <div className="font-semibold leading-5 text-[#182b5c]">
                            {row.returnAt ?? "-"}
                          </div>
                          <div className="mt-0.5 text-xs leading-4 text-slate-400">
                            โดย: {row.returnBy ?? "-"}
                          </div>
                        </td>
                      )}
                      <td className="px-4 py-3.5 text-center">
                        <DaysBadge days={row.days} />
                      </td>
                      {mode === "history" && (
                        <td className="px-4 py-3.5">
                          <div className="font-semibold leading-5 text-[#182b5c]">
                            <span
                              className={`inline-flex min-w-[74px] items-center justify-center rounded-full px-3 py-1.5 text-xs font-bold  shadow-sm shadow-red-200 ${
                                row.status === "Returned"
                                  ? "bg-[#10b981] text-[#ffffff]"
                                  : "bg-[#ffc845] text-[#333333]"
                              }`}
                            >
                              {row.status ?? "-"}
                            </span>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 text-sm text-slate-500 lg:flex-row lg:items-center lg:justify-between">
            <p>
              แสดงข้อมูล {rangeStart}–{rangeEnd} จากทั้งหมด{" "}
              <span className="font-semibold text-[#101B45]">
                {filteredRows.length}
              </span>{" "}
              รายการ
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="หน้าก่อนหน้า"
                disabled={currentPage <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition hover:border-blue-200 hover:text-[#0866E9] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    aria-current={pageNum === currentPage ? "page" : undefined}
                    onClick={() => setPage(pageNum)}
                    className={
                      pageNum === currentPage
                        ? "flex h-9 w-9 items-center justify-center rounded-full bg-[#0866E9] text-sm font-bold text-white shadow-md shadow-blue-500/25"
                        : "flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-slate-500 transition hover:bg-blue-50 hover:text-[#0866E9]"
                    }
                  >
                    {pageNum}
                  </button>
                ),
              )}
              <button
                type="button"
                aria-label="หน้าถัดไป"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setPage((value) => Math.min(totalPages, value + 1))
                }
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition hover:border-blue-200 hover:text-[#0866E9] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="ml-2 inline-flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-500 shadow-sm"
              >
                แสดงต่อหน้า {PAGE_SIZE}
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`รายละเอียดพาเลท ${selectedRow.code}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setSelectedRow(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-blue-100 px-5 py-3.5">
              <h3 className="text-lg font-semibold text-[#12366b]">
                รายละเอียดพาเลท{" "}
                <span className="text-[#0866E9]">{selectedRow.code}</span>
              </h3>
              <button
                type="button"
                aria-label="ปิดหน้าต่าง"
                onClick={() => setSelectedRow(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-[#00abff] to-[#0866E9] px-5 py-4 text-white shadow-md shadow-blue-900/20">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-blue-200">ลูกค้า</p>
                  <p className="truncate text-base font-bold">
                    {nullableText(selectedRow.raw.CustID) ?? "-"}{" "}
                    <span className="font-semibold text-blue-100">
                      {nullableText(selectedRow.raw.Name) ?? ""}
                    </span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-white/15 px-3 py-1 font-semibold">
                      {nullableText(selectedRow.raw.TypePalletType) ??
                        nullableText(selectedRow.raw.PalletType) ??
                        "-"}
                    </span>
                    <span className="rounded-full bg-white/15 px-3 py-1 font-semibold">
                      {nullableText(selectedRow.raw.TxtStatusPallet) ??
                        nullableText(selectedRow.raw.PalletTxtType) ??
                        "-"}
                    </span>
                  </div>
                </div>
                <div className="shrink-0 rounded-xl bg-white/10 px-5 py-2 text-center ring-1 ring-white/25">
                  <p className="text-4xl font-extrabold leading-none tracking-tight">
                    {nullableText(selectedRow.raw.NumDay) ?? "-"}
                  </p>
                  <p className="mt-1 text-xs font-medium text-blue-200">
                    จำนวนวันที่อยู่
                  </p>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                {(
                  [
                    ["รหัสพาเลท (RFID)", selectedRow.raw.RfidUUID, "accent"],
                    [
                      "ทะเบียนรถนำเข้า",
                      selectedRow.raw.CarRegisterOnStore,
                      "accent",
                    ],
                    ["วันที่ลงพาเลท", selectedRow.raw.DateOnStore, "strong"],
                    ["ผู้ลงพาเลท", selectedRow.raw.UserOnStore, "normal"],
                    [
                      "ทะเบียนรถคืน",
                      selectedRow.raw.CarRegisterReturn,
                      "normal",
                    ],
                    ["วันที่คืนพาเลท", selectedRow.raw.DateReturn, "normal"],
                    ["ผู้คืนพาเลท", selectedRow.raw.UserReturn, "normal"],
                    ["เลขที่ใบงาน", selectedRow.raw.JobNumber, "accent"],
                    [
                      "คนขับรถ",
                      selectedRow.raw.DriverCode || selectedRow.raw.DriverName
                        ? `${text(selectedRow.raw.DriverCode)} ${text(selectedRow.raw.DriverName)}`.trim()
                        : null,
                      "normal",
                    ],
                    ["รหัสสินค้า", selectedRow.raw.PartNum, "normal"],
                    [
                      "รายละเอียดสินค้า",
                      selectedRow.raw.PartDescription,
                      "product",
                    ],
                    ["จำนวนสินค้า", selectedRow.raw.QTY, "qty"],
                  ] as Array<[string, unknown, string]>
                ).map(([label, value, tone]) => (
                  <div
                    key={label}
                    className="flex flex-col rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2"
                  >
                    <dt className="text-xs font-medium text-slate-400">
                      {label}
                    </dt>
                    <dd
                      className={
                        tone === "accent"
                          ? "font-bold text-[#0866E9]"
                          : tone === "product"
                            ? "font-bold text-[#101B45]"
                            : tone === "strong"
                              ? "font-semibold text-[#182b5c]"
                              : tone === "qty"
                                ? "font-extrabold"
                                : "font-medium text-slate-600"
                      }
                      style={
                        tone === "qty"
                          ? {
                              fontSize: "3rem",
                              marginLeft: "5rem",
                              marginTop: "-0.5rem",
                              color: "#ffae13",
                            }
                          : undefined
                      }
                    >
                      {nullableText(value) ?? "-"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
