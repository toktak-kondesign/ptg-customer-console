"use client";
import { useState, useEffect, type CSSProperties } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import callApi, { API_BASE_URL } from "@/services/api";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import Label from "@/components/form/Label";
import Swal from "sweetalert2";
import ExpensesByProjectPrintModal from "@/components/pdf/ExpensesByProjectPrintModal";

const customStyles = {
  control: (base: any) => ({
    ...base,
    minHeight: "44px",
    borderRadius: "0.375rem", // rounded-md
    borderColor: "#d1d5db", // gray-300
  }),
  menuPortal: (base: any) => ({ ...base, zIndex: 9999 }),
};

interface Data {
  year: string;
  months: string[];
  employees: Employee[];
  summary: Summary;
}

interface Summary {
  monthly_days: { [key: number]: number };
  monthly_cost: { [key: number]: number };
  total_days: number;
  total_cost: number;
}

interface Employee {
  staff_id: number;
  no: number;
  full_name: string;
  monthly_days: { [key: number]: number };
  monthly_cost: { [key: number]: number };
  grand_total_cost: number;
  grand_total_days: number;
}

interface TicketSelectOption {
  value: string;
  label: string;
  serviceReq_id?: string;
  ticket_no?: string;
  problem_detail?: string;
  project_name?: string;
  project_code?: string;
  /** อ้างอิงตามข้อมูลที่หน้ารายงานต้องการแสดงผล */
  EquipID?: string;
  EquipDescription?: string;
  EquipLocation?: string;
  equip_location?: string;
  fullAddress?: string;
  engineerName?: string;
  foremanName?: string;
  head_technician?: string;
  /** ชื่อผู้รับเหมา / ผู้ติดต่อ (ถ้า API ส่งมา) */
  contractor_name?: string;
  contractorName?: string;
  /** ชื่อบริษัท / supplier */
  supplier_name?: string;
  supplierName?: string;
  company_name?: string;
}

/** ผลรวมในแถวหัวข้อหมวดหลัก (ยอดรวมจากรายการย่อยในสาขาเดียวกัน) */
export type BranchHeadingColTotals = {
  qty: string;
  unit: string;
  matUnit: string;
  matTotal: string;
  laborUnit: string;
  laborTotal: string;
};

export type BranchActHeadingColTotals = BranchHeadingColTotals & {
  matTotalVat: string;
  laborTotalVat: string;
  pr: string;
  requisition: string;
  po: string;
  poStatus: string;
  supplier: string;
};

/** แถวเปรียบเทียบประมาณการ (BOQ sum-all) / จริง (sync-po-v2) */
/** แถวเปรียบเทียบประมาณการ (BOQ sum-all) / จริง (sync-po-v2) */
export type ComparisonRow = {
  id?: string;
  no?: number;

  estType: "heading" | "data" | "empty";
  estLevel?: 0 | 1 | 2;
  estHeadingNo?: string;
  estSectionTitle?: string;
  branchEstTotals?: BranchHeadingColTotals;
  estNoDisplay?: string;
  isEstL2CategoryLine?: boolean;
  includeEstInLaborTotal?: boolean;
  estMainIndex?: number;
  est: EstCells;

  actType: "heading" | "data" | "empty";
  actLevel?: 0 | 1 | 2;
  actHeadingNo?: string;
  actSectionTitle?: string;
  branchActTotals?: BranchActHeadingColTotals;
  actNoDisplay?: string;
  isActL2CategoryLine?: boolean;
  includeActInLaborTotal?: boolean;
  actMainIndex?: number;
  act: ActCells;
  /** ค่าดิบ (ยังไม่ format) ของแถว data — ใช้คำนวณผลรวม heading ให้ตรง ActualMaterialAndLaborCostReport */
  estRaw?: { matTotal: number; laborTotal: number };
  actRaw?: {
    matTotal: number;
    matTotalVat: number;
    laborTotal: number;
    laborTotalVat: number;
  };
  /** จับคู่ BOQ กับ sync ตามลำแถวจริง — ไม่ใช้ zip ตาม index */
  rowPathKey?: string;
};

interface ExpenseSummaryState {
  estimated: string;
  actual: string;
  profitLossAmount: string;
  isProfit: boolean;
  isLoss: boolean;
  percent: string;
  kpiPass: boolean;
}

function parseMoneyCell(s: string): number {
  const n = Number(String(s).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatMoneyTh(n: number): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatQtyTh(n: number): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatMoneyCellOrDash(n: number): string {
  if (n === 0 || Number.isNaN(n)) return "-";
  return formatMoneyTh(n);
}

export type BoqFlatRow = {
  desc: string;
  descDetailLine?: string;
  /** คำอธิบายใต้บรรทัดส้ม — logic เดียวกับ EstimatedExpenseTable (ไม่ใช่คอลัมน์ supplier) */
  blueDescLine?: string;
  qty: number;
  unit: string;
  matUnit: number;
  matTotal: number;
  laborUnit: number;
  laborTotal: number;
  matTotalVat?: number;
  laborTotalVat?: number;
};

export type SyncPoFlatRow = BoqFlatRow & {
  pr: string;
  requisition: string;
  po: string;
  poStatus: string;
  supplier: string;
};

function isBoq4Level(main: any): boolean {
  const first = main?.children?.[0];
  return first != null && first.cateL1_id != null;
}

function pickFirst(obj: any, keys: string[]): any {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== null && v !== undefined && String(v).trim() !== "") return v;
  }
  return undefined;
}

/**
 * คำอธิบายแถวใบไม้ — ให้ตรง EstimatedExpenseTable คอลัมน์คำอธิบาย (แถวสุดท้าย):
 * ใช้ `description` จาก API ก่อน; ถ้า `supplierName` มีรูปแบบ "รหัส | ข้อความ" จะใช้เฉพาะส่วนหลัง ` | ` แทน
 * หากไม่มี pipe ให้ใช้ supplierName ทั้งหมดเป็น fallback หาก description ว่าง
 */
function estimateTableStyleDescriptionLine(obj: any): string {
  if (obj == null || typeof obj !== "object") return "";

  let itemDescription = obj?.description ? String(obj.description).trim() : "";
  const supplierNameRaw = obj?.supplierName ?? obj?.supplier_name;

  if (supplierNameRaw != null) {
    const s = String(supplierNameRaw).trim();
    if (s.includes(" | ")) {
      const parts = s.split(" | ");
      if (parts[1] && parts[1].trim()) {
        itemDescription = parts[1].trim();
      }
    } else if (!itemDescription && s) {
      // Fallback: ใช้ชื่อซัพพลายเออร์ตรงๆ หากไม่มีคำอธิบายอื่น
      itemDescription = s;
    }
  }

  return itemDescription;
}

/**
 * บรรทัดสีน้ำเงิน ฝั่ง maintenance-plan/sync-po-v2 — ให้ตรง ActualMaterialAndLaborCostReport:
 * ใช้ supplierName เต็มสตริงก่อน; ถ้าไม่มี ค่อย fallback เป็น logic เดียวกับตารางประมาณการ
 */
function syncPoV2BlueDescLine(obj: any): string {
  if (obj == null || typeof obj !== "object") return "";

  const raw = obj?.supplierName ?? obj?.supplier_name;
  if (raw != null) {
    const s = String(raw).trim();
    if (s) return s;
  }

  // Fallback to description logic
  return estimateTableStyleDescriptionLine(obj);
}

/** บรรทัดวงเล็บใต้ชื่อรายการ — ให้สอดคล้อง EstimatedExpenseTable (PTG | part | คำอธิบาย) */
function buildPartDetailParenLine(obj: any): string | undefined {
  if (obj == null || typeof obj !== "object") return undefined;

  // 1. Check for "Other" status (matches EstimatedExpenseTable)
  const isOth = obj.is_other ?? obj.isOther;
  if (isOth === 1 || isOth === "1" || isOth === true) {
    return "Other";
  }

  const code = pickStr(obj, [
    "purchaseCompanyCode",
    "purchase_company_code",
    "company_code",
  ]);
  const part = pickStr(obj, [
    "part_no",
    "partNo",
    "ref_productCode",
    "partNum",
    "product_code",
  ]);
  const prod = pickStr(obj, [
    "ref_productDescription",
    "productDescription",
    "product_description",
  ]);

  // 2. Strict requirement: Must have a valid part number (not "0" and not empty)
  if (!part || part === "0") {
    return undefined;
  }

  const parts = [code, part, prod].filter((s) => s !== "");
  return `(${parts.join(" | ")})`;
}

/** แสดงชื่อใบไม้แบบตารางประมาณการหลัก: นำหน้าด้วย "- " */
function formatLeafListLabel(raw: string): string {
  const t = String(raw ?? "").trim();
  if (!t || t === "-" || t === "0") return "";
  if (/^\s*-\s*\S/.test(t)) return t.trim();
  return `- ${t}`;
}

/** คอลัมน์รายการ — L3 ใบไม้ (มี "- ") หรือ L2 หมวด (ชื่อเต็มไม่มีขีด) */
function ComparisonLeafDescCell({
  borderClass,
  desc,
  detailLine,
  /** คำอธิบายตามตารางตัวอย่าง — ใต้บรรทัดส้ม สีน้ำเงิน */
  supplierLine,
  /** ฝั่งจริง sync-po-v2 ใช้สีเดียวกับ ActualMaterialAndLaborCostReport */
  blueLineClassName = "text-blue-700 dark:text-blue-400",
  textSize = "text-[13px]",
  variant = "leaf",
}: {
  borderClass: string;
  desc: string;
  detailLine?: string;
  supplierLine?: string;
  blueLineClassName?: string;
  textSize?: string;
  variant?: "leaf" | "l2Category";
}) {
  const t = String(desc ?? "").trim();
  const label =
    variant === "l2Category"
      ? t && t !== "-"
        ? t
        : ""
      : formatLeafListLabel(desc);
  const pad = variant === "l2Category" ? "pl-4" : "pl-6";
  const tone =
    variant === "l2Category" ? "font-medium text-cyan-900" : "text-[#444]";
  const blueLine = String(supplierLine ?? "").trim();
  return (
    <td className={`${borderClass} text-left ${pad} text-[#555]`}>
      <div className="flex flex-col gap-0.5">
        <span className={`${textSize} ${tone}`}>{label}</span>
        {detailLine ? (
          <span className="ml-3 text-[10px] leading-tight text-orange-500">
            {detailLine}
          </span>
        ) : null}
        {blueLine ? (
          <span
            className={`ml-3 text-[10px] leading-tight ${blueLineClassName}`}
          >
            {blueLine}
          </span>
        ) : null}
      </div>
    </td>
  );
}

/** BOQ ระดับหมวด L2 — ตัวเลขอยู่ที่ cate (quantityL2 ฯลฯ) เหมือน child row ใน EstimatedExpenseTable */
function boqCateL2ToFlat(cate: any): BoqFlatRow {
  const qty = Number(pickFirst(cate, ["quantityL2", "quantity_l2", "quantity"]) ?? 0) || 0;
  const matPu =
    Number(
      pickFirst(cate, [
        "material_price_per_unit",
        "materialPricePerUnit",
        "pricePerUnit",
      ]) ?? 0,
    ) || 0;
  
  const isLab = cate?.isLabor === true || cate?.is_labor === true;
  
  let matTot =
    Number(
      pickFirst(cate, ["material_price_total", "materialPriceTotal", "amount"]) ?? 0,
    ) || 0;
  if (!isLab && matTot === 0 && qty > 0 && matPu > 0) matTot = qty * matPu;
  
  const labPu =
    Number(
      pickFirst(cate, ["labor_price_per_unit", "laborPricePerUnit", "laborPricePerUnit"]) ?? 0,
    ) || 0;
  let labTot =
    Number(
      pickFirst(cate, ["labor_price_total", "laborPriceTotal", "laborPriceTotal"]) ?? 0,
    ) || 0;
  if (isLab && labTot === 0 && qty > 0 && labPu > 0) labTot = qty * labPu;

  // If isLabor is explicitly true, and we have amount but no laborPriceTotal, use amount as laborPriceTotal
  if (isLab && labTot === 0 && matTot > 0) {
    labTot = matTot;
    matTot = 0;
  }

  const desc = String(
    pickFirst(cate, ["cate_name", "cateName", "name"]) ?? "",
  );
  const blueDesc = estimateTableStyleDescriptionLine(cate);
  return {
    desc,
    descDetailLine: buildPartDetailParenLine(cate),
    blueDescLine: blueDesc || undefined,
    qty,
    unit: String(pickFirst(cate, ["unitL2", "unit_l2", "units", "unit"]) ?? ""),
    matUnit: isLab ? 0 : matPu,
    matTotal: isLab ? 0 : matTot,
    laborUnit: isLab ? (labPu || matPu) : labPu,
    laborTotal: isLab ? (labTot || matTot) : labTot,
  };
}

function cateL2HasLineData(cate: any): boolean {
  const f = boqCateL2ToFlat(cate);
  return (
    f.qty > 0 ||
    f.matTotal > 0 ||
    f.laborTotal > 0 ||
    f.matUnit > 0 ||
    f.laborUnit > 0
  );
}

/** sync-po ระดับ L2 — โครงใกล้เคียง L3 */
function l2ObjectToSyncFlat(l2: any): SyncPoFlatRow {
  if (l2 == null) {
    return {
      desc: "-",
      qty: 0,
      unit: "",
      matUnit: 0,
      matTotal: 0,
      laborUnit: 0,
      laborTotal: 0,
      pr: "",
      requisition: "",
      po: "",
      poStatus: "",
      supplier: "",
    };
  }
  const qty = Number(pickFirst(l2, ["quantity", "quantityL2", "quantity_l2", "orderQty"]) ?? 0) || 0;
  const matPu = Number(pickFirst(l2, ["material_price_per_unit", "pricePerUnit"]) ?? 0) || 0;
  let matTot = Number(pickFirst(l2, ["material_price_total", "amount"]) ?? 0) || 0;
  
  const isLab = l2?.isLabor === true || l2?.is_labor === true;

  if (!isLab && matTot === 0 && qty > 0 && matPu > 0) matTot = qty * matPu;
  
  const labPu = Number(pickFirst(l2, ["labor_price_per_unit", "laborPricePerUnit"]) ?? 0) || 0;
  let labTot = Number(pickFirst(l2, ["labor_price_total", "laborPriceTotal"]) ?? 0) || 0;
  
  if (isLab && labTot === 0 && qty > 0 && labPu > 0) labTot = qty * labPu;
  if (isLab && labTot === 0 && matTot > 0) {
    labTot = matTot;
    matTot = 0;
  }

  const vat = Number(pickFirst(l2, ["vat", "vat_amount", "vatAmount"]) ?? 0) || 0;

  const detail = buildPartDetailParenLine(l2);
  const blueDesc = syncPoV2BlueDescLine(l2);
  return {
    desc: String(
      pickFirst(l2, ["list_name", "cate_name", "partDescription", "name", "ref_productDescription"]) ?? ""
    ),
    descDetailLine: detail,
    blueDescLine: blueDesc || undefined,
    qty,
    unit: String(pickFirst(l2, ["units", "unitL2", "unit"]) ?? ""),
    matUnit: isLab ? 0 : matPu,
    matTotal: isLab ? 0 : matTot,
    laborUnit: isLab ? (labPu || matPu) : labPu,
    laborTotal: isLab ? (labTot || matTot) : labTot,
    matTotalVat: isLab ? 0 : (matTot + vat),
    laborTotalVat: isLab ? (labTot + vat) : 0,
    pr: pickStr(l2, ["pr_no", "prNo", "pr", "PR"]),
    requisition: pickStr(l2, [
      "mr_no",
      "requisition",
      "requisition_no",
      "ใบเบิก",
    ]),
    po: pickStr(l2, ["po_no", "poNo", "po", "PO", "poRef"]),
    poStatus: pickStr(l2, ["po_status", "poStatus", "status"]),
    supplier: String(pickFirst(l2, ["supplierName", "supplier_name", "contractorName"]) ?? "").trim(),
  };
}

/** แปลงรายการ list (L3) จาก BOQ เป็นตัวเลขดิบ */
function boqListItemToFlat(item: any): BoqFlatRow {
  const qty = Number(item?.quantity ?? 0) || 0;
  const matPu = Number(item?.material_price_per_unit ?? 0) || 0;
  const matTot = Number(item?.material_price_total ?? 0) || qty * matPu;
  const labPu = Number(item?.labor_price_per_unit ?? 0) || 0;
  const labTot = Number(item?.labor_price_total ?? 0) || qty * labPu;
  const detail = buildPartDetailParenLine(item);
  const blueDesc = estimateTableStyleDescriptionLine(item);
  return {
    desc: String(item?.list_name ?? ""),
    descDetailLine: detail,
    blueDescLine: blueDesc || undefined,
    qty,
    unit: String(item?.units ?? ""),
    matUnit: matPu,
    matTotal: matTot,
    laborUnit: labPu,
    laborTotal: labTot,
  };
}

function pickStr(obj: any, keys: string[]): string {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== null && v !== undefined && String(v).trim() !== "")
      return String(v).trim();
  }
  return "";
}

/** แปลง node l3 จาก sync-po-v2 */
function l3ObjectToSyncFlat(l3: any): SyncPoFlatRow {
  const qty = Number(pickFirst(l3, ["quantity", "orderQty"]) ?? 0) || 0;
  const matPu = Number(pickFirst(l3, ["material_price_per_unit", "pricePerUnit"]) ?? 0) || 0;
  let matTot = Number(pickFirst(l3, ["material_price_total", "amount"]) ?? 0) || 0;
  
  const isLab = l3?.isLabor === true || l3?.is_labor === true;

  if (!isLab && matTot === 0 && qty > 0 && matPu > 0) matTot = qty * matPu;

  const labPu = Number(pickFirst(l3, ["labor_price_per_unit", "laborPricePerUnit"]) ?? 0) || 0;
  let labTot = Number(pickFirst(l3, ["labor_price_total", "laborPriceTotal"]) ?? 0) || 0;
  
  if (isLab && labTot === 0 && qty > 0 && labPu > 0) labTot = qty * labPu;
  if (isLab && labTot === 0 && matTot > 0) {
    labTot = matTot;
    matTot = 0;
  }

  const vat = Number(pickFirst(l3, ["vat", "vat_amount", "vatAmount"]) ?? 0) || 0;

  const detail = buildPartDetailParenLine(l3);
  const blueDesc = syncPoV2BlueDescLine(l3);
  return {
    desc: String(pickFirst(l3, ["list_name", "partDescription", "ref_productDescription"]) ?? ""),
    descDetailLine: detail,
    blueDescLine: blueDesc || undefined,
    qty,
    unit: String(pickFirst(l3, ["units", "unit"]) ?? ""),
    matUnit: isLab ? 0 : matPu,
    matTotal: isLab ? 0 : matTot,
    laborUnit: isLab ? (labPu || matPu) : labPu,
    laborTotal: isLab ? (labTot || matTot) : labTot,
    matTotalVat: isLab ? 0 : (matTot + vat),
    laborTotalVat: isLab ? (labTot + vat) : 0,
    pr: pickStr(l3, ["pr_no", "prNo", "pr", "PR"]),
    requisition: pickStr(l3, [
      "mr_no",
      "requisition",
      "requisition_no",
      "ใบเบิก",
    ]),
    po: pickStr(l3, ["po_no", "poNo", "po", "PO", "poRef"]),
    poStatus: pickStr(l3, ["po_status", "poStatus", "status"]),
    supplier: String(pickFirst(l3, ["supplierName", "supplier_name"]) ?? "").trim(),
  };
}

/**
 * รวมตัวเลขจากรายการ L3 ใต้หมวด L2 — ให้ตรง ActualMaterialAndLaborCostReport (cateSumMap)
 * เมื่อมี children ค่า amount/pricePerUnit อยู่ที่รายการ PO ไม่ได้อยู่ที่ node L2 จึงต้องรวมจาก leaf
 */
function aggregateSyncL3LeavesToL2MoneyFields(l2: any): {
  matUnit: number;
  matTotal: number;
  matTotalVat: number;
  laborUnit: number;
  laborTotal: number;
  laborTotalVat: number;
} | null {
  const leaves = getSyncL3ItemsList(l2);
  if (leaves.length === 0) return null;
  let sumMat = 0;
  let sumMatVat = 0;
  let sumLab = 0;
  let sumLabVat = 0;
  for (const leaf of leaves) {
    const f = l3ObjectToSyncFlat(leaf);
    sumMat += Number(f.matTotal) || 0;
    sumMatVat += Number(f.matTotalVat) || 0;
    sumLab += Number(f.laborTotal) || 0;
    sumLabVat += Number(f.laborTotalVat) || 0;
  }
  const qty =
    Number(pickFirst(l2, ["quantity", "quantityL2", "quantity_l2", "orderQty"]) ?? 0) ||
    0;
  return {
    matTotal: sumMat,
    matTotalVat: sumMatVat,
    laborTotal: sumLab,
    laborTotalVat: sumLabVat,
    matUnit: qty > 0 ? sumMat / qty : 0,
    laborUnit: qty > 0 ? sumLab / qty : 0,
  };
}

export type EstCells = {
  desc: string;
  descDetailLine?: string;
  blueDescLine?: string;
  qty: string;
  unit: string;
  matUnit: string;
  matTotal: string;
  laborUnit: string;
  laborTotal: string;
};

export type ActCells = {
  desc: string;
  descDetailLine?: string;
  blueDescLine?: string;
  qty: string;
  unit: string;
  matUnit: string;
  matTotal: string;
  matTotalVat: string;
  laborUnit: string;
  laborTotal: string;
  laborTotalVat: string;
  pr: string;
  requisition: string;
  po: string;
  poStatus: string;
  supplier: string;
};

const EMPTY_EST_CELLS: EstCells = {
  desc: "-",
  qty: "-",
  unit: "-",
  matUnit: "-",
  matTotal: "-",
  laborUnit: "-",
  laborTotal: "-",
};

const EMPTY_ACT_CELLS: ActCells = {
  desc: "-",
  qty: "-",
  unit: "-",
  matUnit: "-",
  matTotal: "-",
  matTotalVat: "-",
  laborUnit: "-",
  laborTotal: "-",
  laborTotalVat: "-",
  pr: "-",
  requisition: "-",
  po: "-",
  poStatus: "-",
  supplier: "-",
};

function boqRowToEstCells(r: BoqFlatRow): EstCells {
  const blue = String(r.blueDescLine ?? "").trim();
  return {
    desc: r.desc || "-",
    descDetailLine: r.descDetailLine,
    blueDescLine: blue || undefined,
    qty: formatQtyTh(r.qty),
    unit: r.unit || "-",
    matUnit: formatMoneyCellOrDash(r.matUnit),
    matTotal: formatMoneyTh(r.matTotal),
    laborUnit: formatMoneyCellOrDash(r.laborUnit),
    laborTotal: formatMoneyTh(r.laborTotal),
  };
}

function syncRowToActCells(r: SyncPoFlatRow): ActCells {
  const blue = String(r.blueDescLine ?? "").trim();
  return {
    desc: r.desc || "-",
    descDetailLine: r.descDetailLine,
    qty: formatQtyTh(r.qty),
    unit: r.unit || "-",
    matUnit: formatMoneyCellOrDash(r.matUnit),
    matTotal: formatMoneyTh(r.matTotal),
    matTotalVat: formatMoneyTh(r.matTotalVat || 0),
    laborUnit: formatMoneyCellOrDash(r.laborUnit),
    laborTotal: formatMoneyTh(r.laborTotal),
    laborTotalVat: formatMoneyTh(r.laborTotalVat || 0),
    pr: r.pr || "-",
    requisition: r.requisition || "-",
    po: r.po || "-",
    poStatus: r.poStatus || "-",
    supplier: r.supplier || "-",
    blueDescLine: blue || undefined,
  };
}

function normalizeHeadingNo(s: string): string {
  return String(s ?? "")
    .trim()
    .replace(/\.+$/, "");
}

/**
 * แยกเลขนำหน้า (1 / 1.1 / 1.1.1) ออกจากชื่อ — ใช้ฝั่งจริงเมื่อข้อความรวมมาเป็นสตริงเดียว
 */
function parseLeadingIndexFromTitle(t: string): { no: string; rest: string } {
  const s = String(t ?? "").trim();
  if (!s) return { no: "", rest: "-" };
  const m = s.match(/^(\d+(?:\.\d+)*)\.?\s+(.*)$/);
  if (m) {
    const rest = m[2].trim();
    return { no: normalizeHeadingNo(m[1]), rest: rest || "-" };
  }
  return { no: "", rest: s };
}

/** เลขท้ายข้อความ — เช่น "หมวด1" → "1", "ย่อย 1.1" → "1.1" (เมื่อ API ไม่ส่งฟิลด์ no แยก) */
function fallbackNoFromTitle(nameRaw: string): string {
  const s = String(nameRaw ?? "").trim();
  if (!s) return "";
  const m = s.match(/(\d+(?:\.\d+)*)\s*$/);
  if (m) return normalizeHeadingNo(m[1]);
  return "";
}

/** แยกเลขข้อกับชื่อฝั่ง BOQ — ใช้ฟิลด์ no ก่อน ถ้าไม่มีค่อยดึงจากต้นชื่อ */
function splitEstHeading(noRaw: string, nameRaw: string): { no: string; title: string } {
  const n = normalizeHeadingNo(noRaw);
  const nameTrim = nameRaw.trim();
  if (n) {
    return { no: n, title: nameTrim || "-" };
  }
  const p = parseLeadingIndexFromTitle(nameTrim || "-");
  if (p.no) return { no: p.no, title: p.rest };
  const fb = fallbackNoFromTitle(nameTrim);
  if (fb) return { no: fb, title: nameTrim || "-" };
  return { no: "", title: nameTrim || "-" };
}

/** เลขแสดงในคอลัมน์ No. สำหรับรายการ list / leaf */
function listItemDisplayNo(item: any): string {
  if (item == null || typeof item !== "object") return "";
  const raw = pickFirst(item, [
    "no",
    "list_no",
    "listNo",
    "mainCate_no",
    "mainCateNo",
  ]);
  if (raw != null && String(raw).trim() !== "")
    return normalizeHeadingNo(String(raw));
  const listName = String(
    pickFirst(item, ["list_name", "listName", "cate_name", "cateName", "name"]) ??
      "",
  );
  const sp = splitEstHeading("", listName);
  if (sp.no) return sp.no;
  return fallbackNoFromTitle(listName);
}

/**
 * กรณี L2 ไม่มีรายการย่อย (L3) ให้จำลอง L2 เป็น L3 เพื่อให้ l3ObjectToSyncFlat ทำงานได้
 */
function syncPoV2NodeAsL3Shape(l2: any): any {
  if (l2 == null) return l2;
  return {
    ...l2,
    // ตรวจสอบว่ามี list_name หรือไม่ ถ้าไม่มีให้ใช้จากฟิลด์อื่นของ L2
    list_name: String(
      pickFirst(l2, [
        "list_name",
        "cate_name",
        "partDescription",
        "name",
        "ref_productDescription",
      ]) ?? "",
    ),
  };
}

/** ดึง leaf sync โดยไม่อิง BOQ — ถ้าไม่มี list ย่อยให้ใช้ข้อมูลที่หมวด L2 */
function getSyncLeafIndependent(l2: any, iii: number): any | undefined {
  if (l2 == null) return undefined;
  const l3List = getSyncL3ItemsList(l2);
  if (l3List[iii] != null) return l3List[iii];
  if (iii === 0 && l3List.length === 0) return syncPoV2NodeAsL3Shape(l2);
  return undefined;
}

function boqRowToEstRaw(r: BoqFlatRow): { matTotal: number; laborTotal: number } {
  return {
    matTotal: Number(r.matTotal) || 0,
    laborTotal: Number(r.laborTotal) || 0,
  };
}

function syncRowToActRaw(r: SyncPoFlatRow): {
  matTotal: number;
  matTotalVat: number;
  laborTotal: number;
  laborTotalVat: number;
} {
  return {
    matTotal: Number(r.matTotal) || 0,
    matTotalVat: Number(r.matTotalVat) || 0,
    laborTotal: Number(r.laborTotal) || 0,
    laborTotalVat: Number(r.laborTotalVat) || 0,
  };
}

function branchColsFromSums(mat: number, lab: number): BranchHeadingColTotals {
  return {
    qty: "",
    unit: "",
    matUnit: "",
    matTotal: formatMoneyTh(mat),
    laborUnit: "",
    laborTotal: formatMoneyTh(lab),
  };
}

function branchActFromSums(mat: number, lab: number): BranchActHeadingColTotals {
  return {
    ...branchColsFromSums(mat, lab),
    matTotalVat: formatMoneyTh(mat),
    laborTotalVat: formatMoneyTh(lab),
    pr: "",
    requisition: "",
    po: "",
    poStatus: "",
    supplier: "",
  };
}

function stableMainKey(main: any, mi: number): string {
  const id = pickFirst(main, ["mainCate_id", "mainCateId"]);
  if (id !== undefined && id !== null && String(id).trim() !== "")
    return String(id);
  return `idx:${mi}`;
}

function leafRowPathSegment(node: any, leafIdx: number): string {
  const id = pickFirst(node, [
    "list_id",
    "listId",
    "partNum",
    "ref_productCode",
    "po_ref",
    "poRef",
  ]);
  if (id != null && String(id).trim() !== "") return String(id);
  return `i${leafIdx}`;
}

/** ตารางฝั่งประมาณการอย่างเดียว (BOQ) — ฝั่งจริงว่าง */
function buildBoqEstOnlyRows(apiData: any[]): ComparisonRow[] {
  const rows: ComparisonRow[] = [];
  let dataNo = 0;
  apiData.forEach((main: any, mi: number) => {
    const mainNo = String(
      pickFirst(main, ["mainCate_no", "mainCateNo", "no"]) ?? "",
    ).replace(/\.+$/, "");
    const mainName = String(
      pickFirst(main, ["mainCate_name", "mainCateName", "name"]) ?? "",
    );
    const estMain = splitEstHeading(mainNo, mainName);
    const mid = String(stableMainKey(main, mi));
    rows.push({      estType: "heading",
      actType: "empty",
      estLevel: 0,
      id: `h-main-${mi}`,
      estHeadingNo: estMain.no,
      estSectionTitle: estMain.title,
      estMainIndex: mi, // Add index to heading row
      rowPathKey: `main:${mid}`,
      est: { ...EMPTY_EST_CELLS } as EstCells,
      act: { ...EMPTY_ACT_CELLS } as ActCells,
    });
    const cateL1List = main?.children ?? [];
    const is4 = isBoq4Level(main);
    cateL1List.forEach((cateL1: any, li: number) => {
      const l1IdForPath = String(
        pickFirst(cateL1, ["cateL1_id", "id", "mainCateL1_id"]) ?? `li${li}`,
      );
      const cateList = is4 ? (cateL1?.children ?? []) : [cateL1];
      if (is4) {
        const l1No = String(
          pickFirst(cateL1, [
            "mainCateL1_no",
            "mainCateL1No",
            "mainCate_l1_no",
            "no",
          ]) ?? "",
        );
        const l1Name = String(
          pickFirst(cateL1, [
            "cateL1_name",
            "cateL1Name",
            "cate_l1_name",
            "name",
          ]) ?? "",
        );
        const estL1 = splitEstHeading(l1No, l1Name);
        const l1Id = pickFirst(cateL1, ["cateL1_id", "id", "mainCateL1_id"]);
        const hasL1ValidHeader = l1Id && l1Id !== 9999999999 && estL1.title.trim() !== "" && estL1.title !== "-";

        if (hasL1ValidHeader) {
          rows.push({
            estType: "heading",
            actType: "empty",
            estLevel: 1,
            id: `h-l1-${mi}-${li}`,
            estHeadingNo: estL1.no,
            estSectionTitle: estL1.title,
            rowPathKey: `main:${mid}|l1:${l1IdForPath}`,
            est: { ...EMPTY_EST_CELLS } as EstCells,
            act: { ...EMPTY_ACT_CELLS } as ActCells,
          });
        }
      }
      cateList.forEach((cate: any, ci: number) => {
        const cNo = String(
          pickFirst(cate, ["mainCate_no", "mainCateNo", "no"]) ?? "",
        );
        const cName = String(
          pickFirst(cate, ["cate_name", "cateName", "name"]) ?? "",
        );
        const estL2 = splitEstHeading(cNo, cName);
        /** ใบไม้ใต้ cateL1 โดยตรงมักมีแค่ `no` + `cate_name` ไม่มี mainCate_no — ใช้ listItemDisplayNo ดึงเลขจากฟิลด์ `no` */
        const l2LineNoDisplay = estL2.no || listItemDisplayNo(cate);
        const hasL3 = (cate?.children ?? []).length > 0;
        const showL2DataRow = cateL2HasLineData(cate);
        const c2IdForPath = String(
          pickFirst(cate, ["cate_id", "id", "cateId"]) ?? `ci${ci}`,
        );
        if (showL2DataRow) {
          dataNo += 1;
          const estFlat = boqCateL2ToFlat(cate);
          rows.push({      estType: "data",
      actType: "empty",
            no: dataNo,
            estMainIndex: mi,
                        isEstL2CategoryLine: true,
            estNoDisplay: l2LineNoDisplay,
            actNoDisplay: undefined,
                        includeEstInLaborTotal: !hasL3,
            includeActInLaborTotal: false,
            rowPathKey: `main:${mid}|l1:${l1IdForPath}|l2:${c2IdForPath}|d`,
            est: boqRowToEstCells(estFlat),
            estRaw: boqRowToEstRaw(estFlat),
            act: { ...EMPTY_ACT_CELLS } as ActCells,
          });
        } else {
          const cId = pickFirst(cate, ["cate_id", "id", "cateId"]);
          const hasL2ValidHeader = cId && cId !== 9999999999 && estL2.title.trim() !== "" && estL2.title !== "-";

          if (hasL2ValidHeader) {
            rows.push({
              estType: "heading",
              actType: "empty",
              estLevel: 2,
              id: `h-l2-${mi}-${li}-${ci}-${is4 ? "4" : "3"}`,
              estHeadingNo: l2LineNoDisplay,
              estSectionTitle: estL2.title,
              rowPathKey: `main:${mid}|l1:${l1IdForPath}|l2:${c2IdForPath}|h`,
              est: { ...EMPTY_EST_CELLS } as EstCells,
              act: { ...EMPTY_ACT_CELLS } as ActCells,
            });
          }
        }
        (cate?.children ?? []).forEach((item: any, leafIdx: number) => {
          dataNo += 1;
          const est = boqListItemToFlat(item);
          rows.push({      estType: "data",
      actType: "empty",
            no: dataNo,
            estMainIndex: mi,
                        isEstL2CategoryLine: false,
            estNoDisplay: listItemDisplayNo(item),
                        includeEstInLaborTotal: true,
            includeActInLaborTotal: false,
            rowPathKey: `main:${mid}|l1:${l1IdForPath}|l2:${c2IdForPath}|leaf:${leafRowPathSegment(item, leafIdx)}`,
            est: boqRowToEstCells(est),
            estRaw: boqRowToEstRaw(est),
            act: { ...EMPTY_ACT_CELLS } as ActCells,
          });
        });
      });
    });
  });
  return rows;
}

/** ตารางฝั่งค่าใช้จ่ายจริงอย่างเดียว (sync-po-v2) — ฝั่งประมาณการว่าง */
function buildSyncActOnlyRows(syncList: any[]): ComparisonRow[] {
  const rows: ComparisonRow[] = [];
  const { extraByCateL1Id, mergedLeafKeys } = buildOrphanPoMergePlan(syncList);
  let dataNo = 0;
  syncList.forEach((syncMain: any, smi: number) => {
    const mainNo = String(
      pickFirst(syncMain, ["mainCate_no", "mainCateNo", "no"]) ?? "",
    ).replace(/\.+$/, "");
    const mainName = String(
      pickFirst(syncMain, ["mainCate_name", "mainCateName", "name"]) ?? "",
    );
    const actMain = splitEstHeading(mainNo, mainName);
    const mid = String(stableMainKey(syncMain, smi));
    rows.push({      estType: "empty",
      actType: "heading",
      actLevel: 0,
      id: `h-main-act-${smi}`,
      
      actHeadingNo: actMain.no,
      actSectionTitle: actMain.title,
      actMainIndex: smi, // Add index to heading row
      rowPathKey: `main:${mid}`,
      est: { ...EMPTY_EST_CELLS } as EstCells,
      act: { ...EMPTY_ACT_CELLS } as ActCells,
    });
    const cateL1List =
      Array.isArray(syncMain.children) && syncMain.children.length > 0
        ? syncMain.children
        : (syncMain.l1_items ?? []);
    const is4 = isBoq4Level(
      cateL1List.length > 0 ? { children: cateL1List } : syncMain,
    );
    cateL1List.forEach((cateL1: any, li: number) => {
      const l1IdForPath = String(
        pickFirst(cateL1, ["cateL1_id", "id", "mainCateL1_id"]) ?? `li${li}`,
      );
      const cateList = is4
        ? cateL1?.children?.length
          ? cateL1.children
          : getSyncL2ItemsList(cateL1)
        : [cateL1];
      if (is4) {
        const l1No = String(
          pickFirst(cateL1, [
            "mainCateL1_no",
            "mainCateL1No",
            "mainCate_l1_no",
            "no",
          ]) ?? "",
        );
        const l1Name = String(
          pickFirst(cateL1, [
            "cateL1_name",
            "cateL1Name",
            "cate_l1_name",
            "name",
          ]) ?? "",
        );
        const estL1 = splitEstHeading(l1No, l1Name);
        const l1IdAct = pickFirst(cateL1, ["cateL1_id", "id", "mainCateL1_id"]);
        const hasL1ActValidHeader = l1IdAct && l1IdAct !== 9999999999 && estL1.title.trim() !== "" && estL1.title !== "-";

        if (hasL1ActValidHeader) {
          rows.push({
            estType: "empty",
            actType: "heading",
            actLevel: 1,
            id: `h-l1-act-${smi}-${li}`,
            actHeadingNo: estL1.no,
            actSectionTitle: estL1.title,
            rowPathKey: `main:${mid}|l1:${l1IdForPath}`,
            est: { ...EMPTY_EST_CELLS } as EstCells,
            act: { ...EMPTY_ACT_CELLS } as ActCells,
          });
        }
      }
      cateList.forEach((syncCate: any, ci: number) => {
        const cNo = String(
          pickFirst(syncCate, ["mainCate_no", "mainCateNo", "no"]) ?? "",
        );
        const cName = String(
          pickFirst(syncCate, ["cate_name", "cateName", "name"]) ?? "",
        );
        const estL2 = splitEstHeading(cNo, cName);
        const l2LineNoDisplayAct = estL2.no || listItemDisplayNo(syncCate);
        const hasL3 = getSyncL3ItemsList(syncCate).length > 0;
        const showL2DataRow = cateL2HasLineData(syncCate);
        const c2IdForPath = String(
          pickFirst(syncCate, ["cate_id", "id", "cateId"]) ?? `ci${ci}`,
        );
        if (showL2DataRow) {
          dataNo += 1;
          let syncFlat = l2ObjectToSyncFlat(syncCate);
          const agg = aggregateSyncL3LeavesToL2MoneyFields(syncCate);
          if (agg) {
            syncFlat = {
              ...syncFlat,
              matUnit: agg.matUnit,
              matTotal: agg.matTotal,
              matTotalVat: agg.matTotalVat,
              laborUnit: agg.laborUnit,
              laborTotal: agg.laborTotal,
              laborTotalVat: agg.laborTotalVat,
              pr: "",
              requisition: "",
              po: "",
              poStatus: "",
              supplier: "",
            };
          }
          if (is4) {
            const l1IdMerge = Number(
              pickFirst(cateL1, ["cateL1_id", "id", "mainCateL1_id"]),
            );
            if (
              Number.isFinite(l1IdMerge) &&
              extraByCateL1Id.has(l1IdMerge) &&
              countL2UnderCateL1IdInRealTree(syncList, l1IdMerge) === 1
            ) {
              const extra = extraByCateL1Id.get(l1IdMerge)!;
              const qtyMerge =
                Number(
                  pickFirst(syncCate, [
                    "quantity",
                    "quantityL2",
                    "quantity_l2",
                    "orderQty",
                  ]) ?? 0,
                ) || 0;
              syncFlat = mergeSyncFlatWithOrphanExtra(
                syncFlat,
                extra,
                qtyMerge,
              );
            }
          }
          rows.push({      estType: "empty",
      actType: "data",
            no: dataNo,
                        actMainIndex: smi,
            isActL2CategoryLine: true,
            estNoDisplay: undefined,
            actNoDisplay: l2LineNoDisplayAct,
                        includeEstInLaborTotal: false,
            includeActInLaborTotal: !hasL3,
            rowPathKey: `main:${mid}|l1:${l1IdForPath}|l2:${c2IdForPath}|d`,
            est: { ...EMPTY_EST_CELLS } as EstCells,
            act: syncRowToActCells(syncFlat),
            actRaw: syncRowToActRaw(syncFlat),
          });
        } else {
          const cIdAct = pickFirst(syncCate, ["cate_id", "id", "cateId"]);
          const hasL2ActValidHeader = cIdAct && cIdAct !== 9999999999 && estL2.title.trim() !== "" && estL2.title !== "-";

          if (hasL2ActValidHeader) {
            rows.push({
              estType: "empty",
              actType: "heading",
              actLevel: 2,
              id: `h-l2-act-${smi}-${li}-${ci}-${is4 ? "4" : "3"}`,
              actHeadingNo: l2LineNoDisplayAct,
              actSectionTitle: estL2.title,
              rowPathKey: `main:${mid}|l1:${l1IdForPath}|l2:${c2IdForPath}|h`,
              est: { ...EMPTY_EST_CELLS } as EstCells,
              act: { ...EMPTY_ACT_CELLS } as ActCells,
            });
          }
        }
        const leaves: any[] = getSyncL3ItemsList(syncCate);
        if (leaves.length > 0) {
          leaves.forEach((leaf, leafIdx) => {
            if (mergedLeafKeys.has(orphanLeafMergeKey(leaf))) return;
            dataNo += 1;
            rows.push({      estType: "empty",
      actType: "data",
              no: dataNo,
                            actMainIndex: smi,
              isActL2CategoryLine: false,
              actNoDisplay: listItemDisplayNo(leaf),
                            includeEstInLaborTotal: false,
              includeActInLaborTotal: true,
              rowPathKey: `main:${mid}|l1:${l1IdForPath}|l2:${c2IdForPath}|leaf:${leafRowPathSegment(leaf, leafIdx)}`,
              est: { ...EMPTY_EST_CELLS } as EstCells,
              act: syncRowToActCells(l3ObjectToSyncFlat(leaf)),
              actRaw: syncRowToActRaw(l3ObjectToSyncFlat(leaf)),
            });
          });
        } else if (!showL2DataRow) {
          const syn = getSyncLeafIndependent(syncCate, 0);
          if (syn) {
            dataNo += 1;
            rows.push({      estType: "empty",
      actType: "data",
              no: dataNo,
                            actMainIndex: smi,
              isActL2CategoryLine: false,
              actNoDisplay: listItemDisplayNo(syn),
                            includeEstInLaborTotal: false,
              includeActInLaborTotal: true,
              rowPathKey: `main:${mid}|l1:${l1IdForPath}|l2:${c2IdForPath}|leaf:${leafRowPathSegment(syn, 0)}`,
              est: { ...EMPTY_EST_CELLS } as EstCells,
              act: syncRowToActCells(l3ObjectToSyncFlat(syn)),
              actRaw: syncRowToActRaw(l3ObjectToSyncFlat(syn)),
            });
          }
        }
      });
    });
  });
  return rows;
}

/**
 * รวมแถว BOQ กับ sync — จับคู่ตาม rowPathKey (main|l1|l2|leaf) ตามลำแถวของ sync
 * แทนการ zip ตาม index (เพราะฝั่ง sync มีแถว PO/L3 เพิ่มทำให้คอลัมน์ซ้าย–ขวาเพี้ยน)
 */
function mergeEstActRowsByPathKey(
  boqRows: ComparisonRow[],
  actRows: ComparisonRow[],
): ComparisonRow[] {
  const boqByKey = new Map<string, ComparisonRow>();
  for (const r of boqRows) {
    if (r.rowPathKey) boqByKey.set(r.rowPathKey, r);
  }
  return actRows.map((a, i) => {
    const e = a.rowPathKey ? boqByKey.get(a.rowPathKey) : undefined;
    return {
      id: `zip-${a.rowPathKey ?? i}`,
      rowPathKey: a.rowPathKey,
      estType: e?.estType ?? "empty",
      estLevel: e?.estLevel,
      estHeadingNo: e?.estHeadingNo,
      estSectionTitle: e?.estSectionTitle,
      branchEstTotals: e?.branchEstTotals,
      estNoDisplay: e?.estNoDisplay,
      isEstL2CategoryLine: e?.isEstL2CategoryLine,
      includeEstInLaborTotal: e?.includeEstInLaborTotal,
      estMainIndex: e?.estMainIndex,
      est: e?.est ?? { ...EMPTY_EST_CELLS },
      estRaw: e?.estRaw,
      actType: a.actType,
      actLevel: a.actLevel,
      actHeadingNo: a.actHeadingNo,
      actSectionTitle: a.actSectionTitle,
      branchActTotals: a.branchActTotals,
      actNoDisplay: a.actNoDisplay,
      isActL2CategoryLine: a.isActL2CategoryLine,
      includeActInLaborTotal: a.includeActInLaborTotal,
      actMainIndex: a.actMainIndex,
      act: a.act,
      actRaw: a.actRaw,
      no: e?.no ?? a?.no,
    };
  });
}

/** หาคู่ของหมวด/รายการที่ตรงกัน */
function findMatchByName(name: string, list: any[], nameKeys: string[]): any | null {
  const target = name.trim().toLowerCase();
  if (!target) return null;
  return list.find((item) => {
    const itemName = String(pickFirst(item, nameKeys) ?? "").trim().toLowerCase();
    return itemName === target;
  });
}

function findMatchItem(boqItem: any, syncList: any[]): any | null {
  const boqDesc = String(boqItem?.list_name ?? "").trim().toLowerCase();
  const boqCode = String(boqItem?.ref_productCode ?? "").trim().toLowerCase();
  
  return syncList.find((s) => {
    const sDesc = String(pickFirst(s, ["list_name", "partDescription", "part_description", "ref_productDescription"]) ?? "").trim().toLowerCase();
    const sCode = String(pickFirst(s, ["partNum", "ref_productCode", "product_code"]) ?? "").trim().toLowerCase();
    
    if (boqCode && sCode && boqCode === sCode) return true;
    if (boqDesc && sDesc && boqDesc === sDesc) return true;
    return false;
  });
}

// [buildMergedHierarchicalRows removed — merge ตาม rowPathKey ใน mergeEstActRowsByPathKey]

/**
 * ผลรวมขึ้นหัวข้อทุกระดับ — ฝั่งประมาณการ (BOQ)
 * สแกนลำดับ: แต่ละ heading รวม data ทุกแถวจนกว่าจะเจอ heading ระดับเดียวกันหรือสูงกว่า
 */
function applyBranchEstTotalsToMainHeadings(
  rows: ComparisonRow[],
): ComparisonRow[] {
  return rows.map((row, i) => {
    if (row.estType !== "heading" || row.estLevel === undefined) return row;
    const myLevel = row.estLevel;
    let sumMat = 0;
    let sumLab = 0;
    let hasDescendantData = false;
    for (let j = i + 1; j < rows.length; j++) {
      const next = rows[j];
      if (
        next.estType === "heading" &&
        next.estLevel !== undefined &&
        next.estLevel <= myLevel
      ) {
        break;
      }
      if (next.estType !== "data") continue;
      hasDescendantData = true;
      if (next.includeEstInLaborTotal !== true) continue;
      if (next.estRaw) {
        sumMat += next.estRaw.matTotal;
        sumLab += next.estRaw.laborTotal;
      } else {
        sumMat += parseMoneyCell(String(next.est.matTotal));
        sumLab += parseMoneyCell(String(next.est.laborTotal));
      }
    }
    if (!hasDescendantData) return row;
    return {
      ...row,
      branchEstTotals: branchColsFromSums(sumMat, sumLab),
    };
  });
}

/**
 * ผลรวมขึ้นหัวข้อทุกระดับ — ฝั่งจริง (sync)
 * แสดงเป็น 0.00 เสมอเมื่อมีรายการย่อย (เหมือน ActualMaterialAndLaborCostReport ที่ใช้ cateSumMap/l1SumMap เสมอ)
 */
function applyBranchActTotalsToMainHeadings(
  rows: ComparisonRow[],
): ComparisonRow[] {
  return rows.map((row, i) => {
    if (row.actType !== "heading" || row.actLevel === undefined) return row;
    const myLevel = row.actLevel;
    let sumMat = 0;
    let sumLab = 0;
    let sumMatVat = 0;
    let sumLabVat = 0;
    let hasDescendantData = false;
    for (let j = i + 1; j < rows.length; j++) {
      const next = rows[j];
      if (
        next.actType === "heading" &&
        next.actLevel !== undefined &&
        next.actLevel <= myLevel
      ) {
        break;
      }
      if (next.actType !== "data") continue;
      hasDescendantData = true;
      if (next.includeActInLaborTotal !== true) continue;
      if (next.actRaw) {
        sumMat += next.actRaw.matTotal;
        sumLab += next.actRaw.laborTotal;
        sumMatVat += next.actRaw.matTotalVat;
        sumLabVat += next.actRaw.laborTotalVat;
      } else {
        sumMat += parseMoneyCell(String(next.act.matTotal));
        sumLab += parseMoneyCell(String(next.act.laborTotal));
        sumMatVat += parseMoneyCell(String(next.act.matTotalVat));
        sumLabVat += parseMoneyCell(String(next.act.laborTotalVat));
      }
    }
    if (!hasDescendantData) return row;
    return {
      ...row,
      branchActTotals: {
        ...branchActFromSums(sumMat, sumLab),
        matTotalVat: formatMoneyTh(sumMatVat),
        laborTotalVat: formatMoneyTh(sumLabVat),
      },
    };
  });
}

/** BOQ กับ sync สร้างแถวแยกกัน แล้ว merge ตาม rowPathKey (ลำดับตาม sync เหมือน ActualMaterialAndLaborCostReport) */
function buildHierarchicalComparisonRows(
  apiData: unknown,
  syncRawList: unknown,
): ComparisonRow[] {
  const boqList = Array.isArray(apiData) ? apiData : [];
  const syncList = Array.isArray(syncRawList) ? syncRawList : [];

  const boqRows = buildBoqEstOnlyRows(boqList);
  const actRows = buildSyncActOnlyRows(syncList);

  const rows = mergeEstActRowsByPathKey(boqRows, actRows);

  const rowsWithEstTotals = applyBranchEstTotalsToMainHeadings(rows);
  const rowsWithAllTotals = applyBranchActTotalsToMainHeadings(rowsWithEstTotals);

  return rowsWithAllTotals;
}

/**
 * ดึงรายการหมวดหลักจาก sync-po-v2 — ต้องไม่พึ่ง `success` อย่างเดียว (บาง response ไม่มีฟิลด์นี้
 * แล้ว `!undefined` ทำให้ได้ array ว่างตลอด) และรองรับ data ซ้อนหลายชั้นแบบเดียวกับ ActualMaterialAndLaborCostReport
 */
function parseSyncPoResponseList(response: any): any[] {
  if (response == null) return [];
  if (Array.isArray(response)) return response;

  // ถ้าส่ง success: false และไม่มีข้อมูลเลย ค่อยถือว่าไม่มี
  if (response.success === false && response.data == null) return [];

  const raw = response.data;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    if (Array.isArray(raw.data)) return raw.data;
    const inner = raw.data;
    if (inner && typeof inner === "object" && Array.isArray(inner.data))
      return inner.data;
  }
  return [];
}

/** รายการ L2 ใต้ L1 — รองรับทั้ง l2_items และ children (sync-po-v2 ส่ง children) */
function getSyncL2ItemsList(l1: any): any[] {
  if (l1 == null || typeof l1 !== "object") return [];
  if (Array.isArray(l1.l2_items) && l1.l2_items.length > 0) return l1.l2_items;
  if (Array.isArray(l1.children) && l1.children.length > 0) return l1.children;
  return [];
}

/** รายการ L3 ใต้หมวด L2 — รองรับทั้ง l3_items และ children */
function getSyncL3ItemsList(l2: any): any[] {
  if (l2 == null || typeof l2 !== "object") return [];
  if (Array.isArray(l2.l3_items) && l2.l3_items.length > 0) return l2.l3_items;
  if (Array.isArray(l2.children) && l2.children.length > 0) return l2.children;
  return [];
}

/** หมวดสังเคราะห์เมื่อ PO ไม่จับคู่หมวด BOQ ได้ — ข้อมูลจริงอยู่ที่รายการ PO ใต้ถังนี้ */
function syncMainIsUncategorizedBucket(syncMain: any): boolean {
  const id = Number(pickFirst(syncMain, ["mainCate_id", "mainCateId"]));
  if (Number.isFinite(id) && id === 9999999999) return true;
  const name = String(syncMain?.mainCate_name ?? "");
  return name.includes("ไม่ได้ระบุหมวด");
}

/** remark จาก API มักเป็น mainCate|L1|cate — เช่น "7|8|19" หรือ "0|0|20" เมื่อถูกย้ายไปถังไม่ระบุหมวด */
function parseRemarkTriple(remark: unknown): { a: number; b: number; c: number } | null {
  if (remark == null) return null;
  const parts = String(remark)
    .split("|")
    .map((x) => parseInt(String(x).trim(), 10));
  if (parts.length < 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return { a: parts[0], b: parts[1], c: parts[2] };
}

function orphanLeafMergeKey(leaf: any): string {
  const pn = String(pickFirst(leaf, ["partNum", "part_num"]) ?? "");
  const pref = String(pickFirst(leaf, ["poRef", "po_ref"]) ?? "");
  const amt = String(pickFirst(leaf, ["amount"]) ?? "");
  const pid = String(pickFirst(leaf, ["poId", "po_id"]) ?? "");
  return `${pn}::${pref}::${amt}::${pid}`;
}

function forEachLeafUnderSyncMain(syncMain: any, fn: (leaf: any) => void): void {
  const cateL1List =
    Array.isArray(syncMain?.children) && syncMain.children.length > 0
      ? syncMain.children
      : (syncMain?.l1_items ?? []);
  cateL1List.forEach((l1: any) => {
    getSyncL2ItemsList(l1).forEach((l2: any) => {
      getSyncL3ItemsList(l2).forEach((leaf: any) => fn(leaf));
    });
  });
}

/** นับจำนวนหมวด L2 ใต้ cateL1_id ในต้นไม้ BOQ จริง (ไม่รวมถังไม่ระบุหมวด) */
function countL2UnderCateL1IdInRealTree(syncList: any[], targetL1Id: number): number {
  let n = 0;
  for (const main of syncList) {
    if (syncMainIsUncategorizedBucket(main)) continue;
    const cateL1List =
      Array.isArray(main?.children) && main.children.length > 0
        ? main.children
        : (main?.l1_items ?? []);
    for (const l1 of cateL1List) {
      const id = Number(pickFirst(l1, ["cateL1_id", "id", "mainCateL1_id"]));
      if (id !== targetL1Id) continue;
      n += getSyncL2ItemsList(l1).length;
    }
  }
  return n;
}

type OrphanExtraAgg = {
  matTotal: number;
  matTotalVat: number;
  laborTotal: number;
  laborTotalVat: number;
};

/**
 * รวมยอดจาก PO ในถัง "ไม่ระบุหมวด" ที่ remark เป็น 0|0|<cateL1_id> เข้ากับแถว L2 ใต้ L1 นั้น
 * เมื่อใน BOQ มี L2 ใต้ L1 นั้นเพียงรายการเดียว (ไม่งั้นไม่กระจาย — ปลอดภัยกว่า)
 */
function buildOrphanPoMergePlan(syncList: any[]): {
  extraByCateL1Id: Map<number, OrphanExtraAgg>;
  mergedLeafKeys: Set<string>;
} {
  const extraByCateL1Id = new Map<number, OrphanExtraAgg>();
  const mergedLeafKeys = new Set<string>();
  const byL1 = new Map<number, any[]>();

  for (const main of syncList) {
    if (!syncMainIsUncategorizedBucket(main)) continue;
    forEachLeafUnderSyncMain(main, (leaf) => {
      const triple = parseRemarkTriple(pickFirst(leaf, ["remark", "Remark"]));
      if (!triple || triple.a !== 0 || triple.b !== 0 || triple.c <= 0) return;
      const l1Id = triple.c;
      const arr = byL1.get(l1Id) ?? [];
      arr.push(leaf);
      byL1.set(l1Id, arr);
    });
  }

  for (const [l1Id, leaves] of byL1) {
    if (countL2UnderCateL1IdInRealTree(syncList, l1Id) !== 1) continue;
    let matTotal = 0;
    let matTotalVat = 0;
    let laborTotal = 0;
    let laborTotalVat = 0;
    for (const leaf of leaves) {
      const f = l3ObjectToSyncFlat(leaf);
      matTotal += Number(f.matTotal) || 0;
      matTotalVat += Number(f.matTotalVat) || 0;
      laborTotal += Number(f.laborTotal) || 0;
      laborTotalVat += Number(f.laborTotalVat) || 0;
      mergedLeafKeys.add(orphanLeafMergeKey(leaf));
    }
    extraByCateL1Id.set(l1Id, {
      matTotal,
      matTotalVat,
      laborTotal,
      laborTotalVat,
    });
  }

  return { extraByCateL1Id, mergedLeafKeys };
}

function mergeSyncFlatWithOrphanExtra(
  syncFlat: SyncPoFlatRow,
  extra: OrphanExtraAgg,
  qty: number,
): SyncPoFlatRow {
  const matTotal = Number(syncFlat.matTotal) + extra.matTotal;
  const matTotalVat = Number(syncFlat.matTotalVat ?? 0) + extra.matTotalVat;
  const laborTotal = Number(syncFlat.laborTotal) + extra.laborTotal;
  const laborTotalVat = Number(syncFlat.laborTotalVat ?? 0) + extra.laborTotalVat;
  const q = qty > 0 ? qty : 0;
  return {
    ...syncFlat,
    matUnit: q > 0 ? matTotal / q : syncFlat.matUnit,
    matTotal,
    matTotalVat,
    laborUnit: q > 0 ? laborTotal / q : syncFlat.laborUnit,
    laborTotal,
    laborTotalVat,
  };
}


function computeTotalsFromRows(rows: ComparisonRow[]): {
  estimatedMaterialSum: string;
  estimatedLaborSum: string;
  actualMaterialSum: string;
  actualMaterialVatSum: string;
  actualLaborSum: string;
  actualLaborVatSum: string;
} {
  const estMat = rows.reduce((s, row) => {
    if (row.estType !== "data" || row.includeEstInLaborTotal === false) return s;
    return s + (row.estRaw?.matTotal ?? parseMoneyCell(String(row.est.matTotal)));
  }, 0);
  const estLabor = rows.reduce((s, row) => {
    if (row.estType !== "data" || row.includeEstInLaborTotal === false) return s;
    return s + (row.estRaw?.laborTotal ?? parseMoneyCell(String(row.est.laborTotal)));
  }, 0);
  const actMat = rows.reduce((s, row) => {
    if (row.actType !== "data" || row.includeActInLaborTotal === false) return s;
    return s + (row.actRaw?.matTotal ?? parseMoneyCell(String(row.act.matTotal)));
  }, 0);
  const actMatVat = rows.reduce((s, row) => {
    if (row.actType !== "data" || row.includeActInLaborTotal === false) return s;
    return s + (row.actRaw?.matTotalVat ?? parseMoneyCell(String(row.act.matTotalVat)));
  }, 0);
  const actLabor = rows.reduce((s, row) => {
    if (row.actType !== "data" || row.includeActInLaborTotal === false) return s;
    return s + (row.actRaw?.laborTotal ?? parseMoneyCell(String(row.act.laborTotal)));
  }, 0);
  const actLaborVat = rows.reduce((s, row) => {
    if (row.actType !== "data" || row.includeActInLaborTotal === false) return s;
    return s + (row.actRaw?.laborTotalVat ?? parseMoneyCell(String(row.act.laborTotalVat)));
  }, 0);
  return {
    estimatedMaterialSum: formatMoneyTh(estMat),
    estimatedLaborSum: formatMoneyTh(estLabor),
    actualMaterialSum: formatMoneyTh(actMat),
    actualMaterialVatSum: formatMoneyTh(actMatVat),
    actualLaborSum: formatMoneyTh(actLabor),
    actualLaborVatSum: formatMoneyTh(actLaborVat),
  };
};

function computeExpenseSummary(
  totalEstBudget: number,
  totalActExpense: number,
): ExpenseSummaryState {
  const diff = totalEstBudget - totalActExpense;
  const pct = totalEstBudget > 0 ? (Math.abs(diff) / totalEstBudget) * 100 : 0;
  return {
    estimated: formatMoneyTh(totalEstBudget),
    actual: formatMoneyTh(totalActExpense),
    profitLossAmount: formatMoneyTh(Math.abs(diff)),
    isProfit: diff > 0,
    isLoss: diff < 0,
    percent: pct.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    kpiPass: totalActExpense <= totalEstBudget,
  };
}

const DEFAULT_EXPENSE_SUMMARY: ExpenseSummaryState = computeExpenseSummary(0, 0);

const cellBorder = "border border-gray-400 px-1.5 py-1";
/** เส้นขั้นแนวตั้งหลังคอลัมน์ No. */
const noColDivider =
  "border-r-2 border-gray-500 dark:border-gray-400";
/** ยกเลิก position:sticky ของคอลัมน์สุดท้ายจาก globals.css */
const tableScrollWrapClass =
  "notFixedColumn overflow-x-auto rounded-lg border border-gray-300 bg-white shadow-sm";
/** หัวแถวบน (No. + ชื่อบัญชีทั้งสอง) — ใช้เทา ไม่ใช้ rose เพราะ rose-100 เป็นชมพู/แดงอ่อน */
const bgTopSectionTitle = "bg-gray-200";
/** rose-100 — ใช้กับ forceLastThBg เพราะ globals.css บังคับ th:last-child เป็นสีเทา */
const ROSE_100 = "#ffe4e6";
const roseHeaderTh = "expenses-rose-header";

function headingRowClass(level: 0 | 1 | 2): string {
  if (level === 0) return "bg-cyan-100 font-semibold text-gray-900";
  if (level === 1) return "bg-cyan-50 font-medium text-gray-900";
  return "bg-slate-50/90 font-medium text-gray-800";
}

/** สีพื้นหลังหัวแถวฝั่งค่าใช้จ่ายจริง (ตารางขวา) — เหลืองแทน cyan */
function headingRowClassAct(level: 0 | 1 | 2): string {
  if (level === 0) return "font-semibold text-gray-900";
  if (level === 1) return "font-medium text-gray-900";
  return "bg-slate-50/90 font-medium text-gray-800";
}

function headingRowActBgStyle(level: 0 | 1 | 2): CSSProperties {
  if (level === 0) return { backgroundColor: "#fff085", "--force-bg": "#fff085" } as CSSProperties;
  if (level === 1) return { backgroundColor: "#fef2c6", "--force-bg": "#fef2c6" } as CSSProperties;
  return {};
}

function headingPadClass(level: 0 | 1 | 2): string {
  if (level === 0) return "pl-2";
  if (level === 1) return "pl-3";
  return "pl-5";
}

function EstimatedVsActualTable({
  hasData,
  loading,
  rows,
  totals,
}: {
  hasData: boolean;
  loading: boolean;
  rows: ComparisonRow[];
  totals: {
    estimatedMaterialSum: string;
    estimatedLaborSum: string;
    actualMaterialSum: string;
    actualMaterialVatSum: string;
    actualLaborSum: string;
    actualLaborVatSum: string;
  };
}) {
  const hasDataRows = rows.some((r) => r.estType === "data" || r.actType === "data");
  return (
    <div className={tableScrollWrapClass}>
      <table className="expenses-by-project-pdf-table w-full min-w-[1300px] border-collapse text-[11px] text-black">
        <thead>
          <tr>
            <th
              className={`${cellBorder} ${noColDivider} w-10 ${bgTopSectionTitle} text-center align-middle text-xs font-semibold`}
              rowSpan={3}
            >
              No.
            </th>
            <th
              className={`${cellBorder} ${bgTopSectionTitle} px-2 py-2 text-center text-xs font-semibold`}
              colSpan={7}
            >
              บัญชีแสดงรายการค่าวัสดุและแรงงานประมาณการ
            </th>
            <th
              className={`${cellBorder} ${noColDivider} w-10 ${bgTopSectionTitle} text-center align-middle text-xs font-semibold`}
              rowSpan={3}
            >
              No.
            </th>
            <th
              className={`${cellBorder} ${bgTopSectionTitle} forceLastThBg px-2 py-2 text-center text-xs font-semibold`}
              colSpan={11}
              style={{ "--force-bg": "#e4e7ec" } as CSSProperties}
            >
              บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง
            </th>
          </tr>
          <tr>
            <th
              className={`${cellBorder} min-w-[220px] bg-sky-100 text-center font-semibold`}
              rowSpan={2}
            >
              รายการ
            </th>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              rowSpan={2}
            >
              ปริมาณ
            </th>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              rowSpan={2}
            >
              หน่วย
            </th>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              colSpan={2}
            >
              ค่าวัสดุ
            </th>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              colSpan={2}
            >
              ราคาค่าแรง
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} min-w-[220px] bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              รายการ
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              ปริมาณ
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              หน่วย
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              colSpan={3}
            >
              ค่าวัสดุ
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              colSpan={3}
            >
              ราคาค่าแรง
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              ผลรวมทั้งสิ้น
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} forceLastThBg min-w-[160px] bg-rose-100 text-center font-semibold`}
              rowSpan={2}
              style={{ "--force-bg": ROSE_100 } as CSSProperties}
            >
              คำอธิบาย
            </th>
          </tr>
          <tr>
            <th className={`${cellBorder} bg-sky-100 text-center`}>หน่วยละ</th>
            <th className={`${cellBorder} bg-sky-100 text-center`}>รวม</th>
            <th className={`${cellBorder} bg-sky-100 text-center`}>หน่วยละ</th>
            <th className={`${cellBorder} bg-sky-100 text-center`}>รวม</th>
            <th className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center`}>
              หน่วยละ
            </th>
            <th className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center`}>
              รวม
            </th>
            <th className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center`}>
              รวม+vat
            </th>
            <th className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center`}>
              หน่วยละ
            </th>
            <th className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center`}>
              รวม
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} forceLastThBg bg-rose-100 text-center`}
              style={{ "--force-bg": ROSE_100 } as CSSProperties}
            >
              รวม+vat
            </th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td
                className={`${cellBorder} py-12 text-center text-sm text-gray-500`}
                colSpan={20}
              >
                กำลังโหลดข้อมูล...
              </td>
            </tr>
          )}
          {!loading &&
            hasData &&
            rows.length > 0 &&
            rows.map((row) => (
              <tr key={row.id}>
                {row.estType === "heading" ? (
                  <>
                    <td className={`${cellBorder} ${noColDivider} text-center text-xs tabular-nums ${headingRowClass(row.estLevel!)}`}>
                      {row.estHeadingNo || ""}
                    </td>
                    <td className={`${cellBorder} text-left ${headingPadClass(row.estLevel!)} ${headingRowClass(row.estLevel!)}`}>
                      {row.estSectionTitle}
                    </td>
                    {row.branchEstTotals ? (
                      <>
                        <td className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.estLevel!)}`}>
                          {row.branchEstTotals.qty || ""}
                        </td>
                        <td className={`${cellBorder} text-center ${headingRowClass(row.estLevel!)}`}>
                          {row.branchEstTotals.unit || ""}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.estLevel!)}`}>
                          {row.branchEstTotals.matUnit || "-"}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClass(row.estLevel!)}`}>
                          {row.branchEstTotals.matTotal}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.estLevel!)}`}>
                          {row.branchEstTotals.laborUnit || "-"}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClass(row.estLevel!)}`}>
                          {row.branchEstTotals.laborTotal}
                        </td>
                      </>
                    ) : (
                      Array.from({ length: 6 }).map((_, i) => <td key={`${row.id}-est-hf-${i}`} className={`${cellBorder} ${headingRowClass(row.estLevel!)}`} aria-hidden />)
                    )}
                  </>
                ) : row.estType === "data" ? (
                  <>
                    <td className={`${cellBorder} ${noColDivider} ${row.isEstL2CategoryLine ? "text-center text-xs tabular-nums text-cyan-900" : "bg-white text-center text-xs tabular-nums text-[#555]"}`}>
                      {row.estNoDisplay ?? ""}
                    </td>
                    <ComparisonLeafDescCell
                      borderClass={cellBorder}
                      desc={row.est.desc}
                      detailLine={row.est.descDetailLine}
                      supplierLine={row.est.blueDescLine}
                      variant={row.isEstL2CategoryLine ? "l2Category" : "leaf"}
                    />
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.qty}</td>
                    <td className={`${cellBorder} text-center ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.unit}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.matUnit}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.matTotal}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.laborUnit}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isEstL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.est.laborTotal}</td>
                  </>
                ) : (
                  Array.from({ length: 8 }).map((_, i) => <td key={`${row.id}-est-e-${i}`} className={`${cellBorder} ${i === 0 ? noColDivider : ''}`} aria-hidden />)
                )}

                {row.actType === "heading" ? (
                  <>
                    <td className={`${cellBorder} ${noColDivider} text-center text-xs tabular-nums ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                      {row.actHeadingNo || ""}
                    </td>
                    <td className={`${cellBorder} text-left ${headingPadClass(row.actLevel!)} ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                      {row.actSectionTitle}
                    </td>
                    {row.branchActTotals ? (
                      <>
                        <td className={`${cellBorder} text-right tabular-nums ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {row.branchActTotals.qty || ""}
                        </td>
                        <td className={`${cellBorder} text-center ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {row.branchActTotals.unit || ""}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {row.branchActTotals.matUnit || "-"}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {row.branchActTotals.matTotal}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {row.branchActTotals.matTotalVat}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {row.branchActTotals.laborUnit || "-"}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {row.branchActTotals.laborTotal}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {row.branchActTotals.laborTotalVat}
                        </td>
                        <td className={`${cellBorder} text-right tabular-nums font-bold ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)}>
                          {formatMoneyTh(parseMoneyCell(row.branchActTotals.matTotalVat) + parseMoneyCell(row.branchActTotals.laborTotalVat))}
                        </td>
                        <td className={`${cellBorder} forceLastThBg ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)} />
                      </>
                    ) : (
                      Array.from({ length: 10 }).map((_, i) => <td key={`${row.id}-act-hf-${i}`} className={`${cellBorder} ${i === 9 ? "forceLastThBg" : ""} ${headingRowClassAct(row.actLevel!)}`} style={headingRowActBgStyle(row.actLevel!)} aria-hidden />)
                    )}
                  </>
                ) : row.actType === "data" ? (
                  <>
                    <td className={`${cellBorder} ${noColDivider} ${row.isActL2CategoryLine ? "text-center text-xs tabular-nums text-cyan-900" : "bg-white text-center text-xs tabular-nums text-[#555]"}`}>
                      {row.actNoDisplay ?? ""}
                    </td>
                    <ComparisonLeafDescCell
                      borderClass={cellBorder}
                      desc={row.act.desc}
                      detailLine={row.act.descDetailLine}
                      supplierLine={row.act.blueDescLine}
                      blueLineClassName="text-[#001feb]"
                      variant={row.isActL2CategoryLine ? "l2Category" : "leaf"}
                    />
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.qty}</td>
                    <td className={`${cellBorder} text-center ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.unit}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.matUnit}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.matTotal}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.matTotalVat}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.laborUnit}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.laborTotal}</td>
                    <td className={`${cellBorder} text-right tabular-nums ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>{row.act.laborTotalVat}</td>
                    <td className={`${cellBorder} text-right tabular-nums font-medium ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>
                      {formatMoneyTh(parseMoneyCell(row.act.matTotalVat) + parseMoneyCell(row.act.laborTotalVat))}
                    </td>
                    <td className={`${cellBorder} text-left text-[10px] forceLastThBg ${row.isActL2CategoryLine ? 'text-[#444]' : 'text-[#777]'}`}>
                      <div className="flex flex-col gap-0.5 leading-tight">
                        {row.act.pr && row.act.pr !== "-" && (
                          <span className="text-[#777]">PR: {row.act.pr}</span>
                        )}
                        {row.act.requisition && row.act.requisition !== "-" && (
                          <span className="text-[#777]">ใบเบิก: {row.act.requisition}</span>
                        )}
                        {row.act.po && row.act.po !== "-" && (
                          <span className="text-[#777]">PO: {row.act.po}</span>
                        )}
                        {row.act.poStatus && row.act.poStatus !== "-" && (
                          <span className="text-orange-500 text-[9px] font-medium">{row.act.poStatus}</span>
                        )}
                        {row.act.supplier && row.act.supplier !== "-" && (
                          <span className="text-[#001feb]">{row.act.supplier}</span>
                        )}
                      </div>
                    </td>
                  </>
                ) : (
                  Array.from({ length: 12 }).map((_, i) => <td key={`${row.id}-act-e-${i}`} className={`${cellBorder} ${i === 0 ? noColDivider : ''} ${i === 11 ? 'forceLastThBg' : ''}`} aria-hidden />)
                )}
              </tr>
            ))}
          {!loading &&
            hasData &&
            rows.length > 0 &&
            !hasDataRows && (
              <tr>
                <td
                  className={`${cellBorder} py-6 text-center text-sm text-amber-800 bg-amber-50`}
                  colSpan={20}
                >
                  มีโครงหมวดแต่ไม่มีรายการย่อย (list) ในข้อมูลที่ดึงได้
                </td>
              </tr>
            )}
        </tbody>
        {hasData && !loading && hasDataRows && (
          <tfoot>
            <tr className="font-bold text-black">
              <td className={`${cellBorder} ${noColDivider} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100 text-right`}>
                รวมค่าใช้จ่าย
              </td>
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}>
                {totals.estimatedMaterialSum}
              </td>
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}>
                {totals.estimatedLaborSum}
              </td>
              <td className={`${cellBorder} ${noColDivider} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100 text-right`}>
                รวมค่าใช้จ่าย
              </td>
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}>
                {totals.actualMaterialSum}
              </td>
              <td className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}>
                {totals.actualMaterialVatSum}
              </td>
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}>
                {totals.actualLaborSum}
              </td>
              <td className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}>
                {totals.actualLaborVatSum}
              </td>
              <td className={`${cellBorder} !bg-gray-100 text-right tabular-nums font-bold`}>
                {formatMoneyTh(
                  parseMoneyCell(totals.actualMaterialVatSum) +
                    parseMoneyCell(totals.actualLaborVatSum),
                )}
              </td>
              <td
                className={`${cellBorder} forceLastThBg !bg-gray-100`}
                style={
                  {
                    "--force-bg": "#f3f4f7",
                  } as CSSProperties
                }
              />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

const summaryInputClass =
  "w-full min-w-0 rounded border border-gray-400 bg-white px-2 py-1.5 text-right tabular-nums text-sm text-black dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100";

/** คอลัมน์หน่วยกว้างคงที่ — ถ้าเป็น auto ความกว้าง «บาท» vs «%» ต่างกันทำให้คอลัมน์ input เลื่อนไม่ตรงแถว */
const summaryGridRow =
  "grid grid-cols-[minmax(0,1fr)_11rem_3rem] items-center gap-x-2 gap-y-1";

function ProjectExpenseSummaryBox({
  expenseSummary,
}: {
  expenseSummary: ExpenseSummaryState;
}) {
  return (
    <div className="mt-6 w-[40%] min-w-0 max-w-full rounded-lg border bg-white p-4 text-sm text-black shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 max-md:w-full">
      <h3 className="mb-4 font-bold underline">สรุปค่าใช้จ่ายโครงการ</h3>
      <div className="flex flex-col gap-3">
        <div className={summaryGridRow}>
          <span className="min-w-0 whitespace-nowrap text-right">งบประมาณการ</span>
          <input
            readOnly
            className={summaryInputClass}
            value={expenseSummary.estimated}
            aria-label="งบประมาณการ"
          />
          <span className="min-w-0 whitespace-nowrap text-left text-gray-700 dark:text-gray-300">
            บาท
          </span>
        </div>
        <div className={summaryGridRow}>
          <span className="min-w-0 whitespace-nowrap text-right">ค่าใช้จ่ายจริง</span>
          <input
            readOnly
            className={summaryInputClass}
            value={expenseSummary.actual}
            aria-label="ค่าใช้จ่ายจริง"
          />
          <span className="min-w-0 whitespace-nowrap text-left text-gray-700 dark:text-gray-300">
            บาท
          </span>
        </div>
        <div className={summaryGridRow}>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-3">
            <label className="flex cursor-default items-center gap-1.5">
              <input
                type="checkbox"
                checked={expenseSummary.isProfit}
                disabled
                className="rounded border-gray-400 disabled:opacity-100"
                aria-label="กำไร"
              />
              กำไร
            </label>
            <label className="flex cursor-default items-center gap-1.5">
              <input
                type="checkbox"
                checked={expenseSummary.isLoss}
                disabled
                className="rounded border-gray-400 disabled:opacity-100"
                aria-label="ขาดทุน"
              />
              ขาดทุน
            </label>
          </div>
          <input
            readOnly
            className={summaryInputClass}
            value={expenseSummary.profitLossAmount}
            aria-label="กำไรขาดทุน จำนวนเงิน"
          />
          <span className="min-w-0 whitespace-nowrap text-left text-gray-700 dark:text-gray-300">
            บาท
          </span>
        </div>
        <div className={summaryGridRow}>
          <span className="min-w-0 whitespace-nowrap text-right">คิดเป็น</span>
          <input
            readOnly
            className={summaryInputClass}
            value={expenseSummary.percent}
            aria-label="คิดเป็นเปอร์เซ็นต์"
          />
          <span className="min-w-0 whitespace-nowrap text-left text-gray-700 dark:text-gray-300">
            %
          </span>
        </div>
        <div className={summaryGridRow}>
          <span className="min-w-0 font-medium whitespace-nowrap text-right">
            สรุป KPI โครงการ
          </span>
          <div className="col-span-2 flex flex-wrap items-center justify-start gap-4">
            <label className="flex cursor-default items-center gap-1.5">
              <input
                type="checkbox"
                checked={expenseSummary.kpiPass}
                disabled
                className="rounded border-gray-400 disabled:opacity-100"
                aria-label="KPI ผ่าน"
              />
              ผ่าน
            </label>
            <label className="flex cursor-default items-center gap-1.5">
              <input
                type="checkbox"
                checked={!expenseSummary.kpiPass}
                disabled
                className="rounded border-gray-400 disabled:opacity-100"
                aria-label="KPI ไม่ผ่าน"
              />
              ไม่ผ่าน
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

const EMPTY_TOTALS = {
  estimatedMaterialSum: formatMoneyTh(0),
  estimatedLaborSum: formatMoneyTh(0),
  actualMaterialSum: formatMoneyTh(0),
  actualMaterialVatSum: formatMoneyTh(0),
  actualLaborSum: formatMoneyTh(0),
  actualLaborVatSum: formatMoneyTh(0),
};

export default function monthlyIncomeByWorker() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [serviceReqId, setServiceReqId] = useState<string>("");
  const [selectedTicket, setSelectedTicket] =
    useState<SingleValue<TicketSelectOption>>(null);
  /** แสดงใน «รายละเอียด» เฉพาะหลังกดค้นหาสำเร็จ (ไม่อัปเดตแค่เปลี่ยน dropdown) */
  const [detailsTicket, setDetailsTicket] =
    useState<TicketSelectOption | null>(null);
  const [comparisonRows, setComparisonRows] = useState<ComparisonRow[]>([]);
  const [comparisonTotals, setComparisonTotals] = useState(EMPTY_TOTALS);
  const [expenseSummaryState, setExpenseSummaryState] =
    useState<ExpenseSummaryState>(DEFAULT_EXPENSE_SUMMARY);
  const [isExpensePdfOpen, setIsExpensePdfOpen] = useState(false);
  /** react-select เรนเดอร์ aria-activedescendant ไม่ตรง SSR/client — โหลดหลัง mount */
  const [asyncSelectMounted, setAsyncSelectMounted] = useState(false);
  useEffect(() => {
    setAsyncSelectMounted(true);
  }, []);

  const handleOpenPrintModal = () => {
    if (!detailsTicket || !data) {
      Swal.fire("แจ้งเตือน", "กรุณาค้นหาข้อมูลก่อนส่งออก PDF", "warning");
      return;
    }
    setIsExpensePdfOpen(true);
  };

  const fetchData = async () => {
    if (!serviceReqId || !selectedTicket) {
      Swal.fire({
        title: "แจ้งเตือน",
        text: "กรุณาเลือกเลขที่แจ้งซ่อม",
        icon: "warning",
        confirmButtonText: "ตกลง",
      });
      return;
    }
    const ticketSnapshot = selectedTicket;
    const sid = serviceReqId;
    try {
      setLoading(true);
      const [incomeSettled, boqSettled, syncSettled, detailSettled] = await Promise.allSettled([
        Promise.resolve({
          year: new Date().getFullYear().toString(),
          months: [],
          employees: [],
          summary: { monthly_days: {}, monthly_cost: {}, total_days: 0, total_cost: 0 },
        } as Data),
        callApi<any>(
          `${API_BASE_URL}/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(sid)}`,
          "GET",
        ),
        callApi<any>(`${API_BASE_URL}/v1/maintenance-plan/sync-po-v2`, "POST", {
          in_cache: true,
          serviceReq_id: sid,
        }),
        callApi<any>(
          `${API_BASE_URL}/v1/brc/management-list-by-servicereq_id/${sid}`,
          "GET",
        ),
      ]);

      if (incomeSettled.status === "fulfilled" && incomeSettled.value) {
        setData(incomeSettled.value);
      } else {
        setData(null);
      }
      setDetailsTicket(ticketSnapshot);

      let boqPayload: unknown = [];
      if (boqSettled.status === "fulfilled") {
        const v = boqSettled.value as { data?: unknown };
        boqPayload = v?.data ?? boqSettled.value;
      }

      let syncRawList: unknown[] = [];
      if (syncSettled.status === "fulfilled") {
        syncRawList = parseSyncPoResponseList(syncSettled.value);
      }

      const rows = buildHierarchicalComparisonRows(
        Array.isArray(boqPayload) ? boqPayload : [],
        syncRawList,
      );
      setComparisonRows(rows);
      const totals = computeTotalsFromRows(rows);
      setComparisonTotals(totals);

      // ดึงยอดรวมจาก API รายละเอียดโครงการมาแสดงแทนการคำนวณหน้าบ้าน
      let totalEstBudget = 0;
      let totalActExpense = 0;

      if (detailSettled.status === "fulfilled" && detailSettled.value) {
        const detail = detailSettled.value;
        totalEstBudget = Number(detail.estimated_cost || 0);
        totalActExpense = Number(detail.actual_cost || 0);
      } else {
        // Fallback เป็นการคำนวณจากตารางด้านบนหาก API ผิดพลาด
        totalEstBudget =
          parseMoneyCell(totals.estimatedMaterialSum) +
          parseMoneyCell(totals.estimatedLaborSum);
        totalActExpense =
          parseMoneyCell(totals.actualMaterialVatSum) +
          parseMoneyCell(totals.actualLaborVatSum);
      }

      setExpenseSummaryState(
        computeExpenseSummary(totalEstBudget, totalActExpense),
      );
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetForm = () => {
    setServiceReqId("");
    setSelectedTicket(null);
    setDetailsTicket(null);
    setData(null);
    setComparisonRows([]);
    setComparisonTotals(EMPTY_TOTALS);
    setExpenseSummaryState(DEFAULT_EXPENSE_SUMMARY);
  };

  const loadTicketOptions = (
    inputValue: string,
    callback: (options: TicketSelectOption[]) => void,
  ) => {
    callApi<any>(`${API_BASE_URL}/v1/select/serviceReq-repair-number`, "POST", {
      search: inputValue,
      length: "-1",
    })
      .then((res) => {
        const list = Array.isArray(res) ? res : [];
        const options: TicketSelectOption[] = list.map((item: any) => ({
          ...item,
          value: item.serviceReq_id,
          label: `${item.ticket_no} | ${item.problem_detail ?? ""}`,
        }));
        callback(options);
      })
      .catch(() => callback([]));
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายงานค่าวัสดุและค่าแรงตามค่าใช้จ่ายจริง (แยกตามโครงการ)"
        pageName={["รายงานงานซ่อมอาคารและก่อสร้าง", "รายงานค่าวัสดุและค่าแรงตามค่าใช้จ่ายจริง (แยกตามโครงการ)"]}
        paths={["", ""]}
      />

      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter Form */}
        <div className="rounded-lg border border-gray-100 bg-gray-50 px-6 py-4 text-sm shadow-sm dark:bg-gray-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchData();
            }}
          >
            <div className="flex flex-col md:flex-row md:items-end gap-3">
              <div className="flex-1 md:max-w-xl">
                <Label>เลขที่แจ้งซ่อม</Label>
                {asyncSelectMounted ? (
                  <AsyncSelect<TicketSelectOption, false>
                    cacheOptions
                    defaultOptions
                    loadOptions={loadTicketOptions}
                    onChange={(option) => {
                      setServiceReqId(option?.value ?? "");
                      setSelectedTicket(option);
                      setDetailsTicket(null);
                      setData(null);
                      setComparisonRows([]);
                      setComparisonTotals(EMPTY_TOTALS);
                      setExpenseSummaryState(DEFAULT_EXPENSE_SUMMARY);
                    }}
                    value={selectedTicket}
                    placeholder="เลือกหรือค้นหาเลขที่แจ้งซ่อม"
                    isClearable
                    styles={customStyles}
                    menuPortalTarget={document.body}
                  />
                ) : (
                  <div
                    className="h-[44px] w-full rounded-md border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900"
                    aria-hidden
                  />
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={loading || !selectedTicket}
                  className="flex h-[44px] items-center justify-center gap-2 rounded-md bg-blue-600 px-6 py-2 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-4 w-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                    />
                  </svg>
                  ค้นหา
                </button>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="flex h-[44px] w-fit items-center justify-center gap-2 rounded-md bg-orange-500 px-4 py-2 text-white transition hover:bg-orange-600"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                  <span className="text-sm whitespace-nowrap">ล้างค่า</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Data Display */}
        <div className="pt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-xl font-semibold">
              รายงานค่าวัสดุและค่าแรงตามค่าใช้จ่ายจริง (แยกตามโครงการ) ประจำเดือน
            </h2>
              <button
              type="button"
                onClick={handleOpenPrintModal}
              disabled={loading || !detailsTicket || !data}
              className="rounded bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                Download PDF
              </button>
          </div>

          {detailsTicket && (
            <div className="my-2 overflow-x-auto rounded-lg border px-2 py-2 shadow-sm">
              <h2 className="text-xl font-bold">รายละเอียด</h2>
              <p>
                <span className="font-semibold">โครงการ :</span>{" "}
                {detailsTicket.ticket_no?.trim() || "-"} |{" "}
                {detailsTicket.problem_detail?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">อุปกรณ์ :</span>{" "}
                {detailsTicket.EquipID?.trim() || "-"} |{" "}
                {detailsTicket.EquipDescription?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">สถานที่ :</span>{" "}
                {detailsTicket.EquipLocation?.trim() ||
                  detailsTicket.equip_location?.trim() ||
                  detailsTicket.fullAddress?.trim() ||
                  "-"}
              </p>
              <p>
                <span className="font-semibold">พนักงานบริหารโครงการ :</span>{" "}
                {detailsTicket.engineerName?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">ผู้ควบคุมงาน :</span>{" "}
                {detailsTicket.foremanName?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">หัวหน้าช่าง :</span>{" "}
                {detailsTicket.head_technician?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">ผู้รับเหมา :</span> -
              </p>
              <p>
                <span className="font-semibold">บริษัท :</span>{" "}
                {detailsTicket.supplier_name?.trim() ||
                  detailsTicket.supplierName?.trim() ||
                  detailsTicket.company_name?.trim() ||
                  "-"}
              </p>
            </div>
          )}

          <EstimatedVsActualTable
            hasData={!!data}
            loading={loading}
            rows={comparisonRows}
            totals={comparisonTotals}
          />
          {detailsTicket && (
            <ProjectExpenseSummaryBox expenseSummary={expenseSummaryState} />
          )}
        </div>
      </div>

      <ExpensesByProjectPrintModal
        isOpen={isExpensePdfOpen}
        onClose={() => setIsExpensePdfOpen(false)}
        yearBe={
          data?.year
            ? parseInt(String(data.year), 10) + 543
            : new Date().getFullYear() + 543
        }
        ticket={detailsTicket}
        rows={comparisonRows}
        totals={comparisonTotals}
        expenseSummary={expenseSummaryState}
      />
    </div>
  );
}
