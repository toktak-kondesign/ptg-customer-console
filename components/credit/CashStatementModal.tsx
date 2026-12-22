"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { BASE_PATH } from "@/lib/env";

type CashMovement = {
  TranDate: string;
  TranType: string;
  TranChannel: string | null;
  TranNo: string | null;
  refMoney: string | null;
  Amount: number;
  RunningTotal: number;
};

const monthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
const monthLabel = (date: Date) =>
  date.toLocaleDateString("th-TH", { month: "long", year: "numeric" });

const money = (value: number) =>
  value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface CashStatementModalProps {
  customerCode: string;
  companyName: string;
  company: string;
  onClose: () => void;
}

export default function CashStatementModal({ customerCode, companyName, company, onClose }: CashStatementModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [currentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [monthOffset, setMonthOffset] = useState(0);
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [updatedAt, setUpdatedAt] = useState("");
  const selectedMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + monthOffset, 1);
  const selectedKey = monthKey(selectedMonth);
  const lastBullet = Math.min(0, monthOffset + 1);
  const bulletOffsets = [lastBullet - 2, lastBullet - 1, lastBullet];
  const opening = Number(movements.find((row) => row.TranType === "CF")?.Amount ?? 0);
  const receivedRows = movements.filter((row) => row.TranType === "RECEIVE");
  const paidRows = movements.filter((row) => row.TranType === "USE");
  const received = receivedRows.reduce((total, row) => total + Math.abs(Number(row.Amount)), 0);
  const paid = paidRows.reduce((total, row) => total + Math.abs(Number(row.Amount)), 0);
  const balance = Number(movements.at(-1)?.RunningTotal ?? 0);
  const statement = {
    month: monthLabel(selectedMonth),
    updatedAt,
    opening,
    rows: movements.map((row) => ({
      date: row.TranDate.slice(0, 10).split("-").reverse().join("/"),
      description: [row.TranChannel?.trim() || (row.TranType === "CF" ? "ยอดยกมา" : row.TranType === "RECEIVE" ? "รับเงิน" : "จ่ายออก"), row.TranNo?.trim(), row.refMoney ? `อ้างอิง ${String(row.refMoney).trim()}` : ""].filter(Boolean).join(" · "),
      received: row.TranType === "RECEIVE" ? Math.abs(Number(row.Amount)) : 0,
      paid: row.TranType === "USE" ? Math.abs(Number(row.Amount)) : 0,
      balance: Number(row.RunningTotal),
    })),
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setMovements([]);
    setUpdatedAt("");
    (async () => {
      try {
        const params = new URLSearchParams({ custID: customerCode, company, monthDate: selectedKey });
        const response = await fetch(`${BASE_PATH}/api/customer-info/cash-movement/?${params}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok || data.status !== "success" || !Array.isArray(data.results)) throw new Error("load failed");
        if (!controller.signal.aborted) {
          setMovements(data.results);
          setUpdatedAt(new Date().toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }));
        }
      } catch {
        if (!controller.signal.aborted) setError("ไม่สามารถโหลดรายการเงินสดได้ กรุณาลองใหม่");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [customerCode, company, selectedKey, retry]);
  const summary = [
    { label: "ยอดยกมา", amount: statement.opening },
    { label: `รวมรับเข้า ${receivedRows.length} รายการ`, amount: received },
    { label: `รวมจ่ายออก ${paidRows.length} รายการ`, amount: paid },
    { label: "ยอดคงเหลือที่ใช้ได้", amount: balance },
  ];

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cash-statement-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-5xl overflow-y-auto rounded-xl bg-white p-0 text-[#202B40] shadow-2xl backdrop:bg-black/45"
    >
      <div className="px-5 pb-8 pt-5 sm:px-9">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="cash-statement-title" className="text-lg font-semibold text-black sm:text-xl">รายการรายละเอียดบัญชี</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="ปิดรายการรายละเอียดบัญชี" className="rounded-full border-2 border-gray-400 p-0.5 text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-sky-500">
            <X size={24} aria-hidden="true" />
          </button>
        </header>

        <div className="mt-6 grid gap-6 md:grid-cols-[0.85fr_1.15fr] md:gap-12">
          <section aria-label="ข้อมูลเดือน">
            <h3 className="text-xl font-semibold">ข้อมูลเดือน</h3>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-2xl font-medium text-sky-500">{statement.month}</p>
              <nav aria-label="เลือกเดือนรายการเงินสด" className="flex items-center gap-1.5">
                <button type="button" aria-label="เดือนก่อนหน้า" onClick={() => setMonthOffset((offset) => offset - 1)} className="rounded-lg border border-gray-200 p-2 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-30">
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-2 py-1">
                  {bulletOffsets.map((offset) => (
                    <button key={offset} type="button" aria-label={`ดูข้อมูล${monthLabel(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset, 1))}`} aria-pressed={offset === monthOffset} onClick={() => setMonthOffset(offset)} className="flex h-7 w-5 items-center justify-center rounded focus-visible:outline-2 focus-visible:outline-sky-500">
                      <span className={`h-2 w-2 rounded-full ${offset === monthOffset ? "bg-[#245F8E]" : "bg-gray-300"}`} />
                    </button>
                  ))}
                </div>
                <button type="button" aria-label="เดือนถัดไป" disabled={monthOffset === 0} onClick={() => setMonthOffset((offset) => Math.min(0, offset + 1))} className="rounded-lg border border-gray-200 p-2 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-30">
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </nav>
            </div>
            {updatedAt && <p className="mt-2 text-sm text-gray-400">ข้อมูล ณ {statement.updatedAt}</p>}
            <p className="mt-5 text-xl font-semibold break-words">{customerCode}</p>
            <p className="mt-1 break-words">วงเงินสด : {companyName}</p>
          </section>

          {!loading && !error && movements.length > 0 && <section aria-label="สรุปบัญชี">
            <h3 className="mb-2 text-xl font-semibold">สรุปบัญชี</h3>
            <dl className="divide-y divide-gray-200 overflow-hidden rounded-md border border-gray-300">
              {summary.map((item) => (
                <div key={item.label} className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm sm:text-base">
                  <dt>{item.label}</dt>
                  <dd className="shrink-0 tabular-nums"><span className="font-semibold">{money(item.amount)}</span> บาท</dd>
                </div>
              ))}
            </dl>
          </section>}
        </div>

        {loading ? (
          <div className="py-10"><LoadingSpinner size={100} label="กำลังโหลดรายการเงินสดประจำเดือน" /></div>
        ) : error ? (
          <div role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
            <button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 rounded border border-red-300 px-3 py-1 hover:bg-red-100">ลองใหม่</button>
          </div>
        ) : !movements.length ? (
          <p role="status" className="py-10 text-center text-gray-500">ไม่พบรายการเงินสดในเดือนนี้</p>
        ) : <div className="mt-5 overflow-x-auto rounded-md border border-gray-300">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm sm:text-base">
            <caption className="sr-only">รายการเงินสด {statement.month}</caption>
            <thead className="bg-[#245F8E] text-white">
              <tr>
                <th scope="col" className="px-5 py-2.5">วันที่</th>
                <th scope="col" className="px-5 py-2.5">รายการ/รายละเอียด</th>
                <th scope="col" className="px-5 py-2.5 text-right">ยอดรับเข้า</th>
                <th scope="col" className="px-5 py-2.5 text-right">ยอดจ่ายออก</th>
                <th scope="col" className="px-5 py-2.5 text-right">ยอดคงเหลือ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {statement.rows.map((row, index) => (
                <tr key={`${row.date}-${index}`}>
                  <td className="whitespace-nowrap px-5 py-3">{row.date}</td>
                  <td className="px-5 py-3 font-medium">{row.description}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{row.received ? money(row.received) : ""}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{row.paid ? money(row.paid) : ""}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{money(row.balance)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#245F8E] font-semibold text-white">
              <tr>
                <td className="px-5 py-2.5" />
                <th scope="row" className="px-5 py-2.5">รวมทั้งหมด</th>
                <td className="px-5 py-2.5 text-right tabular-nums">{received ? money(received) : ""}</td>
                <td className="px-5 py-2.5 text-right tabular-nums">{paid ? money(paid) : ""}</td>
                <td className="px-5 py-2.5 text-right tabular-nums">{money(balance)}</td>
              </tr>
            </tfoot>
          </table>
        </div>}
      </div>
    </dialog>
  );
}
