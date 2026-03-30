"use client";

import * as React from "react";
import { useRef, useState, type CSSProperties } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import Swal from "sweetalert2";

/** แถวเปรียบเทียบประมาณการ / จริง — โครงสร้างเดียวกับหน้า expenses-by-project */
export interface ExpensesByProjectComparisonRow {
  no: number;
  est: {
    desc: string;
    qty: string;
    unit: string;
    matUnit: string;
    matTotal: string;
    laborUnit: string;
    laborTotal: string;
  };
  act: {
    desc: string;
    qty: string;
    unit: string;
    matUnit: string;
    matTotal: string;
    laborUnit: string;
    laborTotal: string;
    pr: string;
    requisition: string;
    po: string;
    supplier: string;
  };
}

export interface ExpensesByProjectTotals {
  estimatedLaborSum: string;
  actualLaborSum: string;
}

export interface ExpensesByProjectExpenseSummary {
  estimated: string;
  actual: string;
  profitLossAmount: string;
  isProfit: boolean;
  isLoss: boolean;
  percent: string;
  kpiPass: boolean;
}

export interface ExpensesByProjectTicket {
  project_name?: string;
  problem_detail?: string;
  project_code?: string;
  ticket_no?: string;
  equip_location?: string;
  fullAddress?: string;
  foremanName?: string;
  engineerName?: string;
  contractor_name?: string;
  contractorName?: string;
  supplier_name?: string;
  supplierName?: string;
  company_name?: string;
}

interface ExpensesByProjectPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  yearBe: number;
  ticket: ExpensesByProjectTicket | null;
  rows: ExpensesByProjectComparisonRow[];
  totals: ExpensesByProjectTotals;
  expenseSummary: ExpensesByProjectExpenseSummary;
}

type ExpensesByProjectPrintViewProps = Omit<
  ExpensesByProjectPrintModalProps,
  "isOpen" | "onClose" | "yearBe"
> & { isPrintMode?: boolean };

/** ให้ตรงกับหน้า expenses-by-project (EstimatedVsActualTableMock) */
const cellBorder = "border border-gray-400 px-1 py-0.5";
const bgTopSectionTitle = "bg-gray-200";
const ROSE_100 = "#ffe4e6";
const pdfTableClass = "w-full min-w-[1100px] border-collapse text-[9px] text-black";
const summaryGridRow =
  "grid grid-cols-[minmax(0,1fr)_9rem_3rem] items-center gap-x-2 gap-y-1";
const summaryInputClassPdf =
  "w-full min-w-0 rounded border border-gray-400 bg-white px-1.5 py-1 text-right tabular-nums text-[9px] text-black";

/** เส้นจุดลายเซ็น PDF — ความยาวปานกลาง (ไม่ยาวเกิน / ไม่สั้นเกิน) */
const SIG_DOTS =
  "................................................";
const SIG_DOTS_PAREN =
  "..............................................";

/** ป้าย + ค่า — เส้นประใต้ค่าขยายเต็มความกว้างคอลัมน์ */
function PdfMetaField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-end gap-1.5">
      <span className="shrink-0 font-semibold whitespace-nowrap">{label}</span>
      <span className="min-h-[1.25em] min-w-0 flex-1 border-b border-dotted border-gray-600 px-0.5 text-left leading-tight">
        {children}
      </span>
    </div>
  );
}

function ExpensesByProjectPrintView({
  ticket,
  rows,
  totals,
  expenseSummary,
  isPrintMode,
}: ExpensesByProjectPrintViewProps) {
  const t = ticket;
  const projectLabel =
    t?.project_name?.trim() || t?.problem_detail?.trim() || "-";
  const place =
    t?.equip_location?.trim() || t?.fullAddress?.trim() || "-";
  const code = t?.project_code?.trim() || "-";
  const ticketNo = t?.ticket_no?.trim() || "-";
  const foreman =
    t?.foremanName?.trim() || t?.engineerName?.trim() || "-";
  const contractor =
    t?.contractor_name?.trim() || t?.contractorName?.trim() || "-";
  const company =
    t?.supplier_name?.trim() ||
    t?.supplierName?.trim() ||
    t?.company_name?.trim() ||
    "-";

  const fmt = (s: string) => (s?.trim() ? s : "-");

  return (
    <div
      className={`font-sarabun w-full bg-white text-black ${isPrintMode ? "p-10" : "p-8"}`}
      style={{ width: isPrintMode ? "1500px" : "100%" }}
    >
      {/* หัวกระดาษ */}
      <div className="mb-3 flex items-start gap-4">
        <img
          src="/images/logo/logo.png"
          alt=""
          className="h-8 w-auto shrink-0 object-contain"
        />
        <div className="flex-1 text-center">
          <h1 className="text-base font-bold leading-snug">
            รายงานค่าวัสดุและค่าแรงตามค่าใช้จ่ายจริง (แยกตามโครงการ) ประจำเดือน
          </h1>
        </div>
        <div className="w-[88px] shrink-0" aria-hidden />
      </div>

      {/* ข้อมูลโครงการ — ค่าเต็มความกว้างคอลัมน์ (เส้นประยาวเต็มช่อง) */}
      <div className="mb-4 w-full space-y-3 text-[11px] leading-snug">
        <div className="grid w-full grid-cols-4 gap-x-5 gap-y-2">
          <PdfMetaField label="โครงการ">{projectLabel}</PdfMetaField>
          <PdfMetaField label="สถานที่">{place}</PdfMetaField>
          <PdfMetaField label="รหัสโครงการ">{code}</PdfMetaField>
          <PdfMetaField label="เลขที่ใบแจ้งซ่อม">{ticketNo}</PdfMetaField>
        </div>
        <div className="grid w-full grid-cols-3 gap-x-5 gap-y-2">
          <PdfMetaField label="ผู้ควบคุมงาน">{foreman}</PdfMetaField>
          <PdfMetaField label="ผู้รับเหมา">{contractor}</PdfMetaField>
          <PdfMetaField label="บริษัท">{company}</PdfMetaField>
        </div>
      </div>

      {/* ตารางเดียวเหมือนหน้าเว็บ — ประมาณการ (ฟ้า) + จริง (ชมพู) */}
      <div className="overflow-x-auto rounded-lg border border-gray-300 bg-white shadow-sm">
        <table className={pdfTableClass}>
          <thead>
            <tr>
              <th
                className={`${cellBorder} w-8 ${bgTopSectionTitle} text-center align-middle text-[8px] font-semibold`}
                rowSpan={3}
              >
                No.
              </th>
              <th
                className={`${cellBorder} ${bgTopSectionTitle} px-1 py-1.5 text-center text-[8px] font-semibold`}
                colSpan={7}
              >
                บัญชีแสดงรายการค่าวัสดุและแรงงานประมาณการ
              </th>
              <th
                className={`${cellBorder} ${bgTopSectionTitle} px-1 py-1.5 text-center text-[8px] font-semibold`}
                colSpan={11}
              >
                บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง
              </th>
            </tr>
            <tr>
              <th
                className={`${cellBorder} bg-sky-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                รายการ
              </th>
              <th
                className={`${cellBorder} bg-sky-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                ปริมาณ
              </th>
              <th
                className={`${cellBorder} bg-sky-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                หน่วย
              </th>
              <th
                className={`${cellBorder} bg-sky-100 text-center text-[8px] font-semibold`}
                colSpan={2}
              >
                ค่าวัสดุ
              </th>
              <th
                className={`${cellBorder} bg-sky-100 text-center text-[8px] font-semibold`}
                colSpan={2}
              >
                ราคาค่าแรง
              </th>
              <th
                className={`${cellBorder} bg-rose-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                รายการ
              </th>
              <th
                className={`${cellBorder} bg-rose-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                ปริมาณ
              </th>
              <th
                className={`${cellBorder} bg-rose-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                หน่วย
              </th>
              <th
                className={`${cellBorder} bg-rose-100 text-center text-[8px] font-semibold`}
                colSpan={2}
              >
                ค่าวัสดุ
              </th>
              <th
                className={`${cellBorder} bg-rose-100 text-center text-[8px] font-semibold`}
                colSpan={2}
              >
                ราคาค่าแรง
              </th>
              <th
                className={`${cellBorder} bg-rose-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                เลขที่ PR
              </th>
              <th
                className={`${cellBorder} bg-rose-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                เลขที่ใบเบิก
              </th>
              <th
                className={`${cellBorder} bg-rose-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
              >
                เลขที่ PO
              </th>
              <th
                className={`${cellBorder} forceLastThBg min-w-[100px] bg-rose-100 text-center text-[8px] font-semibold`}
                rowSpan={2}
                style={{ "--force-bg": ROSE_100 } as CSSProperties}
              >
                ซัพพลายเออร์
              </th>
            </tr>
            <tr>
              <th className={`${cellBorder} bg-sky-100 text-center text-[8px]`}>
                หน่วยละ
              </th>
              <th className={`${cellBorder} bg-sky-100 text-center text-[8px]`}>
                รวม
              </th>
              <th className={`${cellBorder} bg-sky-100 text-center text-[8px]`}>
                หน่วยละ
              </th>
              <th className={`${cellBorder} bg-sky-100 text-center text-[8px]`}>
                รวม
              </th>
              <th className={`${cellBorder} bg-rose-100 text-center text-[8px]`}>
                หน่วยละ
              </th>
              <th className={`${cellBorder} bg-rose-100 text-center text-[8px]`}>
                รวม
              </th>
              <th className={`${cellBorder} bg-rose-100 text-center text-[8px]`}>
                หน่วยละ
              </th>
              <th
                className={`${cellBorder} forceLastThBg bg-rose-100 text-center text-[8px]`}
                style={{ "--force-bg": ROSE_100 } as CSSProperties}
              >
                รวม
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.no} className="odd:bg-white even:bg-gray-50/90">
                <td className={`${cellBorder} text-center`}>{row.no}</td>
                <td className={`${cellBorder} text-left`}>{row.est.desc}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.qty}
                </td>
                <td className={`${cellBorder} text-center`}>{row.est.unit}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {fmt(row.est.matUnit)}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {fmt(row.est.matTotal)}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {fmt(row.est.laborUnit)}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.laborTotal}
                </td>
                <td className={`${cellBorder} text-left`}>{row.act.desc}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.qty}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.unit}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {fmt(row.act.matUnit)}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {fmt(row.act.matTotal)}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {fmt(row.act.laborUnit)}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.laborTotal}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.pr}</td>
                <td className={`${cellBorder} text-center`}>
                  {row.act.requisition}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.po}</td>
                <td className={`${cellBorder} text-left text-[8px]`}>
                  {row.act.supplier}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-bold text-black">
              <td className={`${cellBorder} !bg-gray-100`} />
              <td
                className={`${cellBorder} !bg-gray-100 text-right`}
                colSpan={3}
              >
                รวมค่าใช้จ่าย
              </td>
              <td className={`${cellBorder} !bg-gray-100`} colSpan={2} />
              <td
                className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}
                colSpan={2}
              >
                {totals.estimatedLaborSum}
              </td>
              <td className={`${cellBorder} !bg-gray-100 text-right`} colSpan={3}>
                รวมค่าใช้จ่าย
              </td>
              <td className={`${cellBorder} !bg-gray-100`} colSpan={2} />
              <td
                className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}
                colSpan={2}
              >
                {totals.actualLaborSum}
              </td>
              <td
                className={`${cellBorder} !bg-gray-100`}
                colSpan={4}
                style={{ backgroundColor: "#f3f4f6" } as CSSProperties}
              />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* สรุปค่าใช้จ่ายโครงการ — ใต้ตาราง เหมือนหน้าเว็บ */}
      <div
        className={`mt-4 w-full max-w-md rounded-lg border border-gray-300 bg-white p-3 text-[10px] text-black shadow-sm ${isPrintMode ? "max-w-[380px]" : ""}`}
      >
        <h3 className="mb-3 font-bold underline">สรุปค่าใช้จ่ายโครงการ</h3>
        <div className="flex flex-col gap-2">
          <div className={summaryGridRow}>
            <span className="min-w-0 whitespace-nowrap text-right">
              งบประมาณการ
            </span>
            <span className={summaryInputClassPdf}>{expenseSummary.estimated}</span>
            <span className="min-w-0 whitespace-nowrap text-left text-gray-700">
              บาท
            </span>
          </div>
          <div className={summaryGridRow}>
            <span className="min-w-0 whitespace-nowrap text-right">
              ค่าใช้จ่ายจริง
            </span>
            <span className={summaryInputClassPdf}>{expenseSummary.actual}</span>
            <span className="min-w-0 whitespace-nowrap text-left text-gray-700">
              บาท
            </span>
          </div>
          <div className={summaryGridRow}>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
              <span>
                {expenseSummary.isProfit ? "☑" : "☐"} กำไร
              </span>
              <span>
                {expenseSummary.isLoss ? "☑" : "☐"} ขาดทุน
              </span>
            </div>
            <span className={summaryInputClassPdf}>
              {expenseSummary.profitLossAmount}
            </span>
            <span className="min-w-0 whitespace-nowrap text-left text-gray-700">
              บาท
            </span>
          </div>
          <div className={summaryGridRow}>
            <span className="min-w-0 whitespace-nowrap text-right">คิดเป็น</span>
            <span className={summaryInputClassPdf}>{expenseSummary.percent}</span>
            <span className="min-w-0 whitespace-nowrap text-left text-gray-700">
              %
            </span>
          </div>
          <div className={summaryGridRow}>
            <span className="min-w-0 font-medium whitespace-nowrap text-right">
              สรุป KPI โครงการ
            </span>
            <div className="col-span-2 flex flex-wrap items-center justify-start gap-3">
              <span>
                {expenseSummary.kpiPass ? "☑" : "☐"} ผ่าน
              </span>
              <span>
                {!expenseSummary.kpiPass ? "☑" : "☐"} ไม่ผ่าน
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ลายเซ็น — จัดคู่กลาง; ระยะแนวตั้งระหว่าง ลงชื่อ / วงเล็บ / วันที่ พอดีไม่ชิด */}
      <div className="mt-6 flex justify-center text-[10px] leading-normal">
        <div className="flex gap-10 text-center sm:gap-12">
          <div className="w-[230px] shrink-0 space-y-1.5">
            <p>
              ลงชื่อ {SIG_DOTS}
            </p>
            <p>
              ( {SIG_DOTS_PAREN} )
            </p>
            <p className="font-semibold">ตำแหน่ง พนักงานบริหารงานข้อมูล</p>
            <p>
              วันที่ {SIG_DOTS}
            </p>
          </div>
          <div className="w-[230px] shrink-0 space-y-2">
            <p>
              ลงชื่อ {SIG_DOTS}
            </p>
            <p>
              ( {SIG_DOTS_PAREN} )
            </p>
            <p>
              วันที่ {SIG_DOTS}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ExpensesByProjectPrintModal({
  isOpen,
  onClose,
  yearBe,
  ticket,
  rows,
  totals,
  expenseSummary,
}: ExpensesByProjectPrintModalProps) {
  const printContentRef = useRef<HTMLDivElement>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!printContentRef.current || !ticket) {
      await Swal.fire(
        "ไม่สามารถสร้าง PDF",
        "ไม่พบข้อมูลสำหรับพิมพ์ กรุณาลองเปิดหน้าต่างใหม่แล้วค้นหาอีกครั้ง",
        "warning",
      );
      return;
    }
    setIsLoadingPdf(true);
    await new Promise((r) => setTimeout(r, 500));

    try {
      const element = printContentRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 1550,
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "landscape",
      });

      /** แนวนอน A4 = 297×210 mm — ย่อภาพให้พอดีหน้า (สูงเกินทำให้ addImage error) */
      const marginMm = 12;
      const pageW = 297;
      const pageH = 210;
      const maxW = pageW - 2 * marginMm;
      const maxH = pageH - 2 * marginMm;
      let imgW = maxW;
      let imgH = (canvas.height * imgW) / canvas.width;
      if (imgH > maxH) {
        imgH = maxH;
        imgW = (canvas.width * imgH) / canvas.height;
      }

      pdf.addImage(imgData, "JPEG", marginMm, marginMm, imgW, imgH);

      const safeCode = ticket.project_code?.trim() || "report";
      pdf.save(`Report_MaterialLabor_${safeCode}_${yearBe}.pdf`);
    } catch (error) {
      console.error("PDF Error:", error);
      await Swal.fire(
        "สร้าง PDF ไม่สำเร็จ",
        error instanceof Error ? error.message : "กรุณาลองอีกครั้งหรือตรวจสอบคอนโซล",
        "error",
      );
    } finally {
      setIsLoadingPdf(false);
    }
  };

  const payload = ticket
    ? { yearBe, ticket, rows, totals, expenseSummary }
    : null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        className="max-w-[min(96vw,1500px)] overflow-hidden"
        showCloseButton={false}
      >
        <div className="flex max-h-[90vh] flex-col">
          <div className="flex shrink-0 justify-center gap-4 border-b p-4">
            <button
              type="button"
              className="rounded bg-blue-600 px-6 py-2 text-white shadow"
              onClick={handleDownloadPdf}
              disabled={isLoadingPdf || !ticket}
            >
              {isLoadingPdf ? "กำลังสร้าง PDF..." : "Download PDF"}
            </button>
            <button
              type="button"
              className="rounded bg-gray-200 px-6 py-2"
              onClick={onClose}
            >
              ปิด
            </button>
          </div>

          <div className="max-h-[calc(90vh-5rem)] overflow-auto bg-gray-100 p-6 md:p-8">
            {payload && (
              <ExpensesByProjectPrintView
                ticket={payload.ticket}
                rows={payload.rows}
                totals={payload.totals}
                expenseSummary={payload.expenseSummary}
                isPrintMode={false}
              />
            )}
          </div>
        </div>
      </Modal>

      {/* ซ่อนนอกจอแต่ยังเรนเดอร์ได้ — ห้าม opacity:0 ไม่งั้น html2canvas ได้ภาพว่าง */}
      <div
        className="pointer-events-none fixed left-0 top-0 z-[-1] w-[1500px] -translate-x-full"
        aria-hidden
      >
        <div ref={printContentRef} className="w-full bg-white">
          {payload && (
            <ExpensesByProjectPrintView
              ticket={payload.ticket}
              rows={payload.rows}
              totals={payload.totals}
              expenseSummary={payload.expenseSummary}
              isPrintMode
            />
          )}
        </div>
      </div>
    </>
  );
}
