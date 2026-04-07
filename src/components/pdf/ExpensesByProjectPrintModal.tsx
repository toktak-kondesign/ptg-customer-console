"use client";

import * as React from "react";
import { useRef, useState, type CSSProperties } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import Swal from "sweetalert2";
import {
  mirrorComputedStylesForHtml2Canvas,
  computeContainedImageDimensions,
} from "@/components/pdf/html2canvasPdfUtils";
import type { ComparisonRow } from "@/app/(admin)/(report)/statistic/expenses-by-project/page";

/** แถวเปรียบเทียบประมาณการ / จริง — โครงสร้างเดียวกับหน้า expenses-by-project */
export interface ExpensesByProjectTotals {
  estimatedMaterialSum: string;
  estimatedLaborSum: string;
  actualMaterialSum: string;
  actualMaterialVatSum: string;
  actualLaborSum: string;
  actualLaborVatSum: string;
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
  close_by_name?: string;
  close_date?: string;
}

interface ExpensesByProjectPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  yearBe: number;
  ticket: ExpensesByProjectTicket | null;
  rows: ComparisonRow[];
  totals: ExpensesByProjectTotals;
  expenseSummary: ExpensesByProjectExpenseSummary;
}

type ExpensesByProjectPrintViewProps = Omit<
  ExpensesByProjectPrintModalProps,
  "isOpen" | "onClose" | "yearBe"
> & { isPrintMode?: boolean };

/** ให้ตรงกับหน้า expenses-by-project (EstimatedVsActualTableMock) */
const cellBorder = "border border-gray-400 px-1 py-1.5";
const noColDividerPdf = "border-r-2 border-gray-500";
/** hex ตรง Tailwind sky-100 / gray — inline ให้ html2canvas ไม่พึ่ง oklch จาก class */
const PDF_BG_SKY_100 = "#e0f2fe";
const PDF_BG_GRAY_200 = "#e5e7eb";
const PDF_BG_GRAY_100 = "#f3f4f6";
/** สีพื้นหลังหัวแถวฝั่งค่าใช้จ่ายจริง (ตารางขวา) — เหลืองแทน cyan */
const PDF_BG_ACT_L0 = "#fff085";
const PDF_BG_ACT_L1 = "#fef2c6";
const ROSE_100 = "#ffe4e6";
/** ใช้กับ globals — ชนะ th:last-child sticky สีเทา */
const roseHeaderTh = "expenses-rose-header";
const pdfTableClass =
  "expenses-by-project-pdf-table w-full min-w-[1300px] border-collapse text-[9px] text-black";
const summaryGridRow =
  "grid grid-cols-[minmax(0,1fr)_9rem_3rem] items-center gap-x-2 gap-y-1";
const summaryInputClassPdf =
  "w-full min-w-0 rounded border border-gray-400 bg-white px-1.5 py-1 text-right tabular-nums text-[9px] text-black";

/** เส้นจุดลายเซ็น PDF — ความยาวปานกลาง (ไม่ยาวเกิน / ไม่สั้นเกิน) */
const SIG_DOTS =
  "................................................";
const SIG_DOTS_PAREN =
  "..............................................";

function formatLeafListLabelPdf(raw: string): string {
  const t = String(raw ?? "").trim();
  if (!t || t === "-") return "";
  if (/^\s*-\s*\S/.test(t)) return t.trim();
  return `- ${t}`;
}

/** 2026-03-22 -> 22/03/2569 */
function formatNumericThaiDate(dateStr: string | undefined): string {
  if (!dateStr || dateStr.trim() === "") return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const yearBe = d.getFullYear() + 543;
  return `${day}/${month}/${yearBe}`;
}

function formatL2CategoryDescPdf(raw: string): string {
  const t = String(raw ?? "").trim();
  return t && t !== "-" ? t : "";
}

/** ป้าย + ค่า — เส้นประใต้ค่าขยายเต็มความกว้างคอลัมน์ */
function PdfMetaField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        gap: 6,
        width: "100%",
      }}
    >
      <span style={{ whiteSpace: "nowrap", fontWeight: 600, flexShrink: 0 }}>
        {label}
      </span>
      <span
        style={{
          flex: 1,
          minHeight: 20,
          lineHeight: "18px",
          padding: "0 2px 5px",
          borderBottom: "1px dotted #4b5563",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          display: "inline-block",
          textAlign: "left",
        }}
      >
        {children || "\u00A0"}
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

  const closeByName = t?.close_by_name?.trim() || "";
  const closeByDate = formatNumericThaiDate(t?.close_date);

  const fmt = (s: string) => (s?.trim() ? s : "");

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
        <div className="flex w-full items-start gap-x-5 gap-y-2">
          <div style={{ flex: 1.5 }}>
            <PdfMetaField label="โครงการ">{projectLabel}</PdfMetaField>
          </div>
          <div style={{ flex: 2.2 }}>
            <PdfMetaField label="สถานที่">{place}</PdfMetaField>
          </div>
          <div style={{ flex: 0.8 }}>
            <PdfMetaField label="รหัสโครงการ">{code}</PdfMetaField>
          </div>
          <div style={{ flex: 0.8 }}>
            <PdfMetaField label="เลขที่ใบแจ้งซ่อม">{ticketNo}</PdfMetaField>
          </div>
        </div>
        <div className="grid w-full grid-cols-3 gap-x-5 gap-y-2">
          <PdfMetaField label="ผู้ควบคุมงาน">{foreman}</PdfMetaField>
          <PdfMetaField label="ผู้รับเหมา">{contractor}</PdfMetaField>
          <PdfMetaField label="บริษัท">{company}</PdfMetaField>
        </div>
      </div>

      {/* ตารางเดียวเหมือนหน้าเว็บ — ประมาณการ (ฟ้า) + จริง (ชมพู) */}
      <div className="notFixedColumn mt-6 overflow-x-auto rounded-lg border border-gray-300 bg-white shadow-sm">
        <table className={pdfTableClass}>
          <thead>
            <tr>
              <th
                className={`${cellBorder} ${noColDividerPdf} w-8 text-center align-middle text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_GRAY_200 }}
                rowSpan={3}
              >
                No.
              </th>
              <th
                className={`${cellBorder} px-1 py-1.5 text-center text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_GRAY_200 }}
                colSpan={7}
              >
                บัญชีแสดงรายการค่าวัสดุและแรงงานประมาณการ
              </th>
              <th
                className={`${cellBorder} ${noColDividerPdf} w-8 text-center align-middle text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_GRAY_200 }}
                rowSpan={3}
              >
                No.
              </th>
              <th
                className={`${cellBorder} forceLastThBg px-1 py-1.5 text-center text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_GRAY_200, "--force-bg": PDF_BG_GRAY_200 } as CSSProperties}
                colSpan={13}
              >
                บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง
              </th>
            </tr>
            <tr>
              <th
                className={`${cellBorder} min-w-[220px] text-center text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
                rowSpan={2}
              >
                รายการ
              </th>
              <th
                className={`${cellBorder} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
                rowSpan={2}
              >
                ปริมาณ
              </th>
              <th
                className={`${cellBorder} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
                rowSpan={2}
              >
                หน่วย
              </th>
              <th
                className={`${cellBorder} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
                colSpan={2}
              >
                ค่าวัสดุ
              </th>
              <th
                className={`${cellBorder} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
                colSpan={2}
              >
                ราคาค่าแรง
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} min-w-[220px] text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                rowSpan={2}
              >
                รายการ
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                rowSpan={2}
              >
                ปริมาณ
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                rowSpan={2}
              >
                หน่วย
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                colSpan={3}
              >
                ค่าวัสดุ
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                colSpan={3}
              >
                ราคาค่าแรง
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                rowSpan={2}
              >
                เลขที่ PR
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                rowSpan={2}
              >
                เลขที่ใบเบิก
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                rowSpan={2}
              >
                เลขที่ PO
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} forceLastThBg min-w-[120px] text-center font-semibold`}
                rowSpan={2}
                style={{ backgroundColor: ROSE_100, "--force-bg": ROSE_100 } as CSSProperties}
                data-pdf-bg={ROSE_100}
              >
                ซัพพลายเออร์
              </th>
            </tr>
            <tr>
              <th
                className={`${cellBorder} text-center text-[8px]`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
              >
                หน่วยละ
              </th>
              <th
                className={`${cellBorder} text-center text-[8px]`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
              >
                รวม
              </th>
              <th
                className={`${cellBorder} text-center text-[8px]`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
              >
                หน่วยละ
              </th>
              <th
                className={`${cellBorder} text-center text-[8px]`}
                style={{ backgroundColor: PDF_BG_SKY_100 }}
              >
                รวม
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px]`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
              >
                หน่วยละ
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px]`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
              >
                รวม
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px]`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
              >
                รวม+vat
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px]`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
              >
                หน่วยละ
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px]`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
              >
                รวม
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} forceLastThBg text-center text-[8px]`}
                style={{ backgroundColor: ROSE_100, "--force-bg": ROSE_100 } as CSSProperties}
                data-pdf-bg={ROSE_100}
              >
                รวม+vat
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id || "r-id"} className="odd:bg-white even:bg-gray-50/90 text-black">
                {row.estType === "heading" ? (
                  <>
                    <td
                      className={`${cellBorder} ${noColDividerPdf} text-center text-[8px] tabular-nums`}
                      style={row.estLevel === 0 ? { backgroundColor: "#cffafe" } : row.estLevel === 1 ? { backgroundColor: "#ecfeff" } : { backgroundColor: "#f8fafc" }}
                    >
                      {row.estHeadingNo || ""}
                    </td>
                    <td
                      className={`${cellBorder} text-left text-[8px] font-semibold`}
                      style={row.estLevel === 0 ? { backgroundColor: "#cffafe" } : row.estLevel === 1 ? { backgroundColor: "#ecfeff" } : { backgroundColor: "#f8fafc" }}
                    >
                      {row.estSectionTitle}
                    </td>
                    {row.branchEstTotals && row.estLevel === 0 ? (
                      <>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px]`} style={{ backgroundColor: "#cffafe" }}>{row.branchEstTotals.qty || ""}</td>
                        <td className={`${cellBorder} text-center text-[8px]`} style={{ backgroundColor: "#cffafe" }}>{row.branchEstTotals.unit || ""}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px]`} style={{ backgroundColor: "#cffafe" }}>{fmt(row.branchEstTotals.matUnit)}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`} style={{ backgroundColor: "#cffafe" }}>{row.branchEstTotals.matTotal}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px]`} style={{ backgroundColor: "#cffafe" }}>{fmt(row.branchEstTotals.laborUnit)}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`} style={{ backgroundColor: "#cffafe" }}>{row.branchEstTotals.laborTotal}</td>
                      </>
                    ) : (
                      Array.from({ length: 6 }).map((_, i) => (
                        <td key={`${row.id}-pe-${i}`} className={cellBorder} style={row.estLevel === 0 ? { backgroundColor: "#cffafe" } : row.estLevel === 1 ? { backgroundColor: "#ecfeff" } : { backgroundColor: "#f8fafc" }} />
                      ))
                    )}
                  </>
                ) : row.estType === "data" ? (
                  <>
                    <td className={`${cellBorder} ${noColDividerPdf} ${row.isEstL2CategoryLine ? "text-center text-[8px] tabular-nums text-cyan-900" : "bg-white text-center text-[8px] tabular-nums text-[#555]"}`}>{row.estNoDisplay ?? ""}</td>
                    <td className={`${cellBorder} text-left text-[9px] ${row.isEstL2CategoryLine ? "pl-4 font-medium text-cyan-900" : "pl-6 text-[#444]"}`}>
                      <div className="flex flex-col gap-0.5">
                        <span>{row.isEstL2CategoryLine ? formatL2CategoryDescPdf(row.est.desc) : formatLeafListLabelPdf(row.est.desc)}</span>
                        {row.est.descDetailLine ? <span className="ml-3 text-[8px] leading-tight text-orange-600" style={{ color: "#ea580c" }}>{row.est.descDetailLine}</span> : null}
                        {row.est.blueDescLine?.trim() ? <span className="ml-3 text-[8px] leading-tight text-blue-700" style={{ color: "#1d4ed8" }}>{row.est.blueDescLine.trim()}</span> : null}
                      </div>
                    </td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.qty}</td>
                    <td className={`${cellBorder} text-center ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.unit}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.est.matUnit)}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.est.matTotal)}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.est.laborUnit)}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.laborTotal}</td>
                  </>
                ) : (
                  Array.from({ length: 8 }).map((_, i) => <td key={`${row.id}-est-e-${i}`} className={`${cellBorder} ${i === 0 ? noColDividerPdf : ''}`} />)
                )}

                {row.actType === "heading" ? (
                  <>
                    <td className={`${cellBorder} ${noColDividerPdf} text-center text-[8px] tabular-nums`} style={row.actLevel === 0 ? { backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties : row.actLevel === 1 ? { backgroundColor: PDF_BG_ACT_L1, "--force-bg": PDF_BG_ACT_L1 } as CSSProperties: { backgroundColor: "#f8fafc", "--force-bg": "#f8fafc" } as CSSProperties} data-pdf-bg={row.actLevel === 0 ? PDF_BG_ACT_L0 : row.actLevel === 1 ? PDF_BG_ACT_L1 : "#f8fafc"}>{row.actHeadingNo || ""}</td>
                    <td className={`${cellBorder} text-left text-[8px]`} style={row.actLevel === 0 ? { backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties : row.actLevel === 1 ? { backgroundColor: PDF_BG_ACT_L1, "--force-bg": PDF_BG_ACT_L1 } as CSSProperties: { backgroundColor: "#f8fafc", "--force-bg": "#f8fafc" } as CSSProperties} data-pdf-bg={row.actLevel === 0 ? PDF_BG_ACT_L0 : row.actLevel === 1 ? PDF_BG_ACT_L1 : "#f8fafc"}>{row.actSectionTitle}</td>
                    {row.branchActTotals && row.actLevel === 0 ? (
                      <>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px]`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.qty || ""}</td>
                        <td className={`${cellBorder} text-center text-[8px]`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.unit || ""}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px]`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{fmt(row.branchActTotals.matUnit)}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.matTotal}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.matTotalVat}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px]`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{fmt(row.branchActTotals.laborUnit)}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.laborTotal}</td>
                        <td className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.laborTotalVat}</td>
                        <td className={`${cellBorder} text-center text-[8px]`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.pr || ""}</td>
                        <td className={`${cellBorder} text-center text-[8px]`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.requisition || ""}</td>
                        <td className={`${cellBorder} text-center text-[8px]`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>
                          <div className="flex flex-col gap-0.5">
                            <span>{row.branchActTotals.po || ""}</span>
                            {row.branchActTotals.poStatus && row.branchActTotals.poStatus !== "-" && (
                              <span className="text-[6px] font-semibold leading-tight text-red-600" style={{ color: "#dc2626" }}>
                                {row.branchActTotals.poStatus}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className={`${cellBorder} forceLastThBg text-left text-[8px]`} style={{ backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties} data-pdf-bg={PDF_BG_ACT_L0}>{row.branchActTotals.supplier || ""}</td>
                      </>
                    ) : (
                      Array.from({ length: 12 }).map((_, i) => {
                        const bgStyle = row.actLevel === 0 ? { backgroundColor: PDF_BG_ACT_L0, "--force-bg": PDF_BG_ACT_L0 } as CSSProperties : row.actLevel === 1 ? { backgroundColor: PDF_BG_ACT_L1, "--force-bg": PDF_BG_ACT_L1 } as CSSProperties: { backgroundColor: "#f8fafc", "--force-bg": "#f8fafc" } as CSSProperties;
                        const ptDataPdfBg = row.actLevel === 0 ? PDF_BG_ACT_L0 : row.actLevel === 1 ? PDF_BG_ACT_L1 : "#f8fafc";
                        return <td key={`${row.id}-pa-${i}`} className={`${cellBorder} ${i === 11 ? "forceLastThBg" : ""}`} style={bgStyle} data-pdf-bg={ptDataPdfBg} />
                      })
                    )}
                  </>
                ) : row.actType === "data" ? (
                  <>
                    <td className={`${cellBorder} ${noColDividerPdf} ${row.isActL2CategoryLine ? "text-center text-[8px] tabular-nums" : "bg-white text-center text-[8px] tabular-nums text-[#555]"}`}>{row.actNoDisplay ?? ""}</td>
                    <td className={`${cellBorder} text-left text-[9px] ${row.isActL2CategoryLine ? "pl-4 font-medium" : "pl-6 text-[#444]"}`}>
                      <div className="flex flex-col gap-0.5">
                        <span>{row.isActL2CategoryLine ? formatL2CategoryDescPdf(row.act.desc) : formatLeafListLabelPdf(row.act.desc)}</span>
                        {row.act.descDetailLine ? <span className="ml-3 text-[8px] leading-tight text-orange-600" style={{ color: "#ea580c" }}>{row.act.descDetailLine}</span> : null}
                        {row.act.blueDescLine?.trim() ? <span className="ml-3 text-[8px] leading-tight" style={{ color: "#001feb" }}>{row.act.blueDescLine.trim()}</span> : null}
                      </div>
                    </td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.qty}</td>
                    <td className={`${cellBorder} text-center ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.unit}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.act.matUnit)}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.act.matTotal)}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.act.matTotalVat)}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.act.laborUnit)}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.act.laborTotal)}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{fmt(row.act.laborTotalVat)}</td>
                    <td className={`${cellBorder} text-center ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.pr}</td>
                    <td className={`${cellBorder} text-center ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.requisition}</td>
                    <td className={`${cellBorder} text-center ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[8px] tabular-nums">{row.act.po}</span>
                        {row.act.poStatus && row.act.poStatus !== "-" && (
                          <span className="text-[7px] font-semibold leading-tight text-red-600" style={{ color: "#dc2626" }}>
                            {row.act.poStatus}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className={`${cellBorder} text-left text-[8px] ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.supplier}</td>
                  </>
                ) : (
                  Array.from({ length: 14 }).map((_, i) => <td key={`${row.id}-act-e-${i}`} className={`${cellBorder} ${i === 0 ? noColDividerPdf : ''}`} />)
                )}
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr className="font-bold text-black">
              <td
                className={`${cellBorder} ${noColDividerPdf}`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              />
              <td
                className={`${cellBorder} text-right`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                รวมค่าใช้จ่าย
              </td>
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td
                className={`${cellBorder} text-right tabular-nums`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                {totals.estimatedMaterialSum}
              </td>
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td
                className={`${cellBorder} text-right tabular-nums`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                {totals.estimatedLaborSum}
              </td>
              <td
                className={`${cellBorder} ${noColDividerPdf}`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              />
              <td
                className={`${cellBorder} text-right`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                รวมค่าใช้จ่าย
              </td>
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td
                className={`${cellBorder} text-right tabular-nums`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                {totals.actualMaterialSum}
              </td>
              <td
                className={`${cellBorder} text-right tabular-nums`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                {totals.actualMaterialVatSum}
              </td>
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td
                className={`${cellBorder} text-right tabular-nums`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                {totals.actualLaborSum}
              </td>
              <td
                className={`${cellBorder} text-right tabular-nums`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                {totals.actualLaborVatSum}
              </td>
              <td
                className={`${cellBorder} forceLastThBg`}
                style={{ backgroundColor: PDF_BG_GRAY_100, "--force-bg": PDF_BG_GRAY_100 } as CSSProperties}
                data-pdf-bg={PDF_BG_GRAY_100}
              />
              <td
                className={`${cellBorder} forceLastThBg`}
                style={{ backgroundColor: PDF_BG_GRAY_100, "--force-bg": PDF_BG_GRAY_100 } as CSSProperties}
                data-pdf-bg={PDF_BG_GRAY_100}
              />
              <td
                className={`${cellBorder} forceLastThBg`}
                style={{ backgroundColor: PDF_BG_GRAY_100, "--force-bg": PDF_BG_GRAY_100 } as CSSProperties}
                data-pdf-bg={PDF_BG_GRAY_100}
              />
              <td
                className={`${cellBorder} forceLastThBg`}
                style={{ backgroundColor: PDF_BG_GRAY_100, "--force-bg": PDF_BG_GRAY_100 } as CSSProperties}
                data-pdf-bg={PDF_BG_GRAY_100}
              />
              <td
                className={`${cellBorder} forceLastThBg`}
                style={{ backgroundColor: PDF_BG_GRAY_100, "--force-bg": PDF_BG_GRAY_100 } as CSSProperties}
                data-pdf-bg={PDF_BG_GRAY_100}
              />
              <td
                className={`${cellBorder} forceLastThBg`}
                style={{ backgroundColor: PDF_BG_GRAY_100, "--force-bg": PDF_BG_GRAY_100 } as CSSProperties}
                data-pdf-bg={PDF_BG_GRAY_100}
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
            <span className={summaryInputClassPdf} data-pdf-summary-input="true">{expenseSummary.estimated}</span>
            <span className="min-w-0 whitespace-nowrap text-left text-gray-700">
              บาท
            </span>
          </div>
          <div className={summaryGridRow}>
            <span className="min-w-0 whitespace-nowrap text-right">
              ค่าใช้จ่ายจริง
            </span>
            <span className={summaryInputClassPdf} data-pdf-summary-input="true">{expenseSummary.actual}</span>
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
            <span className={summaryInputClassPdf} data-pdf-summary-input="true">
              {expenseSummary.profitLossAmount}
            </span>
            <span className="min-w-0 whitespace-nowrap text-left text-gray-700">
              บาท
            </span>
          </div>
          <div className={summaryGridRow}>
            <span className="min-w-0 whitespace-nowrap text-right">คิดเป็น</span>
            <span className={summaryInputClassPdf} data-pdf-summary-input="true">{expenseSummary.percent}</span>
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
          <div className="w-[230px] shrink-0 space-y-1.5 text-center">
            <p className="whitespace-nowrap">
              ลงชื่อ <span className="inline-block min-w-[140px] border-b border-dotted border-[#4b5563] px-2 pb-[5px]">{closeByName || "\u00A0"}</span> ผู้สรุปโครงการ
            </p>
            <p>
              ( <span className="inline-block min-w-[140px] border-b border-dotted border-[#4b5563] px-2 pb-[5px]">{closeByName || "\u00A0"}</span> )
            </p>
            <p>
              วันที่ <span className="inline-block min-w-[140px] border-b border-dotted border-[#4b5563] px-2 pb-[5px]">{closeByDate || "\u00A0"}</span>
            </p>
          </div>
          <div className="w-[230px] shrink-0 space-y-1.5 text-center">
            <p className="whitespace-nowrap">
              ลงชื่อ ................................. พนง. บริหารโครงการ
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

  const handleGeneratePdf = async () => {
    if (!printContentRef.current || !ticket) {
      await Swal.fire(
        "ไม่สามารถสร้าง PDF",
        "ไม่พบข้อมูลสำหรับพิมพ์ กรุณาลองเปิดหน้าต่างใหม่แล้วค้นหาอีกครั้ง",
        "warning",
      );
      return;
    }
    setIsLoadingPdf(true);
    await new Promise((r) => setTimeout(r, 200));

    try {
      const element = printContentRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: element.scrollWidth,
        windowHeight: element.scrollHeight,
        onclone: (_doc, clonedElement) => {
          mirrorComputedStylesForHtml2Canvas(element, clonedElement);

          /* ─── บังคับสีพื้นหลังใน clone ─── */
          /* mirrorComputedStylesForHtml2Canvas ลบ class ทิ้งหมด
             จึงต้องใช้ data-pdf-bg attribute แทน class selector */
          clonedElement
            .querySelectorAll("[data-pdf-bg]")
            .forEach((node) => {
              const el = node as HTMLElement;
              const bg = el.getAttribute("data-pdf-bg");
              if (bg) {
                el.style.setProperty("background-color", bg, "important");
                  el.style.setProperty("background", bg, "important");
                }
              });
  
            // ปรับตำแหน่งข้อความในช่องสรุปราคาเฉพาะใน PDF (ขยับขึ้นเล็กน้อย)
            clonedElement.querySelectorAll("[data-pdf-summary-input]").forEach((node) => {
              const el = node as HTMLElement;
              el.style.setProperty("padding-top", "1px", "important");
              el.style.setProperty("padding-bottom", "3px", "important");
            });

          // ปิด sticky ทุก th/td:last-child
          const table = clonedElement.querySelector("table");
          if (table) {
            table.querySelectorAll("tr").forEach((tr) => {
              const last = tr.querySelector("th:last-child, td:last-child");
              if (last instanceof HTMLElement) {
                last.style.setProperty("position", "static", "important");
                last.style.setProperty("right", "auto", "important");
                last.style.setProperty("box-shadow", "none", "important");
              }
            });
          }
        },
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "landscape",
      });

      const marginMm = 12;
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const maxW = pageW - 2 * marginMm;
      const maxH = pageH - 2 * marginMm;

      const { w: imgW, h: imgH } = computeContainedImageDimensions(
        canvas.width,
        canvas.height,
        maxW,
        maxH,
      );
      const x = (pageW - imgW) / 2;
      const y = marginMm;

      pdf.addImage(imgData, "PNG", x, y, imgW, imgH);

      /** เหมือน ConstructPrintModal (พิมพ์ใบบันทึกการรับงาน assign-task): blob แล้วเปิดแท็บใหม่ */
      window.open(URL.createObjectURL(pdf.output("blob")), "_blank");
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
              className="rounded bg-blue-600 px-6 py-2 text-white shadow hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
              onClick={handleGeneratePdf}
              disabled={isLoadingPdf || !ticket}
            >
              {isLoadingPdf ? "Generating PDF..." : "Print"}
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
