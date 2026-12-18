"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

type StatementRow = {
  date: string;
  description: string;
  received: number;
  paid: number;
  balance: number;
};

type MonthlyStatement = {
  month: string;
  updatedAt: string;
  opening: number;
  rows: StatementRow[];
};

const mockStatements: MonthlyStatement[] = [
  {
    month: "ตุลาคม 2569",
    updatedAt: "31 ต.ค. 2569 14:01 น.",
    opening: 0,
    rows: [
      { date: "01/10/2026", description: "ยอดยกมา", received: 0, paid: 0, balance: 0 },
      { date: "05/10/2026", description: "รับชำระเงินสด (ตัวอย่าง)", received: 15000, paid: 0, balance: 15000 },
      { date: "20/10/2026", description: "ชำระค่าสินค้า (ตัวอย่าง)", received: 0, paid: 10000, balance: 5000 },
    ],
  },
  {
    month: "พฤศจิกายน 2569",
    updatedAt: "30 พ.ย. 2569 14:01 น.",
    opening: 5000,
    rows: [
      { date: "01/11/2026", description: "ยอดยกมา", received: 0, paid: 0, balance: 5000 },
      { date: "15/11/2026", description: "ชำระค่าสินค้า (ตัวอย่าง)", received: 0, paid: 5000, balance: 0 },
    ],
  },
  {
    month: "ธันวาคม 2569",
    updatedAt: "18 ธ.ค. 2569 14:01 น.",
    opening: 0,
    rows: [
      { date: "01/12/2026", description: "ยอดยกมา", received: 0, paid: 0, balance: 0 },
    ],
  },
];

const money = (value: number) =>
  value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface CashStatementModalProps {
  customerCode: string;
  companyName: string;
  onClose: () => void;
}

export default function CashStatementModal({ customerCode, companyName, onClose }: CashStatementModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [monthIndex, setMonthIndex] = useState(mockStatements.length - 1);
  const statement = mockStatements[monthIndex];
  const received = statement.rows.reduce((total, row) => total + row.received, 0);
  const paid = statement.rows.reduce((total, row) => total + row.paid, 0);
  const balance = statement.opening + received - paid;
  const summary = [
    { label: "ยอดยกมา", amount: statement.opening },
    { label: `รวมรับเข้า ${statement.rows.filter((row) => row.received > 0).length} รายการ`, amount: received },
    { label: `รวมจ่ายออก ${statement.rows.filter((row) => row.paid > 0).length} รายการ`, amount: paid },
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
            <p className="mt-1 text-xs text-gray-500">ข้อมูลตัวอย่าง ยังไม่เชื่อมต่อ API</p>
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
                <button type="button" aria-label="เดือนก่อนหน้า" disabled={monthIndex === 0} onClick={() => setMonthIndex((index) => index - 1)} className="rounded-lg border border-gray-200 p-2 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-30">
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-2 py-1">
                  {mockStatements.map((month, index) => (
                    <button key={month.month} type="button" aria-label={`ดูข้อมูล${month.month}`} aria-pressed={index === monthIndex} onClick={() => setMonthIndex(index)} className="flex h-7 w-5 items-center justify-center rounded focus-visible:outline-2 focus-visible:outline-sky-500">
                      <span className={`h-2 w-2 rounded-full ${index === monthIndex ? "bg-[#245F8E]" : "bg-gray-300"}`} />
                    </button>
                  ))}
                </div>
                <button type="button" aria-label="เดือนถัดไป" disabled={monthIndex === mockStatements.length - 1} onClick={() => setMonthIndex((index) => index + 1)} className="rounded-lg border border-gray-200 p-2 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-30">
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </nav>
            </div>
            <p className="mt-2 text-sm text-gray-400">ข้อมูล ณ {statement.updatedAt}</p>
            <p className="mt-5 text-xl font-semibold break-words">{customerCode}</p>
            <p className="mt-1 break-words">วงเงินสด : {companyName}</p>
          </section>

          <section aria-label="สรุปบัญชี">
            <h3 className="mb-2 text-xl font-semibold">สรุปบัญชี</h3>
            <dl className="divide-y divide-gray-200 overflow-hidden rounded-md border border-gray-300">
              {summary.map((item) => (
                <div key={item.label} className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm sm:text-base">
                  <dt>{item.label}</dt>
                  <dd className="shrink-0 tabular-nums"><span className="font-semibold">{money(item.amount)}</span> บาท</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className="mt-5 overflow-x-auto rounded-md border border-gray-300">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm sm:text-base">
            <caption className="sr-only">รายการเงินสด {statement.month} — ข้อมูลตัวอย่าง</caption>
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
        </div>
      </div>
    </dialog>
  );
}
