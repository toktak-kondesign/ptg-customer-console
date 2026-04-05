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
type BranchHeadingColTotals = {
  qty: string;
  unit: string;
  matUnit: string;
  matTotal: string;
  laborUnit: string;
  laborTotal: string;
};

type BranchActHeadingColTotals = BranchHeadingColTotals & {
  pr: string;
  requisition: string;
  po: string;
  supplier: string;
};

/** แถวเปรียบเทียบประมาณการ (BOQ sum-all) / จริง (sync-po-v2) */
type ComparisonRow =
  | {
      rowType: "heading";
      level: 0 | 1 | 2;
      id: string;
      /** เลขข้อ BOQ — แสดงในคอลัมน์ No. ซ้าย (ไม่รวมในรายการ) */
      estHeadingNo: string;
      /** ชื่อหมวดฝั่งประมาณการอย่างเดียว */
      estSectionTitle: string;
      /** เลขข้อฝั่งจริงถ้ามี (มักว่างถ้า API ส่งแค่ชื่อ) */
      actHeadingNo: string;
      /** ชื่อหมวดฝั่งจริง */
      actSectionTitle: string;
      /** ระดับ main (level 0): ผลรวมจากรายการย่อยในหมวด — แสดงที่คอลัมน์ รวม ค่าวัสดุ / รวม ค่าแรง */
      branchEstTotals?: BranchHeadingColTotals;
      branchActTotals?: BranchActHeadingColTotals;
    }
  | {
      rowType: "data";
  no: number;
      /** อ้างอิง main ตัวที่เท่าไร (ใช้รวมยอดขึ้นหมวดหลัก) */
      mainIndex: number;
      /** แถวหมวด L2 มีเลขใน No. — แสดงเหมือน child row ในตารางประมาณการหลัก */
      isL2CategoryLine?: boolean;
      estNoDisplay?: string;
      actNoDisplay?: string;
      /** false = แสดงตัวเลขแต่ไม่รวมในแถวรวม (กรณีมีรายการ L3 ย่อย กันซ้ำกับผลรวมจาก list) */
      includeInLaborTotal?: boolean;
      /** แยกฝั่งประมาณการ/จริงเมื่อ zip แถวจาก 2 ต้นทาง — ถ้าไม่ระบุใช้ includeInLaborTotal ร่วมกัน */
      includeEstInLaborTotal?: boolean;
      includeActInLaborTotal?: boolean;
      /** ดัชนีหมวดหลักฝั่ง sync (ค่าใช้จ่ายจริง) — ใช้รวมยอดขึ้นหัวข้อหลักฝั่งขวา */
      mainIndexAct?: number;
  est: {
    desc: string;
        /** บรรทัดรองใต้ชื่อ (รหัสสินค้า | คำอธิบาย) แบบตารางประมาณการหลัก */
        descDetailLine?: string;
        /** คำอธิบาย (description / หลัง | ใน supplierName) — ใต้บรรทัดส้ม สีน้ำเงิน */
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
        /** ผู้จัดหา/รหัสเต็ม (คอลัมน์ท้าย) */
    supplier: string;
        /** คำอธิบายใต้บรรทัดส้ม — ตรงตารางตัวอย่าง */
        blueDescLine?: string;
      };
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

type BoqFlatRow = {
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
};

type SyncPoFlatRow = BoqFlatRow & {
  pr: string;
  requisition: string;
  po: string;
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
 * (ไม่ใช่การตัดท้ายบรรทัดส้ม — บรรทัดส้มมาจาก purchaseCompanyCode | ref_productCode | ref_productDescription แยกต่างหาก)
 */
function estimateTableStyleDescriptionLine(obj: any): string {
  if (obj == null || typeof obj !== "object") return "";
  let itemDescription = obj?.description ? String(obj.description) : "";
  const supplierNameRaw = obj?.supplierName ?? obj?.supplier_name;
  if (
    supplierNameRaw != null &&
    supplierNameRaw !== undefined &&
    String(supplierNameRaw).includes(" | ")
  ) {
    const part = String(supplierNameRaw).split(" | ")[1];
    if (part) itemDescription = part.trim();
  }
  return itemDescription.trim();
}

/**
 * บรรทัดสีน้ำเงิน ฝั่ง maintenance-plan/sync-po-v2 — ให้ตรง ActualMaterialAndLaborCostReport:
 * ใช้ supplierName เต็มสตริงก่อน; ถ้าไม่มี ค่อย fallback เป็น logic เดียวกับตารางประมาณการ
 */
function syncPoV2BlueDescLine(obj: any): string {
  if (obj == null || typeof obj !== "object") return "";
  const raw = obj?.supplierName ?? obj?.supplier_name;
  if (raw != null && raw !== undefined) {
    const s = String(raw).trim();
    if (s) return s;
  }
  return estimateTableStyleDescriptionLine(obj);
}

/** บรรทัดวงเล็บใต้ชื่อรายการ — ให้สอดคล้อง EstimatedExpenseTable (PTG | part | คำอธิบาย) */
function buildPartDetailParenLine(obj: any): string | undefined {
  if (obj == null || typeof obj !== "object") return undefined;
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
  const parts = [code, part, prod].filter((s) => s !== "");
  if (parts.length === 0) return undefined;
  return `(${parts.join(" | ")})`;
}

/** แสดงชื่อใบไม้แบบตารางประมาณการหลัก: นำหน้าด้วย "- " */
function formatLeafListLabel(raw: string): string {
  const t = String(raw ?? "").trim();
  if (!t || t === "-") return "-";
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
        : "-"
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
  const qty =
    Number(pickFirst(cate, ["quantityL2", "quantity_l2", "quantity"]) ?? 0) || 0;
  const matPu =
    Number(
      pickFirst(cate, [
        "material_price_per_unit",
        "materialPricePerUnit",
      ]) ?? 0,
    ) || 0;
  let matTot =
    Number(
      pickFirst(cate, ["material_price_total", "materialPriceTotal"]) ?? 0,
    ) || 0;
  if (matTot === 0 && qty > 0 && matPu > 0) matTot = qty * matPu;
  const labPu =
    Number(
      pickFirst(cate, ["labor_price_per_unit", "laborPricePerUnit"]) ?? 0,
    ) || 0;
  let labTot =
    Number(
      pickFirst(cate, ["labor_price_total", "laborPriceTotal"]) ?? 0,
    ) || 0;
  if (labTot === 0 && qty > 0 && labPu > 0) labTot = qty * labPu;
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
    matUnit: matPu,
    matTotal: matTot,
    laborUnit: labPu,
    laborTotal: labTot,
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
      supplier: "",
    };
  }
  const qty = Number(l2?.quantity ?? l2?.quantityL2 ?? 0) || 0;
  const matPu = Number(l2?.material_price_per_unit ?? 0) || 0;
  let matTot = Number(l2?.material_price_total ?? 0) || 0;
  if (matTot === 0 && qty > 0 && matPu > 0) matTot = qty * matPu;
  const labPu = Number(l2?.labor_price_per_unit ?? 0) || 0;
  let labTot = Number(l2?.labor_price_total ?? 0) || 0;
  if (labTot === 0 && qty > 0 && labPu > 0) labTot = qty * labPu;
  const detail = buildPartDetailParenLine(l2);
  const blueDesc = syncPoV2BlueDescLine(l2);
  return {
    desc: String(
      l2?.list_name ??
        l2?.cate_name ??
        l2?.ref_productDescription ??
        l2?.name ??
        "",
    ),
    descDetailLine: detail,
    blueDescLine: blueDesc || undefined,
    qty,
    unit: String(l2?.units ?? l2?.unitL2 ?? l2?.unit ?? ""),
    matUnit: matPu,
    matTotal: matTot,
    laborUnit: labPu,
    laborTotal: labTot,
    pr: pickStr(l2, ["pr_no", "prNo", "pr", "PR"]),
    requisition: pickStr(l2, [
      "mr_no",
      "requisition",
      "requisition_no",
      "ใบเบิก",
    ]),
    po: pickStr(l2, ["po_no", "poNo", "po", "PO"]),
    supplier: String(l2?.supplierName ?? "").trim(),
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
  const qty = Number(l3?.quantity ?? 0) || 0;
  const matPu = Number(l3?.material_price_per_unit ?? 0) || 0;
  const matTot = Number(l3?.material_price_total ?? 0) || 0;
  const labPu = Number(l3?.labor_price_per_unit ?? 0) || 0;
  const labTot = Number(l3?.labor_price_total ?? 0) || 0;
  const detail = buildPartDetailParenLine(l3);
  const blueDesc = syncPoV2BlueDescLine(l3);
  return {
    desc: String(l3?.list_name ?? l3?.ref_productDescription ?? ""),
    descDetailLine: detail,
    blueDescLine: blueDesc || undefined,
    qty,
    unit: String(l3?.units ?? ""),
    matUnit: matPu,
    matTotal: matTot,
    laborUnit: labPu,
    laborTotal: labTot,
    pr: pickStr(l3, ["pr_no", "prNo", "pr", "PR"]),
    requisition: pickStr(l3, [
      "mr_no",
      "requisition",
      "requisition_no",
      "ใบเบิก",
    ]),
    po: pickStr(l3, ["po_no", "poNo", "po", "PO"]),
    supplier: String(l3?.supplierName ?? "").trim(),
  };
}

type EstCells = Extract<ComparisonRow, { rowType: "data" }>["est"];
type ActCells = Extract<ComparisonRow, { rowType: "data" }>["act"];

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
  laborUnit: "-",
  laborTotal: "-",
  pr: "-",
  requisition: "-",
  po: "-",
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
    laborUnit: formatMoneyCellOrDash(r.laborUnit),
    laborTotal: formatMoneyTh(r.laborTotal),
    pr: r.pr || "-",
    requisition: r.requisition || "-",
    po: r.po || "-",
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

/** ดึง leaf sync โดยไม่อิง BOQ — ถ้าไม่มี list ย่อยให้ใช้ข้อมูลที่หมวด L2 */
function getSyncLeafIndependent(l2: any, iii: number): any | undefined {
  if (l2 == null) return undefined;
  const l3List = getSyncL3ItemsList(l2);
  if (l3List[iii] != null) return l3List[iii];
  if (iii === 0 && l3List.length === 0) return syncPoV2NodeAsL3Shape(l2);
  return undefined;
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
    pr: "",
    requisition: "",
    po: "",
    supplier: "",
  };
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
    rows.push({
      rowType: "heading",
      level: 0,
      id: `h-main-${mi}`,
      estHeadingNo: estMain.no,
      estSectionTitle: estMain.title,
      actHeadingNo: "",
      actSectionTitle: "",
    });
    const cateL1List = main?.children ?? [];
    const is4 = isBoq4Level(main);
    cateL1List.forEach((cateL1: any, li: number) => {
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
        rows.push({
          rowType: "heading",
          level: 1,
          id: `h-l1-${mi}-${li}`,
          estHeadingNo: estL1.no,
          estSectionTitle: estL1.title,
          actHeadingNo: "",
          actSectionTitle: "",
        });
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
        if (showL2DataRow) {
          dataNo += 1;
          const estFlat = boqCateL2ToFlat(cate);
          rows.push({
            rowType: "data",
            no: dataNo,
            mainIndex: mi,
            mainIndexAct: mi,
            isL2CategoryLine: true,
            estNoDisplay: l2LineNoDisplay,
            actNoDisplay: undefined,
            includeInLaborTotal: !hasL3,
            includeEstInLaborTotal: !hasL3,
            includeActInLaborTotal: false,
            est: boqRowToEstCells(estFlat),
            act: { ...EMPTY_ACT_CELLS },
          });
        } else {
          rows.push({
            rowType: "heading",
            level: 2,
            id: `h-l2-${mi}-${li}-${ci}-${is4 ? "4" : "3"}`,
            estHeadingNo: l2LineNoDisplay,
            estSectionTitle: estL2.title,
            actHeadingNo: "",
            actSectionTitle: "",
          });
        }
        (cate?.children ?? []).forEach((item: any) => {
          dataNo += 1;
          const est = boqListItemToFlat(item);
          rows.push({
            rowType: "data",
            no: dataNo,
            mainIndex: mi,
            mainIndexAct: mi,
            isL2CategoryLine: false,
            estNoDisplay: listItemDisplayNo(item),
            includeInLaborTotal: true,
            includeEstInLaborTotal: true,
            includeActInLaborTotal: false,
            est: boqRowToEstCells(est),
            act: { ...EMPTY_ACT_CELLS },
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
  let dataNo = 0;
  syncList.forEach((syncMain: any, smi: number) => {
    const mainNo = String(
      pickFirst(syncMain, ["mainCate_no", "mainCateNo", "no"]) ?? "",
    ).replace(/\.+$/, "");
    const mainName = String(
      pickFirst(syncMain, ["mainCate_name", "mainCateName", "name"]) ?? "",
    );
    const actMain = splitEstHeading(mainNo, mainName);
    rows.push({
      rowType: "heading",
      level: 0,
      id: `h-main-act-${smi}`,
      estHeadingNo: "",
      estSectionTitle: "",
      actHeadingNo: actMain.no,
      actSectionTitle: actMain.title,
    });
    const cateL1List =
      Array.isArray(syncMain.children) && syncMain.children.length > 0
        ? syncMain.children
        : (syncMain.l1_items ?? []);
    const is4 = isBoq4Level(
      cateL1List.length > 0 ? { children: cateL1List } : syncMain,
    );
    cateL1List.forEach((cateL1: any, li: number) => {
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
        rows.push({
          rowType: "heading",
          level: 1,
          id: `h-l1-act-${smi}-${li}`,
          estHeadingNo: "",
          estSectionTitle: "",
          actHeadingNo: estL1.no,
          actSectionTitle: estL1.title,
        });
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
        if (showL2DataRow) {
          dataNo += 1;
          const syncFlat = l2ObjectToSyncFlat(syncCate);
          rows.push({
            rowType: "data",
            no: dataNo,
            mainIndex: smi,
            mainIndexAct: smi,
            isL2CategoryLine: true,
            estNoDisplay: undefined,
            actNoDisplay: l2LineNoDisplayAct,
            includeInLaborTotal: !hasL3,
            includeEstInLaborTotal: false,
            includeActInLaborTotal: !hasL3,
            est: { ...EMPTY_EST_CELLS },
            act: syncRowToActCells(syncFlat),
          });
        } else {
          rows.push({
            rowType: "heading",
            level: 2,
            id: `h-l2-act-${smi}-${li}-${ci}-${is4 ? "4" : "3"}`,
            estHeadingNo: "",
            estSectionTitle: "",
            actHeadingNo: l2LineNoDisplayAct,
            actSectionTitle: estL2.title,
          });
        }
        const leaves: any[] = getSyncL3ItemsList(syncCate);
        if (leaves.length > 0) {
          leaves.forEach((leaf) => {
            dataNo += 1;
            rows.push({
              rowType: "data",
              no: dataNo,
              mainIndex: smi,
              mainIndexAct: smi,
              isL2CategoryLine: false,
              actNoDisplay: listItemDisplayNo(leaf),
              includeInLaborTotal: true,
              includeEstInLaborTotal: false,
              includeActInLaborTotal: true,
              est: { ...EMPTY_EST_CELLS },
              act: syncRowToActCells(l3ObjectToSyncFlat(leaf)),
            });
          });
        } else if (!showL2DataRow) {
          const syn = getSyncLeafIndependent(syncCate, 0);
          if (syn) {
            dataNo += 1;
            rows.push({
              rowType: "data",
              no: dataNo,
              mainIndex: smi,
              mainIndexAct: smi,
              isL2CategoryLine: false,
              actNoDisplay: listItemDisplayNo(syn),
              includeInLaborTotal: true,
              includeEstInLaborTotal: false,
              includeActInLaborTotal: true,
              est: { ...EMPTY_EST_CELLS },
              act: syncRowToActCells(l3ObjectToSyncFlat(syn)),
            });
          }
        }
      });
    });
  });
  return rows;
}

/** รวมแถวจาก 2 ตารางอิสระเป็นตารางเดียว — จับคู่ตามลำดับแถวเท่านั้น (ไม่บังคับโครงสร้างตรงกัน) */
function zipEstAndActRows(
  estRows: ComparisonRow[],
  actRows: ComparisonRow[],
): ComparisonRow[] {
  const n = Math.max(estRows.length, actRows.length);
  const out: ComparisonRow[] = [];
  let dataNo = 0;
  for (let i = 0; i < n; i++) {
    const e = estRows[i];
    const a = actRows[i];
    if (e?.rowType === "heading" || a?.rowType === "heading") {
      const eh = e?.rowType === "heading" ? e : null;
      const ah = a?.rowType === "heading" ? a : null;
      const level = (eh?.level ?? ah?.level ?? 0) as 0 | 1 | 2;
      out.push({
        rowType: "heading",
        level,
        id: `h-z-${i}-${eh?.id ?? "x"}-${ah?.id ?? "x"}`,
        estHeadingNo: eh?.estHeadingNo ?? "",
        estSectionTitle: eh?.estSectionTitle ?? "",
        actHeadingNo: ah?.actHeadingNo ?? "",
        actSectionTitle: ah?.actSectionTitle ?? "",
        branchEstTotals: eh?.branchEstTotals,
        branchActTotals: ah?.branchActTotals,
      });
      continue;
    }
    if (e?.rowType === "data" || a?.rowType === "data") {
      const er = e?.rowType === "data" ? e : null;
      const ar = a?.rowType === "data" ? a : null;
      dataNo += 1;
      const incEst = er ? er.includeEstInLaborTotal ?? er.includeInLaborTotal !== false : false;
      const incAct = ar ? ar.includeActInLaborTotal ?? ar.includeInLaborTotal !== false : false;
      out.push({
        rowType: "data",
        no: dataNo,
        mainIndex: er?.mainIndex ?? ar?.mainIndex ?? 0,
        mainIndexAct: ar?.mainIndexAct ?? ar?.mainIndex,
        isL2CategoryLine: er?.isL2CategoryLine ?? ar?.isL2CategoryLine,
        estNoDisplay: er?.estNoDisplay,
        actNoDisplay: ar?.actNoDisplay,
        includeInLaborTotal: incEst && incAct,
        includeEstInLaborTotal: incEst,
        includeActInLaborTotal: incAct,
        est: er?.est ?? { ...EMPTY_EST_CELLS },
        act: ar?.act ?? { ...EMPTY_ACT_CELLS },
      });
    }
  }
  return out;
}

/** ผลรวมขึ้นหัวข้อหมวดหลัก — ฝั่งประมาณการ (BOQ) */
function applyBranchEstTotalsToMainHeadings(
  rows: ComparisonRow[],
): ComparisonRow[] {
  type Acc = { estMat: number; estLab: number };
  const byMain = new Map<number, Acc>();
  for (const row of rows) {
    if (row.rowType !== "data") continue;
    const inc =
      row.includeEstInLaborTotal ?? row.includeInLaborTotal !== false;
    if (!inc) continue;
    const mi = row.mainIndex;
    let acc = byMain.get(mi);
    if (!acc) {
      acc = { estMat: 0, estLab: 0 };
      byMain.set(mi, acc);
    }
    acc.estMat += parseMoneyCell(row.est.matTotal);
    acc.estLab += parseMoneyCell(row.est.laborTotal);
  }
  return rows.map((row) => {
    if (row.rowType !== "heading" || row.level !== 0) return row;
    const m = /^h-main-(\d+)$/.exec(row.id);
    if (!m) return row;
    const mi = Number(m[1]);
    const acc = byMain.get(mi);
    if (!acc) return row;
  return {
      ...row,
      branchEstTotals: branchColsFromSums(acc.estMat, acc.estLab),
    };
  });
}

/** ผลรวมขึ้นหัวข้อหมวดหลัก — ฝั่งจริง (sync) */
function applyBranchActTotalsToMainHeadings(
  rows: ComparisonRow[],
): ComparisonRow[] {
  type Acc = { actMat: number; actLab: number };
  const byMain = new Map<number, Acc>();
  for (const row of rows) {
    if (row.rowType !== "data") continue;
    const inc =
      row.includeActInLaborTotal ?? row.includeInLaborTotal !== false;
    if (!inc) continue;
    const mai = row.mainIndexAct ?? row.mainIndex;
    let acc = byMain.get(mai);
    if (!acc) {
      acc = { actMat: 0, actLab: 0 };
      byMain.set(mai, acc);
    }
    acc.actMat += parseMoneyCell(row.act.matTotal);
    acc.actLab += parseMoneyCell(row.act.laborTotal);
  }
  return rows.map((row) => {
    if (row.rowType !== "heading" || row.level !== 0) return row;
    const m = /^h-main-act-(\d+)$/.exec(row.id);
    if (!m) return row;
    const smi = Number(m[1]);
    const acc = byMain.get(smi);
    if (!acc) return row;
    return {
      ...row,
      branchActTotals: branchActFromSums(acc.actMat, acc.actLab),
    };
  });
}

/** BOQ กับ sync สร้างแถวแยกกัน แล้ว zip เป็นตารางใหญ่เดียว */
function buildHierarchicalComparisonRows(
  apiData: unknown,
  syncRawList: unknown,
): ComparisonRow[] {
  const estRows = buildBoqEstOnlyRows(Array.isArray(apiData) ? apiData : []);
  const actRows = buildSyncActOnlyRows(
    Array.isArray(syncRawList) ? syncRawList : [],
  );
  const estBr = applyBranchEstTotalsToMainHeadings(estRows);
  const actBr = applyBranchActTotalsToMainHeadings(actRows);
  return zipEstAndActRows(estBr, actBr);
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

/**
 * แปลง node หมวด (L2) จาก sync ให้รูปร่างใกล้ L3 เพื่อ l3ObjectToSyncFlat
 * เมื่อ API ใส่ quantity ที่ quantityL2 / ชื่อที่ cate_name
 */
function syncPoV2NodeAsL3Shape(node: any): any {
  if (node == null || typeof node !== "object") return node;
  const qty =
    Number(pickFirst(node, ["quantity", "quantityL2", "quantity_l2"]) ?? 0) ||
    0;
  const units = String(
    pickFirst(node, ["units", "unitL2", "unit_l2", "unit"]) ?? "",
  );
  const listName = String(
    pickFirst(node, [
      "list_name",
      "listName",
      "cate_name",
      "cateName",
      "name",
    ]) ?? "",
  );
  return {
    ...node,
    list_name: node.list_name ?? listName,
    quantity: qty,
    units,
  };
}

function computeTotalsFromRows(rows: ComparisonRow[]): {
  estimatedMaterialSum: string;
  estimatedLaborSum: string;
  actualMaterialSum: string;
  actualLaborSum: string;
} {
  const incEst = (row: Extract<ComparisonRow, { rowType: "data" }>) =>
    (row.includeEstInLaborTotal ?? row.includeInLaborTotal) !== false;
  const incAct = (row: Extract<ComparisonRow, { rowType: "data" }>) =>
    (row.includeActInLaborTotal ?? row.includeInLaborTotal) !== false;
  const estMat = rows.reduce((s, row) => {
    if (row.rowType !== "data" || !incEst(row)) return s;
    return s + parseMoneyCell(row.est.matTotal);
  }, 0);
  const estLabor = rows.reduce((s, row) => {
    if (row.rowType !== "data" || !incEst(row)) return s;
    return s + parseMoneyCell(row.est.laborTotal);
  }, 0);
  const actMat = rows.reduce((s, row) => {
    if (row.rowType !== "data" || !incAct(row)) return s;
    return s + parseMoneyCell(row.act.matTotal);
  }, 0);
  const actLabor = rows.reduce((s, row) => {
    if (row.rowType !== "data" || !incAct(row)) return s;
    return s + parseMoneyCell(row.act.laborTotal);
  }, 0);
  return {
    estimatedMaterialSum: formatMoneyTh(estMat),
    estimatedLaborSum: formatMoneyTh(estLabor),
    actualMaterialSum: formatMoneyTh(actMat),
    actualLaborSum: formatMoneyTh(actLabor),
  };
}

function computeExpenseSummary(
  estLabor: number,
  actLabor: number,
): ExpenseSummaryState {
  const diff = estLabor - actLabor;
  const pct = estLabor > 0 ? (Math.abs(diff) / estLabor) * 100 : 0;
  return {
    estimated: formatMoneyTh(estLabor),
    actual: formatMoneyTh(actLabor),
    profitLossAmount: formatMoneyTh(Math.abs(diff)),
    isProfit: diff > 0,
    isLoss: diff < 0,
    percent: pct.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    kpiPass: actLabor <= estLabor,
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
    actualLaborSum: string;
  };
}) {
  const hasDataRows = rows.some((r) => r.rowType === "data");
  return (
    <div className={tableScrollWrapClass}>
      <table className="expenses-by-project-pdf-table w-full min-w-[1140px] border-collapse text-[11px] text-black">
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
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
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
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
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
              colSpan={2}
            >
              ค่าวัสดุ
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              colSpan={2}
            >
              ราคาค่าแรง
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              เลขที่ PR
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              เลขที่ใบเบิก
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              เลขที่ PO
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} forceLastThBg min-w-[120px] bg-rose-100 text-center font-semibold`}
              rowSpan={2}
              style={{ "--force-bg": ROSE_100 } as CSSProperties}
            >
              ซัพพลายเออร์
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
              หน่วยละ
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} forceLastThBg bg-rose-100 text-center`}
              style={{ "--force-bg": ROSE_100 } as CSSProperties}
            >
              รวม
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
          {!loading && !hasData && (
            <tr>
              <td
                className={`${cellBorder} py-12 text-center text-sm text-gray-500`}
                colSpan={20}
              >
                เลือกเลขที่แจ้งซ่อมแล้วกดค้นหาเพื่อโหลดข้อมูล
              </td>
            </tr>
          )}
          {!loading &&
            hasData &&
            rows.length === 0 && (
              <tr>
                <td
                  className={`${cellBorder} py-8 text-center text-sm text-gray-500`}
                  colSpan={20}
                >
                  ไม่พบรายการ (ประมาณการจาก BOQ หรือค่าใช้จ่ายจริงจากระบบ PO)
                </td>
              </tr>
            )}
          {!loading &&
            hasData &&
            rows.length > 0 &&
            rows.map((row) =>
              row.rowType === "heading" ? (
                <tr key={row.id} className={headingRowClass(row.level)}>
                  <td
                    className={`${cellBorder} ${noColDivider} text-center text-xs tabular-nums ${headingRowClass(row.level)}`}
                  >
                    {row.estHeadingNo || ""}
                  </td>
                  <td
                    className={`${cellBorder} text-left ${headingPadClass(row.level)} ${headingRowClass(row.level)}`}
                  >
                    {row.estSectionTitle}
                  </td>
                  {row.branchEstTotals && row.level === 0 ? (
                    <>
                      <td
                        className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.level)}`}
                      >
                        {row.branchEstTotals.qty || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-center ${headingRowClass(row.level)}`}
                      >
                        {row.branchEstTotals.unit || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.level)}`}
                      >
                        {row.branchEstTotals.matUnit || "-"}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClass(row.level)}`}
                      >
                        {row.branchEstTotals.matTotal}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.level)}`}
                      >
                        {row.branchEstTotals.laborUnit || "-"}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClass(row.level)}`}
                      >
                        {row.branchEstTotals.laborTotal}
                      </td>
                    </>
                  ) : (
                    Array.from({ length: 6 }).map((_, i) => (
                      <td
                        key={`${row.id}-est-f-${i}`}
                        className={`${cellBorder} ${headingRowClass(row.level)}`}
                        aria-hidden
                      />
                    ))
                  )}
                  <td
                    className={`${cellBorder} ${noColDivider} text-center text-xs tabular-nums ${headingRowClass(row.level)}`}
                  >
                    {row.actHeadingNo || ""}
                  </td>
                  <td
                    className={`${cellBorder} text-left ${headingPadClass(row.level)} ${headingRowClass(row.level)}`}
                  >
                    {row.actSectionTitle}
                  </td>
                  {row.branchActTotals && row.level === 0 ? (
                    <>
                      <td
                        className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.qty || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-center ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.unit || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.matUnit || "-"}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.matTotal}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.laborUnit || "-"}
                      </td>
                      <td
                        className={`${cellBorder} text-right tabular-nums font-medium ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.laborTotal}
                      </td>
                      <td
                        className={`${cellBorder} text-center text-[10px] ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.pr || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-center text-[10px] ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.requisition || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-center text-[10px] ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.po || ""}
                      </td>
                      <td
                        className={`${cellBorder} text-left text-[10px] ${headingRowClass(row.level)}`}
                      >
                        {row.branchActTotals.supplier || ""}
                      </td>
                    </>
                  ) : (
                    Array.from({ length: 10 }).map((_, i) => (
                      <td
                        key={`${row.id}-act-f-${i}`}
                        className={`${cellBorder} ${headingRowClass(row.level)}`}
                        aria-hidden
                      />
                    ))
                  )}
                </tr>
              ) : (
                <tr
                  key={`d-${row.no}`}
                  className={
                    row.isL2CategoryLine
                      ? "text-[#444] hover:bg-gray-50/80"
                      : "text-[#777] hover:bg-gray-50/80"
                  }
                >
                  <td
                    className={`${cellBorder} ${noColDivider} ${
                      row.isL2CategoryLine
                        ? "text-center text-xs tabular-nums text-cyan-900"
                        : "bg-white text-center text-xs tabular-nums text-[#555]"
                    }`}
                  >
                    {row.estNoDisplay ?? ""}
                  </td>
                  <ComparisonLeafDescCell
                    borderClass={cellBorder}
                    desc={row.est.desc}
                    detailLine={row.est.descDetailLine}
                    supplierLine={row.est.blueDescLine}
                    variant={
                      row.isL2CategoryLine ? "l2Category" : "leaf"
                    }
                  />
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.qty}
                </td>
                <td className={`${cellBorder} text-center`}>{row.est.unit}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.matUnit || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.matTotal || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.laborUnit || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.laborTotal}
                </td>
                  <td
                    className={`${cellBorder} ${noColDivider} ${
                      row.isL2CategoryLine
                        ? "text-center text-xs tabular-nums"
                        : "bg-white text-center text-xs tabular-nums text-[#555]"
                    }`}
                  >
                    {row.actNoDisplay ?? ""}
                  </td>
                  <ComparisonLeafDescCell
                    borderClass={cellBorder}
                    desc={row.act.desc}
                    detailLine={row.act.descDetailLine}
                    supplierLine={row.act.blueDescLine}
                    blueLineClassName="text-[#001feb]"
                    variant={
                      row.isL2CategoryLine ? "l2Category" : "leaf"
                    }
                  />
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.qty}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.unit}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.matUnit || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.matTotal || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.laborUnit || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.laborTotal}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.pr}</td>
                <td className={`${cellBorder} text-center`}>
                  {row.act.requisition}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.po}</td>
                <td className={`${cellBorder} text-left text-[10px]`}>
                  {row.act.supplier}
                </td>
              </tr>
              ),
            )}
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
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}>
                {totals.actualLaborSum}
              </td>
              <td
                className={`${cellBorder} forceLastThBg !bg-gray-100`}
                style={
                  {
                    "--force-bg": "#f3f4f7",
                  } as CSSProperties
                }
              />
              <td
                className={`${cellBorder} forceLastThBg !bg-gray-100`}
                style={
                  {
                    "--force-bg": "#f3f4f7",
                  } as CSSProperties
                }
              />
              <td
                className={`${cellBorder} forceLastThBg !bg-gray-100`}
                style={
                  {
                    "--force-bg": "#f3f4f7",
                  } as CSSProperties
                }
              />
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
  "grid grid-cols-[minmax(0,1fr)_9rem_3rem] items-center gap-x-2 gap-y-1";

function ProjectExpenseSummaryBox({
  expenseSummary,
}: {
  expenseSummary: ExpenseSummaryState;
}) {
  return (
    <div className="mt-6 w-[30%] min-w-0 max-w-full rounded-lg border bg-white p-4 text-sm text-black shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 max-md:w-full">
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
  actualLaborSum: formatMoneyTh(0),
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
      const [incomeSettled, boqSettled, syncSettled] = await Promise.allSettled([
        callApi<any>(
          `${API_BASE_URL}/v1/statistic/yealy-income-by-worker?project=${encodeURIComponent(sid)}`,
        "GET",
        ),
        callApi<any>(
          `${API_BASE_URL}/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(sid)}`,
          "GET",
        ),
        callApi<any>(`${API_BASE_URL}/v1/maintenance-plan/sync-po-v2`, "POST", {
          in_cache: true,
          serviceReq_id: sid,
        }),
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
      const estLaborSum = rows.reduce((s, row) => {
        if (row.rowType !== "data") return s;
        if ((row.includeEstInLaborTotal ?? row.includeInLaborTotal) === false)
          return s;
        return s + parseMoneyCell(row.est.laborTotal);
      }, 0);
      const actLaborSum = rows.reduce((s, row) => {
        if (row.rowType !== "data") return s;
        if ((row.includeActInLaborTotal ?? row.includeInLaborTotal) === false)
          return s;
        return s + parseMoneyCell(row.act.laborTotal);
      }, 0);
      setExpenseSummaryState(computeExpenseSummary(estLaborSum, actLaborSum));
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
    callApi<any>(`${API_BASE_URL}/v1/select/serviceReq-daily-work`, "POST", {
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
            <div className="grid grid-cols-1 gap-4 md:max-w-2xl">
              <div>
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
            </div>

            <div className="flex items-center justify-end gap-2 pt-4">
              <button
                type="submit"
                disabled={loading || !selectedTicket}
                className="flex items-center justify-center gap-2 rounded-md bg-blue-600 px-6 py-2 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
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
                className="flex w-fit items-center justify-center gap-2 rounded-md bg-orange-500 px-4 py-2 text-white transition hover:bg-orange-600"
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
