"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  QrCode,
  Search,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import {
  decryptUrl,
  findSaleType,
  getCashQRCodeHistory,
} from "@/services/customer/qrcode";
import type {
  CashQRCodeHistoryRow,
  SaleTypeInfo,
} from "@/interfaces/qrcode";
import { getStaffViewedCustomerId } from "@/services/approve-link";
import ThaiQrResult from "../ThaiQrResult";
import {
  amountFormat,
  companyLogo,
  currentMonth,
  formatApproveDate,
  formatDay,
  isFlagged,
  monthFormat,
  pad2,
  rowDateKey,
  rowSortKey,
  searchableText,
  StatusIcon,
} from "../qr-history-shared";

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

export default function QrHistoryContent() {
  const x = useSearchParams().get("X") ?? "";
  const [custID, setCustID] = useState("");
  const [info, setInfo] = useState<SaleTypeInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [month, setMonth] = useState(currentMonth);
  const [rows, setRows] = useState<CashQRCodeHistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedRunno, setSelectedRunno] = useState<string | null>(null);

  useEffect(() => {
    if (!x) {
      setLoadError("ไม่สามารถดึงข้อมูลได้");
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [, id = ""] = await decryptUrl(x);
        const customerId = getStaffViewedCustomerId() || id.trim();
        if (!customerId) throw new Error("รหัสลูกค้า มีค่าว่าง");
        const saleInfo = await findSaleType(customerId);
        if (cancelled) return;
        setCustID(customerId);
        setInfo(saleInfo);
      } catch (error) {
        if (!cancelled) setLoadError(errorMessage(error, "ไม่สามารถดึงข้อมูลได้"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [x]);

  const selectDate = `${month.year}-${pad2(month.month + 1)}-01`;

  useEffect(() => {
    if (!custID) return;
    const controller = new AbortController();
    setSelectedRunno(null);
    setHistoryLoading(true);
    setHistoryError("");
    (async () => {
      try {
        const results = await getCashQRCodeHistory(custID, selectDate, controller.signal);
        if (!controller.signal.aborted) setRows(results);
      } catch (error) {
        if (!controller.signal.aborted) {
          setRows([]);
          setHistoryError(errorMessage(error, "ไม่สามารถโหลดประวัติการสร้าง QR Code ได้"));
        }
      } finally {
        if (!controller.signal.aborted) setHistoryLoading(false);
      }
    })();
    return () => controller.abort();
  }, [custID, selectDate]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows
      .filter((row) => !query || searchableText(row).includes(query))
      .sort(
        (a, b) =>
          rowSortKey(b).localeCompare(rowSortKey(a)) ||
          (b.CashRunno ?? "").localeCompare(a.CashRunno ?? ""),
      );
  }, [rows, search]);

  const groups = useMemo(() => {
    const grouped = new Map<string, CashQRCodeHistoryRow[]>();
    for (const row of filteredRows) {
      const key = rowDateKey(row);
      grouped.set(key, [...(grouped.get(key) ?? []), row]);
    }
    return [...grouped.entries()];
  }, [filteredRows]);

  const selectedRow = selectedRunno
    ? rows.find((row) => row.CashRunno === selectedRunno) ?? null
    : null;

  const now = currentMonth();
  const canGoNext =
    month.year < now.year || (month.year === now.year && month.month < now.month);
  const monthLabel = monthFormat.format(new Date(month.year, month.month, 1));

  const moveMonth = (direction: -1 | 1) => {
    setMonth((value) => {
      const next = new Date(value.year, value.month + direction, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  if (loading) {
    return (
      <div className="py-10 text-center">
        <LoadingSpinner label="กำลังโหลดข้อมูลลูกค้า" />
      </div>
    );
  }

  if (loadError || !info) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
        {loadError || "ไม่สามารถดึงข้อมูลได้"}
      </p>
    );
  }

  if (selectedRow) {
    const approved = isFlagged(selectedRow.IsApprove);
    return (
      <ThaiQrResult
        result={{
          qrCode: selectedRow.QRCode ?? "",
          createDate: selectedRow.CreateDate3 ?? "",
          headQRCode: selectedRow.HeadQRCode ?? "",
          remarkQRCode: selectedRow.RemarkQRCode ?? "",
          typeQRCode: selectedRow.TypeQRCode ?? "",
        }}
        companyName={selectedRow.CompanyName ?? "-"}
        custID={custID}
        custName={info.custName}
        amount={Number(selectedRow.Amount ?? 0)}
        onBack={() => setSelectedRunno(null)}
        expired={isFlagged(selectedRow.IsExpire)}
        approval={
          approved
            ? {
                text: selectedRow.TextApprove?.trim() || "เติมเงินแล้ว",
                date: formatApproveDate(selectedRow.ApproveDate),
              }
            : undefined
        }
      />
    );
  }

  return (
    <section className="pb-6">
      <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            aria-label="เดือนก่อนหน้า"
            onClick={() => moveMonth(-1)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-sky-50 hover:text-[#1E7BE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <ChevronLeft aria-hidden="true" size={30} />
          </button>
          <div className="min-w-0 text-center">
            <p className="text-sm text-gray-500">ประจำเดือน</p>
            <p className="truncate text-xl font-bold text-[#102957] sm:text-2xl">
              {monthLabel}
            </p>
          </div>
          <button
            type="button"
            aria-label="เดือนถัดไป"
            disabled={!canGoNext}
            onClick={() => moveMonth(1)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-sky-50 hover:text-[#1E7BE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500"
          >
            <ChevronRight aria-hidden="true" size={30} />
          </button>
        </div>
      </div>

      <label className="relative mt-4 block">
        <span className="sr-only">ค้นหาประวัติการสร้าง QR Code</span>
        <Search
          aria-hidden="true"
          size={20}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="search..."
          className="h-12 w-full rounded-full border border-gray-200 bg-white pl-11 pr-4 text-sm text-[#102957] shadow-sm outline-none transition placeholder:text-gray-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      {historyLoading ? (
        <div className="py-12 text-center">
          <LoadingSpinner label="กำลังโหลดประวัติการสร้าง QR Code" />
        </div>
      ) : historyError ? (
        <p role="alert" className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          {historyError}
        </p>
      ) : groups.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-12 text-center text-gray-500">
          <QrCode aria-hidden="true" size={42} className="mx-auto text-gray-300" />
          <p className="mt-3 font-medium">
            {search.trim() ? "ไม่พบรายการที่ค้นหา" : "ไม่มีรายการสร้าง QR Code ในเดือนนี้"}
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          {groups.map(([dateKey, items]) => (
            <section key={dateKey || "unknown"}>
              <h2 className="mb-3 text-lg font-bold text-[#102957]">
                {formatDay(dateKey)}
              </h2>
              <div className="space-y-3">
                {items.map((row) => (
                  <button
                    key={row.CashRunno ?? `${row.Ref2}-${row.CreateTime}`}
                    type="button"
                    onClick={() => row.CashRunno && setSelectedRunno(row.CashRunno)}
                    className="group flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:gap-4"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white p-1.5">
                      <Image
                        src={companyLogo(row.Company)}
                        alt=""
                        width={44}
                        height={44}
                        className="max-h-11 w-auto object-contain"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-700 sm:text-base">
                        รหัสอ้างอิง : {row.Ref2 || row.CashRunno || "-"}
                      </span>
                      <span className="mt-0.5 block text-lg font-bold text-[#102957] sm:text-xl">
                        จำนวน {amountFormat.format(Number(row.Amount ?? 0))} บาท
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-gray-500">
                        โดย {row.CreateName || row.CreateBy || "-"}
                        {row.CreateTime ? ` เวลา ${row.CreateTime}` : ""}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 sm:gap-2">
                      <StatusIcon row={row} />
                      <ChevronRight
                        aria-hidden="true"
                        size={22}
                        className="text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-[#1E7BE5]"
                      />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
