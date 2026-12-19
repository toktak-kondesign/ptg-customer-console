"use client";

import React, { useMemo, useState } from "react";
import { Modal } from "antd";
import {
  CloseOutlined,
  FileTextOutlined,
  MinusOutlined,
  PlusOutlined,
  PrinterOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { COMPANIES } from "@/constants/companies";
import type { PtgPoDetail, PtgPoDetailItem } from "@/types/erp";
import { numberToThaiWord } from "@/utils/numberUtils";

export type PurchaseOrderPaperSize = "A4" | "A5";

interface PurchaseOrderPrintPreviewModalProps {
  open: boolean;
  paperSize: PurchaseOrderPaperSize | null;
  poDetail: PtgPoDetail | null;
  onClose: () => void;
}

interface PaperDimensions {
  label: string;
  width: number;
  height: number;
  itemsPerPage: number;
}

const PAPER_DIMENSIONS: Record<PurchaseOrderPaperSize, PaperDimensions> = {
  A4: { label: "A4 แนวตั้ง", width: 794, height: 1123, itemsPerPage: 18 },
  A5: { label: "A5 แนวนอน", width: 794, height: 559, itemsPerPage: 3 },
};

const DEFAULT_COMPANY_LOGO_PATH = "/assets/images/logo_company/logo_PTG_active.png";

const COMPANY_LOGO_PATHS: Record<string, string> = {
  PTG: "/assets/images/logo_company/logo_PTG_active.png",
  PTG24: "/assets/images/logo_company/logo_PTG24_active.png",
  AKET: "/assets/images/logo_company/logo_ake_active.png",
  MONO: "/assets/images/logo_company/logo_mono_active.png",
  ASSET: "/assets/images/logo_company/logo_asset_active.png",
  PALM: "/assets/images/logo_company/logo_palm_active.png",
};

const RECEIVER_ADDRESS = "47/1 ถนนพัฒนาใต้ ตำบลปากแพรก อำเภอทุ่งสง จังหวัดนครศรีธรรมราช 80110";
const SUPPLIER_ADDRESS = "20/2 ม.1 ต.ท่าไร่ อ.เมือง จ.นครศรีธรรมราช 80000";
const SUPPLIER_TAX_ID = "1000000000007";
const SUPPLIER_PHONE = "0800000007";

function formatDate(value: string | null): string {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("th-TH", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function formatMoney(value: number | null): string {
  return (value ?? 0).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatQuantity(value: number | null): string {
  return (value ?? 0).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getUniqueValues(items: PtgPoDetailItem[], field: keyof PtgPoDetailItem): string {
  return Array.from(
    new Set(
      items
        .map((item) => item[field])
        .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
        .map((value) => value.trim()),
    ),
  ).join(", ");
}

function splitItems(items: PtgPoDetailItem[], itemsPerPage: number): PtgPoDetailItem[][] {
  if (items.length === 0) return [[]];

  return Array.from(
    { length: Math.ceil(items.length / itemsPerPage) },
    (_, pageIndex) => items.slice(pageIndex * itemsPerPage, (pageIndex + 1) * itemsPerPage),
  );
}

function SignatureBlock({
  title,
  signerName,
  signedDate,
  compact,
}: {
  title: string;
  signerName: string | null;
  signedDate: string | null;
  compact: boolean;
}) {
  return (
    <div>
      <p className={`m-0 text-center font-bold ${compact ? "mb-1" : "mb-5"}`}>{title}</p>
      <div className={`text-center ${compact ? "min-h-4 text-[7px] leading-tight" : "min-h-8 text-[10px]"}`}>
        {signerName && <>
          <p className="m-0">Digitally Signed by</p>
          <p className="m-0">{signerName}</p>
        </>}
      </div>
      <div className="border-b border-slate-700" />
      <p className={`m-0 text-left ${compact ? "mt-0.5" : "mt-2"}`}>วันที่ {signedDate ? formatDate(signedDate) : ""}</p>
      <div className={`border-b border-slate-700 ${compact ? "mt-0.5" : "mt-2"}`} />
    </div>
  );
}

function PaperDocument({
  pageItems,
  paperSize,
  poDetail,
  pageNumber,
  pageCount,
}: {
  pageItems: PtgPoDetailItem[];
  paperSize: PurchaseOrderPaperSize;
  poDetail: PtgPoDetail;
  pageNumber: number;
  pageCount: number;
}) {
  const normalizedCompanyCode = poDetail.company_code?.trim().toUpperCase() ?? "";
  const company = COMPANIES.find((item) => item.code.toUpperCase() === normalizedCompanyCode);
  const firstItem = poDetail.items[0];
  const warehouseName = getUniqueValues(poDetail.items, "wareHouseName") || "-";
  const subWarehouseName = getUniqueValues(poDetail.items, "subWarehouseName") || "-";
  const companyLogoPath =
    company?.logoActive ??
    (normalizedCompanyCode ? COMPANY_LOGO_PATHS[normalizedCompanyCode] : undefined) ??
    DEFAULT_COMPANY_LOGO_PATH;
  const isA5 = paperSize === "A5";
  const rowMinHeight = isA5 ? 60 : 385;
  const emptyRowHeight = Math.max(0, rowMinHeight - pageItems.length * (isA5 ? 22 : 30));

  return (
    <article
      className={`po-print-paper relative bg-white text-slate-900 ${isA5 ? "text-[10px]" : "text-[12px]"}`}
      style={{
        width: `${PAPER_DIMENSIONS[paperSize].width}px`,
        height: `${PAPER_DIMENSIONS[paperSize].height}px`,
        fontFamily: "THSarabun, Arial, sans-serif",
      }}
    >
      <div className={isA5 ? "h-full px-7 pb-5 pt-5" : "h-full px-9 pb-10 pt-8"}>
        <header className={`grid grid-cols-[1fr_auto] gap-6 ${isA5 ? "mb-3" : "mb-5"}`}>
          <div className="min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={companyLogoPath}
              alt={company?.nameTh ?? "PTG"}
              className={isA5 ? "mb-1 h-8 w-auto object-contain object-left" : "mb-2 h-12 w-auto object-contain object-left"}
            />
            <p className={`m-0 font-bold ${isA5 ? "text-[11px]" : "text-sm"}`}>บริษัท ผาทองทุ่งสง จำกัด</p>
            <p className={`m-0 text-slate-600 ${isA5 ? "text-[9px]" : "text-[11px]"}`}>
              47/1 ถนนท่าแพใต้ ตำบลปากแพรก อำเภอทุ่งสง จังหวัดนครศรีธรรมราช 80110
            </p>
            <p className={`m-0 text-slate-600 ${isA5 ? "text-[9px]" : "text-[11px]"}`}>
              โทร. 1634&ensp;&ensp;Fax 075-423473&ensp;&ensp;เลขผู้เสียภาษี 0805552000822
            </p>
          </div>

          <div className={isA5 ? "w-[244px]" : "w-[276px]"}>
            <h2 className={`m-0 text-right font-normal ${isA5 ? "mb-1 text-base" : "mb-2 text-xl"}`}>ใบสั่งซื้อ (Purchase Order)</h2>
            <div className={`grid grid-cols-2 gap-x-3 rounded-[2px] border border-slate-400 ${isA5 ? "px-2 py-1.5 text-[9px]" : "px-3 py-2 text-[11px]"}`}>
              <div>
                <span className="text-slate-500">เลขที่เอกสาร</span>
                <p className="m-0 font-bold">{poDetail.poNumber}</p>
                <span className="text-slate-500">PO ERP</span>
                <p className="m-0 font-bold">{poDetail.refPoNumber_Epicor ?? "-"}</p>
              </div>
              <div>
                <span className="text-slate-500">วันที่</span>
                <p className="m-0 font-bold">{formatDate(poDetail.poDate ?? poDetail.requestDate)}</p>
              </div>
            </div>
          </div>
        </header>

        <section className={`grid grid-cols-2 gap-3 ${isA5 ? "mb-3" : "mb-5"}`}>
          <div className={`rounded-[2px] border border-slate-400 ${isA5 ? "p-2" : "p-3"}`}>
            <p className="m-0"><span className="font-bold">ชื่อผู้ขาย :</span> {firstItem?.supplierName ?? "-"}</p>
            <p className="m-0"><span className="font-bold">ที่อยู่ :</span> {firstItem?.supplierAddress ?? "-"}</p>
            <p className="m-0"><span className="font-bold">เลขประจำตัวผู้เสียภาษี :</span> {firstItem?.supplierTax ?? "-"}</p>
            <p className="m-0"><span className="font-bold">เบอร์โทร :</span> {firstItem?.supplierPhoneNum ?? "-"}</p>
          </div>
          <div className={`rounded-[2px] border border-slate-400 ${isA5 ? "p-2" : "p-3"}`}>
            <p className="m-0"><span className="font-bold">ชื่อผู้รับ :</span> {company?.nameTh ?? "บริษัท ผาทองทุ่งสง จำกัด"}</p>
            <p className="m-0"><span className="font-bold">ที่อยู่ :</span> {RECEIVER_ADDRESS} <span className="font-bold">โทร :</span> 1634</p>
            <p className="m-0"><span className="font-bold">คลัง :</span> {warehouseName}</p>
            <p className="m-0"><span className="font-bold">คลังย่อย :</span> {subWarehouseName}</p>
            <p className="m-0"><span className="font-bold">ประเภท :</span> - <span className="ml-4 font-bold">ทะเบียนรถ :</span> -</p>
          </div>
        </section>

        <div className="notFixedColumn">
          <table className={`w-full table-fixed border-collapse border border-slate-500 ${isA5 ? "text-[9px]" : "text-[11px]"}`}>
            <thead className="bg-slate-700 text-white">
              <tr>
                <th className="w-[6%] border border-slate-500 px-1 py-1.5 text-center font-bold">No.</th>
                <th className="w-[14%] border border-slate-500 px-1 py-1.5 text-center font-bold">รหัสสินค้า</th>
                <th className="border border-slate-500 px-2 py-1.5 text-left font-bold">รายละเอียดสินค้า</th>
                <th className="w-[10%] border border-slate-500 px-1 py-1.5 text-center font-bold">จำนวน</th>
                <th className="w-[9%] border border-slate-500 px-1 py-1.5 text-center font-bold">หน่วย</th>
                <th className="w-[14%] border border-slate-500 px-1 py-1.5 text-right font-bold">ราคาต่อหน่วย</th>
                <th
                  className="forceLastThBg w-[15%] border border-slate-500 px-1 py-1.5 text-right font-bold"
                  style={{ "--force-bg": "#334155" } as React.CSSProperties}
                >
                  ราคารวม
                </th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item, index) => {
                const isLastItem = index === pageItems.length - 1;
                const cellBorderClass = isLastItem ? "border-x border-t border-slate-400" : "border border-slate-400";

                return (
                  <tr key={item.poRequestList_id}>
                    <td className={`${cellBorderClass} px-1 py-1 text-center align-top`}>{(pageNumber - 1) * PAPER_DIMENSIONS[paperSize].itemsPerPage + index + 1}</td>
                    <td className={`${cellBorderClass} px-1 py-1 align-top`}>{item.partNum}</td>
                    <td className={`${cellBorderClass} px-2 py-1 align-top`}>
                      <p className="m-0 font-bold">{item.partDescription}</p>
                      {item.poDescription && <p className="m-0 text-slate-600">{item.poDescription}</p>}
                    </td>
                    <td className={`${cellBorderClass} px-1 py-1 text-right align-top`}>{formatQuantity(item.poQty ?? item.orderQty)}</td>
                    <td className={`${cellBorderClass} px-1 py-1 text-center align-top`}>{item.poUnit ?? item.uomDesc ?? "-"}</td>
                    <td className={`${cellBorderClass} px-1 py-1 text-right align-top`}>{formatMoney(item.poPrice)}</td>
                    <td className={`${cellBorderClass} px-1 py-1 text-right align-top`}>{formatMoney(item.poTotal)}</td>
                  </tr>
                );
              })}
              <tr style={{ height: `${emptyRowHeight}px` }}>
                {Array.from({ length: 7 }, (_, index) => (
                  <td key={`empty-cell-${index + 1}`} className="border-x border-b border-slate-400" />
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <section className={`${isA5 ? "mt-2" : "mt-3"} grid grid-cols-[1fr_225px] gap-3 ${isA5 ? "text-[9px]" : "text-[11px]"}`}>
          <div>
            <div className="min-h-12 rounded-[2px] border border-slate-400 p-2">
              <span className="font-bold">หมายเหตุ: </span>{poDetail.remark_po ?? "-"}
            </div>
            <div className="mt-1 rounded-[2px] border border-slate-400 px-2 py-1 text-center font-bold">{numberToThaiWord(poDetail.totals || 0)}</div>
          </div>
          <dl className="m-0 overflow-hidden rounded-[2px] border border-slate-400">
            <div className="grid grid-cols-[3fr_2fr] border-b border-slate-400">
              <dt className="px-2 py-1">รวมเป็นเงิน</dt>
              <dd className="m-0 border-l border-slate-400 px-2 py-1 text-right">{formatMoney(poDetail.sub_totals)}</dd>
            </div>
            <div className="grid grid-cols-[3fr_2fr] border-b border-slate-400">
              <dt className="px-2 py-1">ภาษีมูลค่าเพิ่ม</dt>
              <dd className="m-0 border-l border-slate-400 px-2 py-1 text-right">{formatMoney(poDetail.vat_totals)}</dd>
            </div>
            <div className="grid min-h-7 w-full grid-cols-[3fr_2fr] items-center bg-[#e2e8f0] font-bold">
              <dt className="px-2 py-1">จำนวนเงินรวมทั้งสิ้น</dt>
              <dd className="m-0 border-l border-slate-400 px-2 py-1 text-right">{formatMoney(poDetail.totals)}</dd>
            </div>
          </dl>
        </section>

        <footer
          className={
            isA5
              ? "mt-2 px-3 text-center text-[9px]"
              : "absolute bottom-24 left-9 right-9 px-6 text-center text-[11px]"
          }
        >
          <div className={isA5 ? "grid grid-cols-3 gap-5" : "grid grid-cols-3 gap-12"}>
            <SignatureBlock
              title="ผู้ขอใบสั่งซื้อ"
              signerName={poDetail.create_personName}
              signedDate={poDetail.create_date}
              compact={isA5}
            />
            <SignatureBlock
              title="ผู้มีอำนาจอนุมัติ"
              signerName={poDetail.approve_by_personName2}
              signedDate={poDetail.approve_date2}
              compact={isA5}
            />
            <SignatureBlock title="ผู้ขาย" signerName={null} signedDate={null} compact={isA5} />
          </div>
        </footer>

        <div className={isA5 ? "mt-1 flex items-end justify-between px-3 text-[7px] text-slate-500" : "absolute bottom-10 left-9 right-9 flex items-end justify-between px-6 text-[8px] text-slate-500"}>
          <span>FM-PS-04, Rev.02, 20/02/69</span>
          <div className="text-right">
            <p className="m-0">หน้า {pageNumber}/{pageCount}</p>
            <p className="m-0">ผู้พิมพ์ : {poDetail.create_personName ?? "-"} | {formatDate(poDetail.create_date)}</p>
          </div>
        </div>
      </div>
    </article>
  );
}

export function PurchaseOrderPrintPreviewModal({
  open,
  paperSize,
  poDetail,
  onClose,
}: PurchaseOrderPrintPreviewModalProps) {
  const [zoom, setZoom] = useState(0.8);
  const activePaperSize = paperSize ?? "A4";
  const dimensions = PAPER_DIMENSIONS[activePaperSize];
  const pages = useMemo(
    () => (poDetail ? splitItems(poDetail.items, dimensions.itemsPerPage) : []),
    [dimensions.itemsPerPage, poDetail],
  );

  const handlePrint = () => {
    const printNode = document.getElementById("po-print-preview");
    if (!printNode || !poDetail) return;

    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.left = "-9999px";
    iframe.style.top = "-9999px";
    document.body.appendChild(iframe);

    const printDoc = iframe.contentWindow?.document;
    if (!printDoc) {
      document.body.removeChild(iframe);
      return;
    }

    const headStyles = Array.from(
      document.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
        'link[rel="stylesheet"], style',
      ),
    )
      .filter((el) => !(el instanceof HTMLStyleElement && el.textContent?.includes("po-print-preview")))
      .map((el) => el.outerHTML)
      .join("");

    const pageSize = activePaperSize === "A4" ? "A4 portrait" : "A5 landscape";
    const paperWidth = `${PAPER_DIMENSIONS[activePaperSize].width}px`;

    const html = [
      "<!DOCTYPE html>",
      '<html lang="th">',
      "  <head>",
      '    <meta charset="utf-8" />',
      `    <base href="${window.location.origin}/" />`,
      `    <title>ใบสั่งซื้อ ${poDetail.poNumber ?? ""}</title>`,
      headStyles,
      "    <style>",
      `      @page { size: ${pageSize}; margin: 0; }`,
      "      * { box-sizing: border-box; }",
      "      html, body { margin: 0; padding: 0; background: white; }",
      "      body { font-family: THSarabun, Arial, sans-serif; }",
      `      #po-print-preview { width: ${paperWidth}; }`,
      "      .po-print-paper { box-shadow: none !important; break-after: page; page-break-after: always; }",
      "      .po-print-paper:last-child { break-after: auto; page-break-after: auto; }",
      "    </style>",
      "  </head>",
      "  <body>",
      `    <div id=\"po-print-preview\">${printNode.innerHTML}</div>`,
      "  </body>",
      "</html>",
    ].join("\n");
    printDoc.write(html);
    printDoc.close();

    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (iframe.parentNode) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }, 500);
  };
  const previewHeight = pages.length * dimensions.height * zoom;

  return (
    <Modal
      open={open && poDetail !== null && paperSize !== null}
      zIndex={1300}
      onCancel={onClose}
      closable={false}
      footer={null}
      width="min(1180px, calc(100vw - 32px))"
      style={{ top: 16, borderRadius: "20px" }}
      styles={{ content: { overflow: "hidden", padding: 0 }, body: { padding: 0 } }}
      destroyOnHidden
      afterClose={() => setZoom(0.8)}
      centered
    >
      <style>{`
        @media print {
          @page { size: ${activePaperSize === "A4" ? "A4 portrait" : "A5 landscape"}; margin: 0; }
          html, body {
            margin: 0 !important;
            min-height: 0 !important;
            overflow: visible !important;
            padding: 0 !important;
          }
          body * { visibility: hidden !important; }
          #po-print-preview, #po-print-preview * { visibility: visible !important; }
          .ant-modal-wrap,
          .ant-modal,
          .ant-modal-content,
          .ant-modal-body {
            inset: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            position: static !important;
            transform: none !important;
          }
          #po-print-preview {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${dimensions.width}px !important;
            height: auto !important;
            overflow: visible !important;
            transform: none !important;
          }
          .po-print-paper { box-shadow: none !important; break-after: page; page-break-after: always; }
          .po-print-paper:last-child { break-after: auto; page-break-after: auto; }
        }
      `}</style>

      <div className="overflow-hidden bg-[#edf3f8]">
        <header className="flex items-start justify-between gap-4 bg-[#17365d] px-5 py-4 text-white sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-md bg-white/15 text-lg text-[#f9c74f]"><FileTextOutlined /></span>
            <div className="min-w-0">
              <p className="m-0 text-xs font-semibold text-slate-200">พรีวิวใบสั่งซื้อ</p>
              <h2 className="m-0 mt-0.5 truncate text-lg font-black text-white">{poDetail?.poNumber}</h2>
              <p className="m-0 mt-1 text-xs font-medium text-slate-300">รูปแบบกระดาษ {dimensions.label}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 flex-none cursor-pointer items-center justify-center rounded-md text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="ปิดพรีวิว"
          >
            <CloseOutlined />
          </button>
        </header>

        <div className="max-h-[min(67vh,760px)] overflow-auto p-3 sm:p-5">
          <div className="mx-auto w-max" style={{ width: `${dimensions.width * zoom}px`, minHeight: `${previewHeight}px` }}>
            <div id="po-print-preview" style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}>
              {poDetail && pages.map((pageItems, index) => (
                <PaperDocument
                  key={`po-print-page-${index + 1}`}
                  pageItems={pageItems}
                  paperSize={activePaperSize}
                  poDetail={poDetail}
                  pageNumber={index + 1}
                  pageCount={pages.length}
                />
              ))}
            </div>
          </div>
        </div>

        <footer className="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <span className="text-xs font-bold text-slate-500">ซูม</span>
            <div className="inline-flex overflow-hidden rounded-md border border-slate-300">
              <button type="button" onClick={() => setZoom((value) => Math.max(0.45, Number((value - 0.1).toFixed(2))))} disabled={zoom <= 0.45} className="flex h-9 w-10 cursor-pointer items-center justify-center border-r border-slate-300 text-[#17365d] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" aria-label="ลดขนาดเอกสาร"><MinusOutlined /></button>
              <button type="button" onClick={() => setZoom(0.8)} className="min-w-16 cursor-pointer px-2 text-sm font-black text-[#17365d] transition-colors hover:bg-slate-50" aria-label="รีเซ็ตการซูม">{Math.round(zoom * 100)}%</button>
              <button type="button" onClick={() => setZoom((value) => Math.min(1.25, Number((value + 0.1).toFixed(2))))} disabled={zoom >= 1.25} className="flex h-9 w-10 cursor-pointer items-center justify-center border-l border-slate-300 text-[#17365d] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" aria-label="เพิ่มขนาดเอกสาร"><PlusOutlined /></button>
            </div>
            <button type="button" onClick={() => setZoom(0.8)} className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#17365d]"><ReloadOutlined />รีเซ็ต</button>
          </div>
          <div className="flex gap-2 sm:justify-end">
            <button type="button" onClick={onClose} className="h-10 flex-1 cursor-pointer rounded-md border border-slate-300 bg-white px-4 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-50 sm:flex-none">ปิด</button>
            <button type="button" onClick={handlePrint} className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#00a651] px-4 text-sm font-black text-white transition-colors hover:bg-[#008a43] sm:flex-none"><PrinterOutlined />พิมพ์ {activePaperSize}</button>
          </div>
        </footer>
      </div>
    </Modal>
  );
}
