"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ConfigProvider, Modal } from "antd";
import {
  ChevronLeft,
  ChevronRight,
  QrCode,
  Search,
  X,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { getCashQRCodeHistory } from "@/services/customer/qrcode";
import type { CashQRCodeHistoryRow } from "@/interfaces/qrcode";
import ThaiQrResult from "./ThaiQrResult";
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
} from "./qr-history-shared";

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

const antdFontTheme = {
  token: { fontFamily: "inherit" },
};

export default function QrHistoryModal({
  open,
  onClose,
  custID,
  custName,
}: {
  open: boolean;
  onClose: () => void;
  custID: string;
  custName: string;
}) {
  const [month, setMonth] = useState(currentMonth);
  const [rows, setRows] = useState<CashQRCodeHistoryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedRunno, setSelectedRunno] = useState<string | null>(null);

  const selectDate = `${month.year}-${pad2(month.month + 1)}-01`;

  useEffect(() => {
    if (!open || !custID) return;
    const controller = new AbortController();
    setSelectedRunno(null);
    setLoading(true);
    setLoadError("");
    (async () => {
      try {
        const results = await getCashQRCodeHistory(custID, selectDate, controller.signal);
        if (!controller.signal.aborted) setRows(results);
      } catch (error) {
        if (!controller.signal.aborted) {
          setRows([]);
          setLoadError(errorMessage(error, "ไม่สามารถโหลดประวัติการสร้าง QR Code ได้"));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [open, custID, selectDate]);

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

  const handleClose = () => {
    setSelectedRunno(null);
    setSearch("");
    onClose();
  };

  return (
    <ConfigProvider theme={antdFontTheme}>
      <Modal
        open={open}
      onCancel={handleClose}
      footer={null}
      centered
      width={640}
      closable={false}
      styles={{ container: { padding: 0, overflow: "hidden" } }}
    >
      {/* header */}
      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#16224E] to-[#2A3F7A] px-5 py-4">
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-white">
            ประวัติการสร้าง QR Code
          </p>
          <p className="text-xs text-blue-200">
            {loading ? "กำลังโหลด…" : `${filteredRows.length} รายการ`}
          </p>
        </div>
        <button
          type="button"
          aria-label="ปิดหน้าต่าง"
          onClick={handleClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X aria-hidden="true" size={20} />
        </button>
      </div>

      {selectedRow ? (
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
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
            custName={custName}
            amount={Number(selectedRow.Amount ?? 0)}
            onBack={() => setSelectedRunno(null)}
            expired={isFlagged(selectedRow.IsExpire)}
            approval={
              isFlagged(selectedRow.IsApprove)
                ? {
                    text: selectedRow.TextApprove?.trim() || "เติมเงินแล้ว",
                    date: formatApproveDate(selectedRow.ApproveDate),
                  }
                : undefined
            }
          />
        </div>
      ) : (
        <>
          {/* month navigation + search */}
          <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-3 sm:flex-row sm:items-center">
            <div className="flex shrink-0 items-center justify-center gap-1">
              <button
                type="button"
                aria-label="เดือนก่อนหน้า"
                onClick={() => moveMonth(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-sky-50 hover:text-[#1E7BE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <ChevronLeft aria-hidden="true" size={22} />
              </button>
              <span className="min-w-[130px] text-center text-sm font-semibold text-[#102957]">
                {monthLabel}
              </span>
              <button
                type="button"
                aria-label="เดือนถัดไป"
                disabled={!canGoNext}
                onClick={() => moveMonth(1)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-sky-50 hover:text-[#1E7BE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500"
              >
                <ChevronRight aria-hidden="true" size={22} />
              </button>
            </div>
            <label className="relative block flex-1">
              <span className="sr-only">ค้นหาประวัติการสร้าง QR Code</span>
              <Search
                aria-hidden="true"
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ค้นหา..."
                className="h-10 w-full rounded-full border border-gray-200 bg-white pl-10 pr-4 text-sm text-[#102957] outline-none transition placeholder:text-gray-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              />
            </label>
          </div>

          {/* list */}
          <div className="max-h-[55vh] min-h-[220px] overflow-y-auto px-5 py-3">
            {loading ? (
              <div className="py-12 text-center">
                <LoadingSpinner label="กำลังโหลดประวัติการสร้าง QR Code" />
              </div>
            ) : loadError ? (
              <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                {loadError}
              </p>
            ) : groups.length === 0 ? (
              <div className="px-4 py-12 text-center text-gray-500">
                <QrCode aria-hidden="true" size={40} className="mx-auto text-gray-300" />
                <p className="mt-3 text-sm font-medium">
                  {search.trim() ? "ไม่พบรายการที่ค้นหา" : "ไม่มีรายการสร้าง QR Code ในเดือนนี้"}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {groups.map(([dateKey, items]) => (
                  <section key={dateKey || "unknown"}>
                    <h2 className="mb-1.5 text-sm font-bold text-[#102957]">
                      {formatDay(dateKey)}
                    </h2>
                    <div className="divide-y divide-gray-100">
                      {items.map((row) => (
                        <button
                          key={row.CashRunno ?? `${row.Ref2}-${row.CreateTime}`}
                          type="button"
                          onClick={() => row.CashRunno && setSelectedRunno(row.CashRunno)}
                          className="group flex w-full items-center gap-3 px-1 py-3 text-left transition hover:bg-[#F4F9FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white p-1">
                            <Image
                              src={companyLogo(row.Company)}
                              alt=""
                              width={36}
                              height={36}
                              className="max-h-9 w-auto object-contain"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-gray-700">
                              รหัสอ้างอิง : {row.Ref2 || row.CashRunno || "-"}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-gray-500">
                              โดย {row.CreateName || row.CreateBy || "-"}
                              {row.CreateTime ? ` เวลา ${row.CreateTime}` : ""}
                            </span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-1">
                            <span className="text-sm font-bold text-[#102957]">
                              {amountFormat.format(Number(row.Amount ?? 0))} บาท
                            </span>
                            <StatusIcon row={row} />
                          </span>
                          <ChevronRight
                            aria-hidden="true"
                            size={18}
                            className="shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-[#1E7BE5]"
                          />
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        </>
      )}
      </Modal>
    </ConfigProvider>
  );
}
