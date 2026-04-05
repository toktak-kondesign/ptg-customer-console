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

/** แถวเปรียบเทียบประมาณการ / จริง — โครงสร้างเดียวกับหน้า expenses-by-project */
export type ExpensesByProjectComparisonRow =
  | {
      rowType: "heading";
      level: 0 | 1 | 2;
      id: string;
      estHeadingNo: string;
      estSectionTitle: string;
      actHeadingNo: string;
      actSectionTitle: string;
      branchEstTotals?: {
        qty: string;
        unit: string;
        matUnit: string;
        matTotal: string;
        laborUnit: string;
        laborTotal: string;
      };
      branchActTotals?: {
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
  | {
      rowType: "data";
      no: number;
      mainIndex: number;
      isL2CategoryLine?: boolean;
      estNoDisplay?: string;
      actNoDisplay?: string;
      includeInLaborTotal?: boolean;
      est: {
        desc: string;
        descDetailLine?: string;
        /** คำอธิบายใต้บรรทัดส้ม — ตรง EstimatedExpenseTable */
        blueDescLine?: string;
        qty: string;
        unit: string;
        matUnit: string;
        matTotal: string;
        laborUnit: string;
        laborTotal: string;
      };
      act: {
        desc: string;
        descDetailLine?: string;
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
        blueDescLine?: string;
      };
    };

export interface ExpensesByProjectTotals {
  estimatedMaterialSum: string;
  estimatedLaborSum: string;
  actualMaterialSum: string;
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
const cellBorder = "border border-gray-400 px-1 py-1.5";
const noColDividerPdf = "border-r-2 border-gray-500";
/** hex ตรง Tailwind sky-100 / gray — inline ให้ html2canvas ไม่พึ่ง oklch จาก class */
const PDF_BG_SKY_100 = "#e0f2fe";
const PDF_BG_GRAY_200 = "#e5e7eb";
const PDF_BG_GRAY_100 = "#f3f4f6";
const ROSE_100 = "#ffe4e6";
/** ใช้กับ globals — ชนะ th:last-child sticky สีเทา */
const roseHeaderTh = "expenses-rose-header";
const pdfTableClass =
  "expenses-by-project-pdf-table w-full min-w-[1140px] border-collapse text-[9px] text-black";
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
  if (!t || t === "-") return "-";
  if (/^\s*-\s*\S/.test(t)) return t.trim();
  return `- ${t}`;
}

function formatL2CategoryDescPdf(raw: string): string {
  const t = String(raw ?? "").trim();
  return t && t !== "-" ? t : "-";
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
                colSpan={11}
              >
                บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง
              </th>
            </tr>
            <tr>
              <th
                className={`${cellBorder} text-center text-[8px] font-semibold`}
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
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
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
                colSpan={2}
              >
                ค่าวัสดุ
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} text-center text-[8px] font-semibold`}
                style={{ backgroundColor: ROSE_100 }}
                data-pdf-bg={ROSE_100}
                colSpan={2}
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
                หน่วยละ
              </th>
              <th
                className={`${cellBorder} ${roseHeaderTh} forceLastThBg text-center text-[8px]`}
                style={{ backgroundColor: ROSE_100, "--force-bg": ROSE_100 } as CSSProperties}
                data-pdf-bg={ROSE_100}
              >
                รวม
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) =>
              row.rowType === "heading" ? (
                <tr
                  key={row.id}
                  className="odd:bg-white even:bg-gray-50/90"
                  style={{
                    backgroundColor:
                      row.level === 0
                        ? "#cffafe"
                        : row.level === 1
                          ? "#ecfeff"
                          : "#f8fafc",
                  }}
                >
                  <td
                    className={`${cellBorder} ${noColDividerPdf} text-center text-[8px] tabular-nums`}
                    style={{ backgroundColor: "inherit" }}
                  >
                    {row.estHeadingNo || ""}
                  </td>
                  <td
                    className={`${cellBorder} text-left text-[8px] font-semibold`}
                    style={{ backgroundColor: "inherit" }}
                  >
                    {row.estSectionTitle}
                  </td>
                  {row.branchEstTotals && row.level === 0 ? (
                    <>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchEstTotals.qty || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-center text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchEstTotals.unit || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {fmt(row.branchEstTotals.matUnit)}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchEstTotals.matTotal}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {fmt(row.branchEstTotals.laborUnit)}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchEstTotals.laborTotal}
                      </td>
                    </>
                  ) : (
                    Array.from({ length: 6 }).map((_, i) => (
                      <td
                        key={`${row.id}-pe-${i}`}
                        className={cellBorder}
                        style={{ backgroundColor: "inherit" }}
                      />
                    ))
                  )}
                  <td
                    className={`${cellBorder} ${noColDividerPdf} text-center text-[8px] tabular-nums`}
                    style={{ backgroundColor: "inherit" }}
                  >
                    {row.actHeadingNo || ""}
                  </td>
                  <td
                    className={`${cellBorder} text-left text-[8px]`}
                    style={{ backgroundColor: "inherit" }}
                  >
                    {row.actSectionTitle}
                  </td>
                  {row.branchActTotals && row.level === 0 ? (
                    <>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchActTotals.qty || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-center text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchActTotals.unit || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {fmt(row.branchActTotals.matUnit)}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchActTotals.matTotal}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {fmt(row.branchActTotals.laborUnit)}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums text-[8px] font-semibold`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchActTotals.laborTotal}
                      </td>
                      <td
                        className={`${cellBorder} text-center text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchActTotals.pr || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-center text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchActTotals.requisition || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-center text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchActTotals.po || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-left text-[8px]`}
                        style={{ backgroundColor: "inherit" }}
                      >
                        {row.branchActTotals.supplier || ""}
                      </td>
                    </>
                  ) : (
                    Array.from({ length: 10 }).map((_, i) => (
                      <td
                        key={`${row.id}-pa-${i}`}
                        className={cellBorder}
                        style={{ backgroundColor: "inherit" }}
                      />
                    ))
                  )}
                </tr>
              ) : (
                <tr
                  key={`d-${row.no}`}
                  className={`odd:bg-white even:bg-gray-50/90 ${row.isL2CategoryLine ? "text-[#444]" : "text-[#777]"}`}
                >
                  <td
                    className={`${cellBorder} ${noColDividerPdf} ${
                      row.isL2CategoryLine
                        ? "text-center text-[8px] tabular-nums text-cyan-900"
                        : "text-center text-[8px] tabular-nums text-[#555]"
                    }`}
                  >
                    {row.estNoDisplay ?? ""}
                  </td>
                  <td
                    className={`${cellBorder} text-left text-[9px] ${row.isL2CategoryLine ? "pl-4 font-medium text-cyan-900" : "pl-6 text-[#444]"}`}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span>
                        {row.isL2CategoryLine
                          ? formatL2CategoryDescPdf(row.est.desc)
                          : formatLeafListLabelPdf(row.est.desc)}
                      </span>
                      {row.est.descDetailLine ? (
                        <span className="ml-3 text-[8px] leading-tight text-orange-600">
                          {row.est.descDetailLine}
                        </span>
                      ) : null}
                      {row.est.blueDescLine?.trim() ? (
                        <span className="ml-3 text-[8px] leading-tight text-blue-700">
                          {row.est.blueDescLine.trim()}
                        </span>
                      ) : null}
                    </div>
                  </td>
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
                  <td
                    className={`${cellBorder} ${noColDividerPdf} ${
                      row.isL2CategoryLine
                        ? "text-center text-[8px] tabular-nums"
                        : "text-center text-[8px] tabular-nums text-[#555]"
                    }`}
                  >
                    {row.actNoDisplay ?? ""}
                  </td>
                  <td
                    className={`${cellBorder} text-left text-[9px] ${row.isL2CategoryLine ? "pl-4 font-medium" : "pl-6 text-[#444]"}`}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span>
                        {row.isL2CategoryLine
                          ? formatL2CategoryDescPdf(row.act.desc)
                          : formatLeafListLabelPdf(row.act.desc)}
                      </span>
                      {row.act.descDetailLine ? (
                        <span className="ml-3 text-[8px] leading-tight text-orange-600">
                          {row.act.descDetailLine}
                        </span>
                      ) : null}
                      {row.act.blueDescLine?.trim() ? (
                        <span
                          className="ml-3 text-[8px] leading-tight"
                          style={{ color: "#001feb" }}
                        >
                          {row.act.blueDescLine.trim()}
                        </span>
                      ) : null}
                    </div>
                  </td>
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
              ),
            )}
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
              <td className={cellBorder} style={{ backgroundColor: PDF_BG_GRAY_100 }} />
              <td
                className={`${cellBorder} text-right tabular-nums`}
                style={{ backgroundColor: PDF_BG_GRAY_100 }}
              >
                {totals.actualLaborSum}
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
