"use client";

import * as React from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import Swal from "sweetalert2";
import {
  mirrorComputedStylesForHtml2Canvas,
  computeContainedImageDimensions,
} from "@/components/pdf/html2canvasPdfUtils";

const BOQ_PDF_EXPORT_ROOT_CLASS = "boq-pdf-export-root";
const BOQ_PDF_STYLE_ID = "boq-pdf-export-inline-style";

/**
 * DOM ที่ html2canvas clone ใน onclone มักไม่โหลด globals.css — ต้องแทรก style ใน root
 * + บังคับ padding แบบ inline !important หลัง mirror เพื่อชนทุก longhand ที่ mirror ยัดมา
 */
function ensureBoqPdfExportStyleAndClass(root: HTMLElement): void {
  root.classList.add(BOQ_PDF_EXPORT_ROOT_CLASS);
  if (root.querySelector(`#${BOQ_PDF_STYLE_ID}`)) return;
  const style = document.createElement("style");
  style.id = BOQ_PDF_STYLE_ID;
  style.textContent = `
.${BOQ_PDF_EXPORT_ROOT_CLASS} table th,
.${BOQ_PDF_EXPORT_ROOT_CLASS} table td {
  margin: 0 !important;
  padding: 2px 10px 22px 10px !important;
  vertical-align: top !important;
  line-height: 1.18 !important;
  box-sizing: border-box !important;
}
`;
  root.insertBefore(style, root.firstChild);
}

/** ชนค่า padding ที่ mirror ใส่เป็น inline (ไม่มี !important) */
function applyPdfTableCellSpacing(root: HTMLElement): void {
  const table = root.querySelector("table");
  if (!table) return;
  table.querySelectorAll("th, td").forEach((node) => {
    const el = node as HTMLElement;
    el.style.setProperty("margin", "0", "important");
    el.style.setProperty("padding", "2px 10px 22px 10px", "important");
    el.style.setProperty("vertical-align", "top", "important");
    el.style.setProperty("line-height", "1.18", "important");
    el.style.setProperty("box-sizing", "border-box", "important");
  });
}

/** ซ่อนคอลัมน์ดำเนินการบน root ที่จะจับภาพ (ต้นฉบับหรือ clone) */
/** ลบเฉพาะตาราง — ตัด pagination / footer ของ DataTable (แสดง n รายการต่อหน้า, ปุ่มหน้า) */
function stripDataTablePaginationFooter(root: HTMLElement): void {
  const table = root.querySelector("table");
  if (!table?.parentElement) return;
  const p = table.parentElement;
  Array.from(p.children).forEach((child) => {
    if (child !== table) {
      child.remove();
    }
  });
  if (p instanceof HTMLElement) {
    p.style.paddingBottom = "0";
  }
}

/** แก้ข้อความทับกัน: ยกเลิก line-clamp / กล่อง webkit ที่ html2canvas เรนเดอร์ผิด */
function normalizeTableCellTypographyForExport(root: HTMLElement): void {
  const table = root.querySelector("table");
  if (!table) return;

  const fixEl = (el: HTMLElement) => {
    el.style.removeProperty("-webkit-line-clamp");
    el.style.removeProperty("line-clamp");
    el.style.setProperty("overflow", "visible", "important");
    el.style.setProperty("max-height", "none", "important");
    el.style.setProperty("height", "auto", "important");
    el.style.setProperty("text-overflow", "clip", "important");
    el.style.setProperty("white-space", "normal", "important");
    el.style.setProperty("word-break", "break-word", "important");
    el.style.setProperty("line-height", "1.3", "important");
    const d = el.style.display || (typeof window !== "undefined" ? getComputedStyle(el).display : "");
    if (d === "-webkit-box") {
      el.style.setProperty("display", "block", "important");
      el.style.setProperty("-webkit-box-orient", "initial", "important");
    }
  };

  const fixInner = (cell: HTMLElement) => {
    cell.querySelectorAll("*").forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      fixEl(node);
      const tag = node.tagName.toLowerCase();
      if (tag === "p" || tag === "span" || tag === "div") {
        node.style.setProperty("margin-top", "0", "important");
        node.style.setProperty("margin-bottom", "0", "important");
      }
      if (typeof window === "undefined") return;
      const disp = getComputedStyle(node).display;
      if (disp === "flex" || disp === "inline-flex") {
        node.style.setProperty("align-items", "center", "important");
        node.style.setProperty("min-height", "0", "important");
        node.style.setProperty("margin-top", "0", "important");
        node.style.setProperty("margin-bottom", "0", "important");
      }
    });
  };

  const fixCellOnly = (cell: HTMLElement) => {
    fixEl(cell);
    fixInner(cell);
  };

  table.querySelectorAll("th").forEach((th) => fixCellOnly(th as HTMLElement));
  table.querySelectorAll("td").forEach((td) => fixCellOnly(td as HTMLElement));
}

function hideActionsColumnForTableExport(root: HTMLElement): void {
  const table = root.querySelector("table");
  if (!table) return;

  const headerRow = table.querySelector("thead tr");
  if (!headerRow) return;

  const ths = Array.from(headerRow.querySelectorAll("th"));
  const actionsIdx = ths.findIndex((th) =>
    (th.textContent || "").replace(/\s+/g, " ").trim().includes("ดำเนินการ")
  );
  if (actionsIdx < 0) return;

  const hide = (el: HTMLElement | null) => {
    if (!el) return;
    el.style.display = "none";
  };

  hide(ths[actionsIdx] as HTMLElement);

  table.querySelectorAll("tbody tr").forEach((tr) => {
    const tds = tr.querySelectorAll("td");
    const first = tds[0] as HTMLElement | undefined;
    if (!first?.hasAttribute("colspan") && tds.length > actionsIdx) {
      hide(tds[actionsIdx] as HTMLElement);
    }
  });

  const cols = table.querySelectorAll("colgroup col");
  if (cols.length > actionsIdx) {
    hide(cols[actionsIdx] as HTMLElement);
  }
}

export interface BOQListExportPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceRef: React.RefObject<HTMLElement | null>;
  onGenerationChange?: (loading: boolean) => void;
}

export default function BOQListExportPdfModal({
  isOpen,
  onClose,
  sourceRef,
  onGenerationChange,
}: BOQListExportPdfModalProps) {
  const previewMountRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useLayoutEffect(() => {
    if (!isOpen || !sourceRef.current || !previewMountRef.current) return;

    const source = sourceRef.current;
    const mount = previewMountRef.current;
    mount.innerHTML = "";

    const clone = source.cloneNode(true) as HTMLElement;
    mirrorComputedStylesForHtml2Canvas(source, clone);
    ensureBoqPdfExportStyleAndClass(clone);
    stripDataTablePaginationFooter(clone);
    hideActionsColumnForTableExport(clone);
    normalizeTableCellTypographyForExport(clone);
    applyPdfTableCellSpacing(clone);
    mount.appendChild(clone);

    return () => {
      mount.innerHTML = "";
    };
  }, [isOpen, sourceRef]);

  const handlePrintPdf = async () => {
    const el = previewMountRef.current?.firstElementChild as HTMLElement | null;
    if (!el) {
      Swal.fire("แจ้งเตือน", "ไม่พบตัวอย่างสำหรับสร้าง PDF", "info");
      return;
    }

    setIsGenerating(true);
    onGenerationChange?.(true);
    try {
      await new Promise((r) => setTimeout(r, 150));
      const canvas = await html2canvas(el, {
        scale: 1.5,
        useCORS: true,
        logging: false,
        windowWidth: el.scrollWidth,
        windowHeight: el.scrollHeight,
        backgroundColor: "#ffffff",
        onclone: (_clonedDoc, clonedElement) => {
          if (!(clonedElement instanceof HTMLElement)) return;
          mirrorComputedStylesForHtml2Canvas(el, clonedElement);
          ensureBoqPdfExportStyleAndClass(clonedElement);
          normalizeTableCellTypographyForExport(clonedElement);
          applyPdfTableCellSpacing(clonedElement);
        },
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? "landscape" : "portrait",
        unit: "pt",
        format: "a4",
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 24;
      const maxW = pageWidth - margin * 2;
      const maxH = pageHeight - margin * 2;
      const { w, h } = computeContainedImageDimensions(
        canvas.width,
        canvas.height,
        maxW,
        maxH
      );
      const x = (pageWidth - w) / 2;
      pdf.addImage(imgData, "PNG", x, margin, w, h);
      const blobUrl = pdf.output("bloburl");
      window.open(blobUrl, "_blank");
    } catch (err) {
      console.error("Export PDF failed:", err);
      Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถสร้าง PDF ได้", "error");
    } finally {
      setIsGenerating(false);
      onGenerationChange?.(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="w-full min-w-0 max-w-[min(100vw-1.5rem,1200px)] p-2 lg:p-4"
      showCloseButton={false}
    >
      <div className="modal-body flex min-h-0 w-full min-w-0 max-w-full flex-col gap-3">
        <div
          className="flex shrink-0 flex-wrap justify-center gap-3 px-2 pt-1"
          style={{ textAlign: "center" }}
        >
          <button
            type="button"
            className="rounded-md bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-gray-400"
            onClick={handlePrintPdf}
            disabled={isGenerating}
          >
            {isGenerating ? "Generating PDF..." : "Print"}
          </button>
          <button
            type="button"
            className="rounded-md bg-gray-300 px-4 py-2 text-gray-800 hover:bg-gray-400 disabled:cursor-not-allowed disabled:bg-gray-200"
            onClick={onClose}
            disabled={isGenerating}
          >
            ปิด
          </button>
        </div>

        <p className="text-center text-sm text-gray-600 dark:text-gray-400 px-2">
          ตัวอย่างรายการที่จะส่งออก (ไม่รวมคอลัมน์ดำเนินการ) — กด Print เพื่อสร้าง PDF และเปิดในแท็บใหม่
        </p>

        <div
          ref={previewMountRef}
          className="min-h-[120px] min-w-0 max-h-[80vh] w-full max-w-full overflow-x-auto overflow-y-auto rounded border border-gray-200 bg-white p-2 dark:border-gray-600 dark:bg-gray-900 [scrollbar-gutter:stable]"
        />
      </div>
    </Modal>
  );
}
