import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { getServiceStatusByRunningNo } from "@/components/pj/constant";

dayjs.extend(customParseFormat);

const PROJECT_STATUS_LABEL: Record<string, string> = {
  "1": "รออนุมัติโครงการ",
  "2": "อยู่ระหว่างดำเนินงาน",
  "3": "ดำเนินการแล้วเสร็จ",
  "4": "ยกเลิก",
};

function formatDateCell(dateStr: unknown): string {
  if (!dateStr) return "-";
  if (typeof dateStr === "string" && dateStr.includes("/")) {
    const parts = dateStr.split(" ");
    const d = dayjs(parts[0], "DD/MM/YYYY", true);
    return d.isValid() ? d.format("DD/MM/YYYY") : "-";
  }
  const d = dayjs(dateStr as string);
  return d.isValid() ? d.format("DD/MM/YYYY") : "-";
}

function formatMoney(n: number): string {
  return n.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function planRangeText(startRaw: unknown, endRaw: unknown, daysRaw: unknown): string {
  const a = formatDateCell(startRaw);
  const b = formatDateCell(endRaw);
  if (a === "-" && b === "-") return "-";
  const days = Number(daysRaw) || 0;
  return `${a} - ${b} (${days} วัน)`;
}

function buildSupplierText(item: Record<string, unknown>): string {
  const sn = item.supplierName;
  if (Array.isArray(sn) && sn.length > 0) {
    return (sn as { supplierName?: string }[])
      .map((s) => s.supplierName || "")
      .filter(Boolean)
      .join(", \n");
  }
  if (typeof sn === "string" && sn) return sn;
  return (item.contractor_name as string) || "-";
}

function buildRowData(item: Record<string, unknown>, idx: number) {
  const est_cost = parseFloat(String(item.estimated_cost)) || 0;
  const act_cost = parseFloat(String(item.actual_cost)) || 0;
  const balance = est_cost - act_cost;
  const diff_percent = est_cost !== 0 ? ((est_cost - act_cost) / est_cost) * 100 : 0;

  const serviceStatusIdFromApi = item.serviceStatus_id as number;
  const statusData = getServiceStatusByRunningNo(serviceStatusIdFromApi);
  const statusName = statusData?.serviceStatus_name ?? "";

  const operatorText =
    item.is_responsible == 1 ? "- ช่าง PTG" : item.is_responsible == 2 ? "- ผู้รับเหมา" : "-";

  const pStatusId = String(item.projectStatus_id || "");
  const projectStatusLabel =
    PROJECT_STATUS_LABEL[pStatusId] ||
    (item.projectStatus_name as string) ||
    (item.projectStatus_id != null ? String(item.projectStatus_id) : "-");

  return {
    cells: [
      { text: String(idx + 1), align: "center" as const },
      { text: String(item.ticket_no || ""), align: "left" as const },
      {
        text: String(
          item.problem_detail ||
            (item.serviceReqList as { problem_detail?: string }[] | undefined)?.[0]?.problem_detail ||
            "",
        ),
        align: "left" as const,
      },
      { text: String(item.company_name || ""), align: "left" as const },
      {
        text: String(
          (item.serviceReqList as { EquipLocation?: string }[] | undefined)?.[0]?.EquipLocation ||
            item.EquipLocation ||
            "",
        ),
        align: "left" as const,
      },
      { text: String(item.engineer_name || ""), align: "left" as const },
      { text: String(item.foreman_name || ""), align: "left" as const },
      { text: String(item.head_technician_name || ""), align: "left" as const },
      { text: formatMoney(est_cost), align: "right" as const },
      { text: formatMoney(act_cost), align: "right" as const },
      { text: formatMoney(balance), align: "right" as const },
      {
        text: diff_percent.toLocaleString("th-TH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        align: "right" as const,
      },
      { text: operatorText, align: "left" as const },
      { text: buildSupplierText(item), align: "left" as const },
      {
        text: planRangeText(item.estimate_start_date, item.estimate_end_date, item.estimate_days),
        align: "left" as const,
      },
      {
        text: planRangeText(item.actual_start_date, item.actual_end_date, item.actual_days),
        align: "left" as const,
      },
      { text: statusName || "-", align: "left" as const },
      { text: projectStatusLabel, align: "left" as const },
    ],
  };
}

const HEADER_LABELS = [
  "ลำดับ",
  "เลขที่ใบแจ้งซ่อม",
  "ชื่องานแจ้งซ่อม",
  "บริษัท",
  "สถานที่",
  "พนง. บริหารโครงการ",
  "พนง. ควบคุมงาน",
  "หัวหน้าช่าง",
  "ค่าใช้จ่ายประมาณการ",
  "ค่าใช้จ่ายจริง",
  "คงเหลือ",
  "%",
  "ผู้ปฏิบัติงาน",
  "ชื่อผู้รับเหมาภายนอก / ชื่อชุดช่าง A,B,C,D",
  "ระยะเวลาตามแผนโครงการ",
  "ระยะเวลาตามจริง",
  "สถานะการอนุมัติ",
  "สถานะโครงการ",
];

/** ความกว้างคอลัมน์ — normalize ให้รวม 100% */
const COL_WIDTH_PCTS_RAW = [
  3.2, 5.8, 11.5, 6.5, 6.5, 5.6, 5.6, 5.6, 6.0, 6.0, 6.0, 4.2, 4.8, 10.5, 8.8, 8.8, 5.5, 6.1,
];
const _colWSum = COL_WIDTH_PCTS_RAW.reduce((a, b) => a + b, 0);
const COL_WIDTH_PCTS = COL_WIDTH_PCTS_RAW.map((w) => (w / _colWSum) * 100);

/** จุดตัดหน้า PDF (มม. จากขอบบนของภาพยาว) ให้ตรงขอบล่างของแถว — ลดการหั่นแถวครึ่งกลาง */
function collectRowBreaksMm(
  host: HTMLElement,
  table: HTMLTableElement,
  pdfImgHeight: number,
): number[] {
  const hostRect = host.getBoundingClientRect();
  const scrollH = Math.max(host.scrollHeight, 1);
  const breaksPx: number[] = [];

  const first = host.firstElementChild;
  if (first && first !== table && first instanceof HTMLElement) {
    const r = first.getBoundingClientRect();
    breaksPx.push(r.bottom - hostRect.top);
  }

  table.querySelectorAll("tr").forEach((tr) => {
    const r = tr.getBoundingClientRect();
    breaksPx.push(r.bottom - hostRect.top);
  });

  const mm = breaksPx
    .map((px) => (px / scrollH) * pdfImgHeight)
    .filter((v) => v > 0 && v < pdfImgHeight - 0.01);
  const uniq = Array.from(new Set(mm.map((v) => Math.round(v * 100) / 100))).sort((a, b) => a - b);
  return uniq;
}

function nextPageEndMm(
  startMm: number,
  maxSliceMm: number,
  rowBreaksMm: number[],
  totalMm: number,
): number {
  const target = Math.min(startMm + maxSliceMm, totalMm);
  let best = startMm;
  for (const b of rowBreaksMm) {
    if (b > startMm + 0.02 && b <= target + 0.02) {
      best = Math.max(best, b);
    }
  }
  if (best > startMm) return Math.min(best, totalMm);
  if (target > startMm) return target;
  return totalMm;
}

/**
 * ส่งออกตรวจสอบ BOQ — A4 แนวนอน, หลายหน้า (html2canvas + jsPDF)
 */
export async function downloadBoqMonthlyConstructionStatusReportPdf(
  rows: Record<string, unknown>[],
): Promise<void> {
  if (typeof document === "undefined") return;

  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-14000px";
  host.style.top = "0";
  host.style.width = "1550px";
  host.style.boxSizing = "border-box";
  host.style.padding = "18px 20px 22px";
  host.style.backgroundColor = "#ffffff";
  host.style.fontFamily =
    '"TH Sarabun New", Sarabun, "Noto Sans Thai", Tahoma, "Segoe UI", sans-serif';
  host.style.fontSize = "11px";
  host.style.color = "#111827";

  const title = document.createElement("div");
  title.textContent = "รายงานสรุปสถานะโครงการ";
  title.style.textAlign = "center";
  title.style.fontSize = "17px";
  title.style.fontWeight = "700";
  title.style.marginBottom = "14px";
  title.style.letterSpacing = "0.02em";

  const table = document.createElement("table");
  table.style.width = "100%";
  table.style.borderCollapse = "collapse";
  table.style.tableLayout = "fixed";

  const colgroup = document.createElement("colgroup");
  COL_WIDTH_PCTS.forEach((pct) => {
    const c = document.createElement("col");
    c.style.width = `${pct}%`;
    colgroup.appendChild(c);
  });
  table.appendChild(colgroup);

  const thead = document.createElement("thead");
  /** พื้นหัวตาราง — ใส่ที่ thead/tr ด้วย เพราะ html2canvas + border-collapse มักทำให้ <th> คอลัมน์สุดท้ายไม่เติมสี */
  thead.style.backgroundColor = "#c5dff5";
  thead.style.setProperty("print-color-adjust", "exact");
  thead.style.setProperty("-webkit-print-color-adjust", "exact");

  const trh = document.createElement("tr");
  trh.style.backgroundColor = "#c5dff5";
  trh.style.setProperty("print-color-adjust", "exact");
  trh.style.setProperty("-webkit-print-color-adjust", "exact");

  HEADER_LABELS.forEach((label, colIdx) => {
    const th = document.createElement("th");
    th.textContent = label;
    th.style.border = "1px solid #1f2937";
    th.style.backgroundColor = "#c5dff5";
    th.style.boxSizing = "border-box";
    th.style.backgroundClip = "padding-box";
    th.style.fontWeight = "700";
    th.style.padding = "7px 5px";
    th.style.verticalAlign = "middle";
    th.style.textAlign = "center";
    th.style.lineHeight = "1.25";
    th.style.setProperty("print-color-adjust", "exact");
    th.style.setProperty("-webkit-print-color-adjust", "exact");
    if (colIdx === HEADER_LABELS.length - 1) {
      th.style.setProperty("box-shadow", "inset 0 0 0 999px #c5dff5");
    }
    trh.appendChild(th);
  });
  thead.appendChild(trh);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  rows.forEach((item, idx) => {
    const { cells } = buildRowData(item, idx);
    const tr = document.createElement("tr");
    cells.forEach((cell) => {
      const td = document.createElement("td");
      td.textContent = cell.text;
      if (cell.text.includes("\n")) {
        td.style.whiteSpace = "pre-wrap";
      }
      td.style.border = "1px solid #374151";
      td.style.padding = "5px 5px";
      td.style.verticalAlign = "top";
      td.style.textAlign = cell.align;
      td.style.lineHeight = "1.3";
      td.style.wordBreak = "break-word";
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  host.appendChild(title);
  host.appendChild(table);
  document.body.appendChild(host);

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise<void>((r) => requestAnimationFrame(() => r()));

    const canvas = await html2canvas(host, {
      scale: 1.5,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      windowWidth: host.scrollWidth,
      windowHeight: host.scrollHeight,
    });

    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const imgWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const leftMargin = 8;
    const rightMargin = 8;
    const topMarginFirstPage = 8;
    const topMarginOtherPages = 8;
    const bottomMargin = 9;

    const printableWidth = imgWidth - leftMargin - rightMargin;
    const pdfImgHeight = (canvas.height * printableWidth) / canvas.width;
    const hostScrollHeight = host.scrollHeight || 1;
    const ch = canvas.height;

    // Get Header Dimensions for repeating on subsequent pages
    const headRect = thead.getBoundingClientRect();
    const hostRect = host.getBoundingClientRect();
    const headHeightPx = headRect.height;
    const headMm = (headHeightPx / hostScrollHeight) * pdfImgHeight;

    // Slicing Coordinates for the header part of the canvas
    const sHeadY = ((headRect.top - hostRect.top) / hostScrollHeight) * ch;
    const sHeadH = (headHeightPx / hostScrollHeight) * ch;

    const headerSliceCanvas = document.createElement("canvas");
    headerSliceCanvas.width = canvas.width;
    headerSliceCanvas.height = sHeadH;
    const hctx = headerSliceCanvas.getContext("2d");
    if (hctx) {
      hctx.drawImage(canvas, 0, sHeadY, canvas.width, sHeadH, 0, 0, canvas.width, sHeadH);
    }
    const headerData = headerSliceCanvas.toDataURL("image/jpeg", 0.92);

    const printableHeightFirstPage = pageHeight - topMarginFirstPage - bottomMargin;
    const printableHeightOtherPages = pageHeight - topMarginOtherPages - headMm - bottomMargin;

    const rowBreaksMm = collectRowBreaksMm(host, table, pdfImgHeight);
    const lastRowMm = rowBreaksMm.length > 0 ? rowBreaksMm[rowBreaksMm.length - 1] : pdfImgHeight;
    const maxContentPx = Math.ceil((lastRowMm / pdfImgHeight) * ch);

    let pageIdx = 0;
    /** ต้นทางพิกเซลแนวตั้ง — ต่อเนื่องทีละ slice เพื่อไม่ทับซ้อน / ไม่ซ้ำแถว */
    let yPx = 0;

    const drawMask = (topM: number) => {
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, imgWidth, topM, "F");
      pdf.rect(0, pageHeight - bottomMargin, imgWidth, bottomMargin, "F");
      pdf.rect(0, 0, leftMargin, pageHeight, "F");
      pdf.rect(imgWidth - rightMargin, 0, rightMargin, pageHeight, "F");
    };

    while (yPx < maxContentPx - 2) {
      const startMm = (yPx / ch) * pdfImgHeight;
      const topM = pageIdx === 0 ? topMarginFirstPage : topMarginOtherPages;
      const limit = pageIdx === 0 ? printableHeightFirstPage : printableHeightOtherPages;

      let nextShown = nextPageEndMm(startMm, limit, rowBreaksMm, pdfImgHeight);
      if (nextShown <= startMm + 0.05) {
        nextShown = Math.min(startMm + limit, pdfImgHeight);
      }

      let yEnd = Math.ceil((nextShown / pdfImgHeight) * ch);
      if (yEnd <= yPx) {
        yEnd = Math.min(ch, yPx + 1);
      }
      yEnd = Math.min(ch, yEnd);

      const sliceH = yEnd - yPx;
      const sliceCanvas = document.createElement("canvas");
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = sliceH;
      const sctx = sliceCanvas.getContext("2d");
      if (!sctx) {
        throw new Error("ไม่สามารถสร้างบริบท 2D สำหรับตัดภาพ PDF");
      }
      sctx.drawImage(canvas, 0, yPx, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
      const sliceData = sliceCanvas.toDataURL("image/jpeg", 0.92);
      const sliceMm = (sliceH / ch) * pdfImgHeight;

      if (pageIdx > 0) {
        pdf.addPage();
        // Draw Repeated Header on NEW pages
        pdf.addImage(headerData, "JPEG", leftMargin, topM, printableWidth, headMm);
        // Draw Data Slice below header
        pdf.addImage(sliceData, "JPEG", leftMargin, topM + headMm, printableWidth, sliceMm);
      } else {
        // First Page: Header is already included in the 0 -> yEnd slice if it started at yPx=0
        pdf.addImage(sliceData, "JPEG", leftMargin, topM, printableWidth, sliceMm);
      }

      drawMask(topM);
      yPx = yEnd;
      pageIdx += 1;
    }

    pdf.save(`รายงานสรุปสถานะโครงการ_${dayjs().format("YYYYMMDD_HHmmss")}.pdf`);
  } finally {
    document.body.removeChild(host);
  }
}
