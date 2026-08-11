"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import callApi, { API_BASE_URL } from "@/services/api";

function formatThaiDateBE(raw: any): string {
  if (!raw) return "";

  const s = String(raw).trim();
  if (!s) return "";

  // Handle DD/MM/YYYY (Buddhist Year) - If already in this format, return it
  const matchBE = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
  if (matchBE) {
    return s.split(" ")[0]; // Return just the date part
  }

  const datePart = s.split("T")[0]?.split(" ")[0] ?? s;

  // Handle YYYY-MM-DD
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (m) {
    const yyyy = Number(m[1]);
    const mm = Number(m[2]);
    const dd = Number(m[3]);
    if (Number.isFinite(yyyy) && Number.isFinite(mm) && Number.isFinite(dd)) {
      const beYear = yyyy + 543;
      const pad2 = (n: number) => String(n).padStart(2, "0");
      return `${pad2(dd)}/${pad2(mm)}/${beYear}`;
    }
  }

  // Fallback parse
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    const beYear = d.getFullYear() + 543;
    const pad2 = (n: number) => String(n).padStart(2, "0");
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${beYear}`;
  }

  return datePart;
}

function formatPrintDate(date: Date): string {
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const beYear = date.getFullYear() + 543;
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());

  return `พิมพ์เอกสารวันที่ ${day}/${month}/${beYear} ${hours}.${minutes} น.`;
}

interface UnderlineFieldProps {
  label: string;
  value?: string;
  afterLabel?: string;
  width?: string;
  align?: "left" | "center" | "right";
  stacked?: boolean; // label อยู่บรรทัดบน, เส้นประอยู่บรรทัดล่าง (ใช้กับ label ยาวๆ)
}

const UnderlineField: React.FC<UnderlineFieldProps> = ({
  label,
  value,
  afterLabel,
  width = "100%",
  align = "left",
  stacked = false,
}) => (
  stacked ? (
    <div style={{ width }}>
      {label && <div style={{ marginBottom: 2 }}>{label}</div>}
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span
          style={{
            flex: 1,
            minHeight: 26,
            lineHeight: "24px",
            padding: "0 4px 4px",
            borderBottom: "2px dotted #333",
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
            display: "inline-block",
            textAlign: align,
          }}
        >
          {value || " "}
        </span>
        {afterLabel && (
          <span style={{ flex: "none", whiteSpace: "nowrap", marginLeft: 8 }}>
            {afterLabel}
          </span>
        )}
      </div>
    </div>
  ) : (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        width,
        justifyContent:
          align === "center"
            ? "center"
            : align === "right"
              ? "flex-end"
              : "flex-start",
        gap: 8,
      }}
    >
      {label && <span style={{ whiteSpace: "nowrap" }}>{label}</span>}
      <span
        style={{
          flex: 1,
          minHeight: 30,
          lineHeight: "24px",
          padding: "0 4px 4px",
          borderBottom: "2px dotted #333",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          display: "inline-block",
          textAlign: align,
        }}
      >
        {value || " "}
      </span>
      {afterLabel && (
        <span style={{ flex: "none", whiteSpace: "nowrap", marginLeft: 8 }}>
          {afterLabel}
        </span>
      )}
    </div>
  )
);

const CheckboxLine: React.FC<{ label: string; checked?: boolean; isPdf?: boolean }> = ({
  label,
  checked = false,
  isPdf = false,
}) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
    <div
      style={{
        width: 14,
        height: 14,
        border: "1px solid #333",
        display: "inline-block",
        backgroundColor: checked ? "#000" : "transparent",
        position: "relative",
      }}
    >
      {checked && (
        <span
          style={{
            position: "absolute",
            // ในไฟล์ที่ gen PDF (html2canvas) baseline ของ ✓ จะดูตกลงไปเล็กน้อย
            // ให้ขยับขึ้นเฉพาะตอน capture PDF เท่านั้น (หน้าตัวอย่างไม่เปลี่ยน)
            top: isPdf ? "8%" : "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            color: "#fff",
            fontSize: "10px",
            fontWeight: "bold",
            lineHeight: 1,
          }}
        >
          ✓
        </span>
      )}
    </div>
    <span>{label}</span>
  </div>
);

type BoqMockRow = {
  kind: "group" | "sub";
  no: string;
  item: string;
  qty: string;
  unit: string;
  matUnitPrice: string;
  matTotal: string;
  laborUnitPrice: string;
  laborTotal: string;
  grandTotal: string;
};

const BoqMockTable: React.FC = () => {
  const rows: BoqMockRow[] = [
    {
      kind: "group",
      no: "1",
      item: "งานคอนกรีตผสมเสร็จ",
      qty: "100.00",
      unit: "คิว",
      matUnitPrice: "1,375.00",
      matTotal: "137,500.00",
      laborUnitPrice: "80.00",
      laborTotal: "8,000.00",
      grandTotal: "145,500.00",
    },
    {
      kind: "sub",
      no: "",
      item: "- วายเมท 3.8มม.",
      qty: "50.00",
      unit: "ตร.ม",
      matUnitPrice: "2,750.00",
      matTotal: "137,500.00",
      laborUnitPrice: "-",
      laborTotal: "-",
      grandTotal: "137,500.00",
    },
    {
      kind: "sub",
      no: "",
      item: "- ค่าแรงเทคอนกรีต",
      qty: "100.00",
      unit: "ตร.ม",
      matUnitPrice: "-",
      matTotal: "-",
      laborUnitPrice: "80.00",
      laborTotal: "8,000.00",
      grandTotal: "8,000.00",
    },
    {
      kind: "group",
      no: "2",
      item: "งานก่อผนังอิฐมวลเบา 7cm.",
      qty: "120.00",
      unit: "ตร.ม",
      matUnitPrice: "246.67",
      matTotal: "29,600.00",
      laborUnitPrice: "90.00",
      laborTotal: "10,800.00",
      grandTotal: "40,400.00",
    },
    {
      kind: "sub",
      no: "",
      item: "- ปูนกาวมวลเบา",
      qty: "200.00",
      unit: "ถุง",
      matUnitPrice: "148.00",
      matTotal: "29,600.00",
      laborUnitPrice: "-",
      laborTotal: "-",
      grandTotal: "29,600.00",
    },
    {
      kind: "sub",
      no: "",
      item: "- ค่าแรงก่อผนัง",
      qty: "120.00",
      unit: "ตร.ม",
      matUnitPrice: "-",
      matTotal: "-",
      laborUnitPrice: "90.00",
      laborTotal: "10,800.00",
      grandTotal: "10,800.00",
    },
  ];

  const toNumber = (v: string) => {
    const cleaned = String(v ?? "")
      .replace(/,/g, "")
      .replace(/[^\d.-]/g, "");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  };

  const formatMoney = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const sumMatTotal = rows
    .filter((r) => r.kind === "group")
    .reduce((acc, r) => acc + toNumber(r.matTotal), 0);

  const sumLaborTotal = rows
    .filter((r) => r.kind === "group")
    .reduce((acc, r) => acc + toNumber(r.laborTotal), 0);

  // รวมรวมทั้งสิ้น = รวมค่าวัสดุ + รวมค่าแรง
  const sumGrandTotal = sumMatTotal + sumLaborTotal;

  return (
    <div style={{ marginTop: 10 }}>
      {/* BOQ table */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 12,
          tableLayout: "fixed",
        }}
      >
        <thead>
          <tr>
            <th rowSpan={3} style={{ border: "1px solid #333", width: "5%", padding: 6 }}>
              No.
            </th>
            <th rowSpan={3} style={{ border: "1px solid #333", width: "30%", padding: 6 }}>
              รายการ
            </th>
            <th rowSpan={3} style={{ border: "1px solid #333", width: "8%", padding: 6 }}>
              ปริมาณ
            </th>
            <th rowSpan={3} style={{ border: "1px solid #333", width: "7%", padding: 6 }}>
              หน่วย
            </th>
            <th
              colSpan={4}
              style={{
                border: "1px solid #333",
                background: "#84cc16",
                padding: 6,
                textAlign: "center",
              }}
            >
              A.ประมาณการชุดค่าโครงการ รายการเสนออนุมัติ
            </th>
            <th
              rowSpan={3}
              style={{
                border: "1px solid #333",
                background: "#84cc16",
                width: "14%",
                padding: 6,
                textAlign: "center",
              }}
            >
              รวมรวมทั้งสิ้น
            </th>
          </tr>
          <tr>
            <th colSpan={2} style={{ border: "1px solid #333", background: "#a3e635", padding: 6 }}>
              ค่าวัสดุ
            </th>
            <th colSpan={2} style={{ border: "1px solid #333", background: "#a3e635", padding: 6 }}>
              ราคาแรงงาน
            </th>
          </tr>
          <tr>
            <th style={{ border: "1px solid #333", padding: 6, background: "#dbeafe" }}>ราคา/หน่วย</th>
            <th style={{ border: "1px solid #333", padding: 6, background: "#dbeafe" }}>รวมค่าวัสดุ</th>
            <th style={{ border: "1px solid #333", padding: 6, background: "#d1fae5" }}>ราคา/หน่วย</th>
            <th style={{ border: "1px solid #333", padding: 6, background: "#d1fae5" }}>รวมค่าแรง</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => {
            const isGroup = r.kind === "group";
            const rowBg = isGroup ? "#e5e7eb" : "#ffffff";
            const totalBg = isGroup ? "#84cc16" : "#dcfce7";
            const itemStyle: React.CSSProperties = isGroup
              ? { fontWeight: "bold" }
              : { color: "#4b5563" };

            return (
              <tr key={`${r.no}-${idx}`} style={{ background: rowBg }}>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "center",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.no}
                </td>
                <td style={{ border: "1px solid #333", padding: 6, ...itemStyle }}>
                  {r.item}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.qty}
                </td>
                <td style={{ border: "1px solid #333", padding: 6, textAlign: "center" }}>
                  {r.unit}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.matUnitPrice}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.matTotal}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.laborUnitPrice}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.laborTotal}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    background: totalBg,
                    fontWeight: "bold",
                  }}
                >
                  {r.grandTotal}
                </td>
              </tr>
            );
          })}
          <tr>
            <td
              colSpan={4}
              style={{
                border: "1px solid #333",
                padding: 6,
                background: "#111",
                color: "#fff",
                textAlign: "center",
                fontWeight: "bold",
              }}
            >
              รวม
            </td>
            {/* สรุปค่าวัสดุ/ค่าแรง (ตามช่องที่วงไว้) */}
            <td style={{ border: "1px solid #333", padding: 6, background: "#111" }} />
            <td
              style={{
                border: "1px solid #333",
                padding: 6,
                background: "#111",
                color: "#fff",
                textAlign: "right",
                fontWeight: "bold",
              }}
            >
              {formatMoney(sumMatTotal)}
            </td>
            <td style={{ border: "1px solid #333", padding: 6, background: "#111" }} />
            <td
              style={{
                border: "1px solid #333",
                padding: 6,
                background: "#111",
                color: "#fff",
                textAlign: "right",
                fontWeight: "bold",
              }}
            >
              {formatMoney(sumLaborTotal)}
            </td>
            <td
              style={{
                border: "1px solid #333",
                padding: 6,
                background: "#84cc16",
                fontWeight: "bold",
                textAlign: "right",
              }}
            >
              {formatMoney(sumGrandTotal)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data?: any;
}

// Interfaces for BOQ data structure
interface GrandchildItem {
  id: string;
  name: string;
  partNo: string;
  purchaseCompanyCode?: string;
  isOther?: boolean;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  laborPricePerUnit: number;
  laborTotal: number;
  sumAllTotal: number;
  description: string;
  ref_productDescription?: string | null;
}

interface ChildItem {
  id: string;
  itemNo: number | string;
  cateId?: number;
  name: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  laborPricePerUnit: number;
  laborTotal: number;
  sumAllTotal: number;
  description: string;
  children: GrandchildItem[];
}

/** ระดับ Section (1.1 งานพื้น) - ใช้เมื่อโครงสร้าง 4 ระดับ mainCate -> cateL1 -> cate -> list */
interface SectionItem {
  id: string;
  itemNo: string;
  name: string;
  children: ChildItem[];
}

function isSectionItem(item: SectionItem | ChildItem): item is SectionItem {
  const c = (item as any).children?.[0];
  return Array.isArray(c?.children);
}

interface ParentItem {
  id: string;
  itemNo: number | string;
  mainCateId?: number;
  name: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  laborPricePerUnit: number;
  laborTotal: number;
  sumAllTotal: number;
  description: string;
  children: Array<SectionItem | ChildItem>;
}

export default function ConstructPrintModalApprove({
  isOpen,
  onClose,
  data = {},
}: PrintModalProps) {
  const pageRef = React.useRef<HTMLDivElement>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false);
  const [isCapturingPdf, setIsCapturingPdf] = useState<boolean>(false);
  const [printDate, setPrintDate] = useState<string>("");
  const [apiData, setApiData] = useState<any>(null);
  const [isLoadingApi, setIsLoadingApi] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [projectItems, setProjectItems] = useState<ParentItem[]>([]);
  const [supplierNamesFromBoq, setSupplierNamesFromBoq] = useState<string>('');
  const [logoDataUrl, setLogoDataUrl] = useState<string>('');

  const { section1: dataSection1 } = data;
  const serviceReqId = dataSection1?.id;

  // Function to map BOQ API data to project items structure (เหมือน BOQ-administration-director-check/view/step4)
  // รองรับโครงสร้าง 4 ระดับ: mainCate -> cateL1 -> cate -> list
  const mapBoqApiToProjectItems = (apiData: any[]): ParentItem[] => {
    if (!Array.isArray(apiData)) return [];

    const pick = (obj: any, keys: string[]) => {
      for (const k of keys) {
        const v = obj?.[k];
        if (v !== null && v !== undefined) return v;
      }
      return undefined;
    };

    const hasAny = (obj: any, keys: string[]) =>
      keys.some((k) => obj?.[k] !== null && obj?.[k] !== undefined);

    const cateL1IdKeys = ['cateL1_id', 'cateL1Id', 'cate_l1_id', 'cate_l1Id'];
    const cateL1NameKeys = ['cateL1_name', 'cateL1Name', 'cate_l1_name', 'cate_l1Name'];
    const mainCateL1NoKeys = ['mainCateL1_no', 'mainCateL1No', 'mainCate_l1_no', 'mainCate_l1No'];

    const is4Level = (main: any) => {
      const firstChild = main?.children?.[0];
      const firstGrand = firstChild?.children?.[0];
      if (!firstChild) return false;
      return (
        hasAny(firstChild, cateL1IdKeys) ||
        hasAny(firstChild, cateL1NameKeys) ||
        hasAny(firstChild, mainCateL1NoKeys) ||
        (firstGrand && (firstGrand?.cate_id != null || firstGrand?.cateId != null))
      );
    };

    return apiData.map((main: any) => {
      const rawChildren = main?.children ?? [];

      const mapCateToChild = (cate: any) => {
        const grandChildren: GrandchildItem[] = (cate?.children ?? []).map((item: any) => {
          const quantity = Number(item?.quantity ?? 0) || 0;
          const materialPricePerUnit = Number(item?.material_price_per_unit ?? 0) || 0;
          const materialTotal =
            Number(item?.material_price_total ?? 0) ||
            quantity * materialPricePerUnit;
          const laborPricePerUnit = Number(item?.labor_price_per_unit ?? 0) || 0;
          const laborTotal =
            Number(item?.labor_price_total ?? 0) ||
            quantity * laborPricePerUnit;
          const sumAllTotal =
            Number(item?.total_all ?? 0) || materialTotal + laborTotal;

          const purchaseCompanyCodeRaw = item?.purchaseCompanyCode ?? item?.purchase_company_code;
          const purchaseCompanyCode =
            purchaseCompanyCodeRaw != null && String(purchaseCompanyCodeRaw).trim() !== ''
              ? String(purchaseCompanyCodeRaw).trim()
              : undefined;

          const isOtherRaw = pick(item, ['is_other', 'isOther']);
          const isOther = isOtherRaw === 1 || isOtherRaw === '1' || isOtherRaw === true;

          // คำอธิบาย: ใช้ item.description หรือจาก supplierName (รูปแบบ "รหัส | ชื่อผู้จำหน่าย")
          // รองรับกรณี supplierName เก็บแค่ชื่อบริษัทโดยไม่มี "<id> | " ปะหน้า
          let itemDescription = item?.description ? String(item.description) : '';
          const supplierNameRaw = pick(item, ['supplierName', 'supplier_name']);
          const supplierIdRaw = pick(item, ['supplierId', 'supplier_id']);
          const supplierIdStr = supplierIdRaw != null ? String(supplierIdRaw).trim() : '';
          const hasValidSupplier = supplierIdStr !== '' && supplierIdStr !== '00000000';
          if (supplierNameRaw && hasValidSupplier) {
            const raw = String(supplierNameRaw).trim();
            if (raw.includes(' | ')) {
              const part = raw.split(' | ')[1]?.trim();
              if (part && part !== 'ไม่ระบุ') itemDescription = part;
            } else if (raw && raw !== 'ไม่ระบุ') {
              itemDescription = raw;
            }
          }

          return {
            id: `grandchild-${item?.list_id ?? `${main?.mainCate_id}-${cate?.cate_id}-${item?.list_name}`}`,
            name: String(item?.list_name ?? ''),
            partNo: String(item?.ref_productCode ?? item?.ref_product_code ?? ''),
            purchaseCompanyCode: purchaseCompanyCode || undefined,
            isOther,
            quantity,
            unit: String(item?.units ?? item?.unit ?? ''),
            pricePerUnit: materialPricePerUnit,
            total: materialTotal,
            laborPricePerUnit,
            laborTotal,
            sumAllTotal,
            description: itemDescription,
            ref_productDescription: pick(item, ['ref_productDescription', 'refProductDescription']) != null ? String(pick(item, ['ref_productDescription', 'refProductDescription'])) : null,
          };
        });

        // รวมค่าจาก grandChildren (เหมือน EstimatedExpenseTable)
        const aggTotal = grandChildren.reduce((sum, gc) => sum + gc.total, 0);
        const aggLaborTotal = grandChildren.reduce((sum, gc) => sum + gc.laborTotal, 0);
        const aggSumAllTotal = grandChildren.reduce((sum, gc) => sum + gc.sumAllTotal, 0);

        // ถ้า API ส่งยอดรวมมาที่ระดับ cate ให้ใช้ค่านั้นก่อน
        const total =
          Number(pick(cate, ['material_price_total', 'materialPriceTotal', 'material_priceTotal']) ?? aggTotal) || aggTotal;
        const laborTotal =
          Number(pick(cate, ['labor_price_total', 'laborPriceTotal', 'labor_priceTotal']) ?? aggLaborTotal) || aggLaborTotal;
        const sumAllTotal =
          Number(pick(cate, ['total_all', 'totalAll']) ?? aggSumAllTotal) || aggSumAllTotal || total + laborTotal;

        // ราคาต่อหน่วยระดับ cate (ถ้ามีจาก API - เหมือน step4/EstimatedExpenseTable)
        const pricePerUnit =
          Number(pick(cate, ['material_price_per_unit', 'materialPricePerUnit', 'material_pricePerUnit']) ?? 0) || 0;
        const laborPricePerUnit =
          Number(pick(cate, ['labor_price_per_unit', 'laborPricePerUnit', 'labor_pricePerUnit']) ?? 0) || 0;

        // quantity, unit ระดับ cate (quantityL2, unitL2 - เหมือน step4)
        const quantity = Number(pick(cate, ['quantityL2', 'quantity_l2', 'quantity']) ?? 0) || 0;
        const unit = String(pick(cate, ['unitL2', 'unit_l2', 'unit']) ?? '');

        let description = '';
        const isPtg = Boolean(cate?.is_responsible_ptg);
        const isSupplier = Boolean(cate?.is_responsible_supplier);
        if (isPtg && isSupplier) {
          description = 'ผู้รับผิดชอบ: PTG, ผู้รับเหมา';
        } else if (isPtg) {
          description = 'ใช้พนักงาน PTG';
        } else if (isSupplier) {
          description = 'บริษัทผู้รับเหมา';
        }

        return {
          id: `child-${cate?.cate_id ?? `${main?.mainCate_id}-${cate?.cate_name}`}`,
          itemNo: String(cate?.mainCate_no ?? cate?.mainCateNo ?? ''),
          cateId: typeof cate?.cate_id === 'number' ? cate.cate_id : undefined,
          name: String(cate?.cate_name ?? cate?.cateName ?? ''),
          quantity,
          unit,
          pricePerUnit,
          total,
          laborPricePerUnit,
          laborTotal,
          sumAllTotal,
          description,
          children: grandChildren,
        };
      };

      let parentChildren: Array<SectionItem | ChildItem>;
      if (is4Level(main)) {
        const sections: SectionItem[] = [];
        for (const cateL1 of rawChildren) {
          const sectionItemNo = String(
            pick(cateL1, [...mainCateL1NoKeys, 'mainCate_no', 'mainCateNo']) ?? '',
          ).trim();
          const sectionName = String(
            pick(cateL1, [...cateL1NameKeys, 'cate_name', 'cateName', 'name']) ?? '',
          ).trim();
          const cateList = cateL1?.children ?? [];
          const sectionChildren: ChildItem[] = [];
          for (const cate of cateList) {
            sectionChildren.push(mapCateToChild(cate));
          }
          sections.push({
            id: `section-${main?.mainCate_id ?? 'x'}-${sectionItemNo}`,
            itemNo: sectionItemNo,
            name: sectionName,
            children: sectionChildren,
          });
        }
        parentChildren = sections;
      } else {
        const childItems: ChildItem[] = [];
        for (const cate of rawChildren) {
          childItems.push(mapCateToChild(cate));
        }
        parentChildren = childItems;
      }

      const sumFromChildren = (items: (ChildItem | GrandchildItem)[]) =>
        items.reduce((s, c) => s + (c.total ?? 0), 0);
      const sumLaborFromChildren = (items: (ChildItem | GrandchildItem)[]) =>
        items.reduce((s, c) => s + (c.laborTotal ?? 0), 0);
      const sumAllFromChildren = (items: (ChildItem | GrandchildItem)[]) =>
        items.reduce((s, c) => s + (c.sumAllTotal ?? 0), 0);

      const parentTotal = parentChildren.reduce((sum, c) => {
        if ('children' in c && Array.isArray(c.children) && c.children.length > 0) {
          return sum + sumFromChildren(c.children);
        }
        return sum + ('total' in c ? (c.total ?? 0) : 0);
      }, 0);
      const parentLaborTotal = parentChildren.reduce((sum, c) => {
        if ('children' in c && Array.isArray(c.children) && c.children.length > 0) {
          return sum + sumLaborFromChildren(c.children);
        }
        return sum + ('laborTotal' in c ? (c.laborTotal ?? 0) : 0);
      }, 0);
      const parentSumAllTotal = parentChildren.reduce((sum, c) => {
        if ('children' in c && Array.isArray(c.children) && c.children.length > 0) {
          return sum + sumAllFromChildren(c.children);
        }
        return sum + ('sumAllTotal' in c ? (c.sumAllTotal ?? 0) : 0);
      }, 0);

      return {
        id: `parent-${main?.mainCate_id ?? main?.mainCate_name ?? 'unknown'}`,
        itemNo: String((main?.mainCate_no ?? main?.mainCateNo ?? '').replace(/\.$/, '')),
        mainCateId: typeof main?.mainCate_id === 'number' ? main.mainCate_id : undefined,
        name: String(main?.mainCate_name ?? main?.mainCateName ?? ''),
        quantity: 0,
        unit: '',
        pricePerUnit: 0,
        total: parentTotal,
        laborPricePerUnit: 0,
        laborTotal: parentLaborTotal,
        sumAllTotal: parentSumAllTotal,
        description: '',
        children: parentChildren,
      };
    });
  };

  useEffect(() => {
    const toResizedBase64 = (url: string, targetH = 96): Promise<string> =>
      fetch(url)
        .then((r) => r.blob())
        .then(
          (blob) =>
            new Promise<string>((resolve, reject) => {
              const objUrl = URL.createObjectURL(blob);
              const img = new Image();
              img.onload = () => {
                URL.revokeObjectURL(objUrl);
                const w = img.naturalWidth > 0
                  ? Math.round(img.naturalWidth * (targetH / img.naturalHeight))
                  : targetH * 3;
                const cv = document.createElement('canvas');
                cv.width = w;
                cv.height = targetH;
                cv.getContext('2d')?.drawImage(img, 0, 0, w, targetH);
                resolve(cv.toDataURL('image/png'));
              };
              img.onerror = reject;
              img.src = objUrl;
            })
        );
    const primary = dataSection1?.logoUrl || '/images/logo/logo.png';
    toResizedBase64(primary)
      .catch(() => toResizedBase64('/images/logo/logo.png'))
      .then((dataUrl) => setLogoDataUrl(dataUrl))
      .catch(() => {});
  }, [dataSection1?.logoUrl]);

  // Fetch BOQ data from API
  useEffect(() => {
    if (!isOpen || !serviceReqId) {
      setProjectItems([]);
      setPrintDate("");
      return;
    }

    const fetchBoqData = async () => {
      try {
        // ใช้ API เดียวกับหน้า view (EstimatedExpenseTable ใช้ boq-upload-excel/sum-all)
        const res = await callApi<any>(
          `/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(serviceReqId)}`,
          'GET',
        );
        const rawData = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        if (rawData.length > 0) {
          const mappedItems = mapBoqApiToProjectItems(rawData);
          setProjectItems(mappedItems);
        } else {
          setProjectItems([]);
        }

        // ดึง supplierName จาก data_flat.l2
        const dataFlat = res?.data_flat;
        if (dataFlat) {
          const l2Items = Array.isArray(dataFlat.l2) ? dataFlat.l2 : (Array.isArray(dataFlat) ? dataFlat : []);
          const names = l2Items
            .map((item: any) => item?.supplierName || item?.supplier_name || '')
            .filter((name: string) => name && name.trim() !== '');
          const uniqueNames = [...new Set(names)] as string[];
          setSupplierNamesFromBoq(uniqueNames.join(', '));
        }
      } catch (err) {
        console.error('Error fetching BOQ data:', err);
        setProjectItems([]);
      }
    };

    fetchBoqData();
  }, [isOpen, serviceReqId]);

  // Fetch data from API when modal opens
  useEffect(() => {
    if (!isOpen || !serviceReqId) {
      setApiData(null);
      return;
    }

    const fetchData = async () => {
      setIsLoadingApi(true);
      setApiError(null);
      try {
        const response = await callApi<any>(
          `/v1/brc/management-list-by-servicereq_id/${serviceReqId}`,
          'GET'
        );

        if (response) {
          // ดึงชื่อโครงการและสถานที่จาก API project-information
          let projectName = "-";
          let location = "-";
          if (response.project_id) {
            try {
              const projectRes = await callApi<any[]>(
                `${API_BASE_URL}/v1/select/project-information`,
                'POST',
                { search: '' }
              );

              if (Array.isArray(projectRes)) {
                const project = projectRes.find((item: any) => item.id === response.project_id);
                if (project) {
                  projectName = project.text || "-";
                  // ดึง address จาก project เป็น location
                  location = project.address || "-";
                }
              }
            } catch (projectError) {
              console.error('Error fetching project name:', projectError);
              // ถ้าเรียก project API ไม่ได้ ให้ใช้ project_name จาก response เดิม
              projectName = response.project_name || "-";
              location = response.location || "-";
            }
          }

          // ดึงผู้ดำเนินการจากชื่อผู้แจ้งซ่อม
          const operator = response.create_by_name || response.action_name || "-";

          // ดึงผู้รับเหมาช่วง (พนักงานบริหารโครงการ) จาก foreman
          let subcontractor = "-";
          if (response.foreman && response.company_id) {
            try {
              const usersRes = await callApi<any[]>(
                `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${response.company_id}`,
                'GET'
              );

              if (Array.isArray(usersRes)) {
                const foremanUser = usersRes.find((user: any) => user.running_no === response.foreman);
                if (foremanUser) {
                  subcontractor = `${foremanUser.firstName_th} ${foremanUser.lastName_th}`;
                }
              }
            } catch (subcontractorError) {
              console.error('Error fetching subcontractor:', subcontractorError);
            }
          }

          // Transform API response to match section1 structure
          const transformedData = {
            source: 'repair_construction',
            type: response.ticket_no_assign ? 2 : 1,
            id: response.serviceReq_id,
            create_date: response.create_date
              ? response.create_date.split(" ")[0]
              : "-",
            create_time: response.create_date
              ? response.create_date.split(" ")[1] || "-"
              : "-",
            username: response.create_by_name || response.action_name || "-",
            user_code: response.empCode || "-",
            position: response.positions || "-",
            part_name: response.part_name || "-",
            department: response.department_name || "-",
            phone: response.user_phone || "-",
            ticket_no: response.ticket_no_assign
              ? response.ticket_no_assign
              : response.ticket_no || "-",
            ticket_no_assign: response.ticket_no_assign || "-",
            logoUrl: "/images/logo/logo.png",
            // Additional fields from API
            company_name: response.bill_company_name || "-",
            project_name: projectName,
            problem_detail:
              response.serviceReqList?.[0]?.problem_detail ?? response.problem_detail ?? "-",
            location: response.serviceReqList?.[0]?.EquipLocation || location,
            budget: response.estimated_cost || 0,
            operator: operator,
            // ใช้ "estimate" สำหรับวันเริ่มต้น/สิ้นสุด/จำนวนวัน (ถ้าไม่มีก็แสดง "-")
            start_date: response.estimate_start_date
              ? response.estimate_start_date.split(" ")[0]
              : "-",
            end_date: response.estimate_end_date
              ? response.estimate_end_date.split(" ")[0]
              : "-",
            estimated_days: response.estimate_days?.toString() || "-",
            // เก็บข้อมูลเอกสารชุดบริหารงานก่อสร้าง
            PJ_serviceReq_doc: response.PJ_serviceReq_doc || [],
            // เก็บข้อมูลส่วนที่ 3
            engineer_name: response.engineer_name || "-",
            foreman_name: response.foreman_name || "-",
            subcontractor: subcontractor,
            // ผู้อนุมัติ (MD) + วันที่อนุมัติ (step6)
            approve_by_name_step6: response.approve_by_name_step6 || "",
            approve_date_step6: response.approve_date_step6
              ? formatThaiDateBE(response.approve_date_step6)
              : "",
            // ผู้อนุมัติ (step5) + วันที่อนุมัติ (step5)
            approve_by_name_step5: response.approve_by_name_step5 || "",
            approve_date_step5: response.approve_date_step5
              ? formatThaiDateBE(response.approve_date_step5)
              : "",
            // เก็บสถานะเพื่อใช้ในการเช็คแสดงวันที่อนุมัติ
            serviceStatus_id: response.serviceStatus_id,
            // สถานะการอนุมัติฝั่ง MD/ผู้อนุมัติ (1 = step5, 2 = step6)
            status_approve:
              response.status_approve ??
              response.approve_status ??
              response.statusApprove ??
              response.approveStatus ??
              null,
            // project status เพื่อใช้เงื่อนไขการแสดงผลหน้าอนุมัติ
            projectStatus_id: response.projectStatus_id,
            // ชื่อในวงเล็บของ "ผจก.ฝ่ายอำนวยการ"
            approve_by_name_step2: response.approve_by_name_step2 || "",
            // ผู้ดำเนินการ
            owner_part_name: response.owner_part_name || "-",
          };
          setApiData({ section1: transformedData });
        }
      } catch (error: any) {
        console.error('Error fetching data for print:', error);
        setApiError(error.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
        setApiData(null);
      } finally {
        setIsLoadingApi(false);
      }
    };

    fetchData();
  }, [isOpen, serviceReqId]);

  // Use API data if available, otherwise fallback to data prop
  const section1 = apiData?.section1 || dataSection1 || {};

  const handleDownloadPdf = async () => {
    if (!pageRef.current) return;

    // ใส่ "วันที่" ที่มุมขวาบน เฉพาะตอนกด gen PDF
    const now = new Date();
    const genDate = formatThaiDateBE(now);
    const printDateText = formatPrintDate(now);
    setPrintDate(genDate);

    setIsLoadingPdf(true);
    setIsCapturingPdf(true);
    try {
      // สร้าง canvas เล็กๆ สำหรับข้อความภาษาไทยเพื่อป้องกันฟอนต์เพี้ยนใน jspdf
      const textCanvas = document.createElement("canvas");
      const ctx = textCanvas.getContext("2d");
      if (ctx) {
        textCanvas.width = 800;
        textCanvas.height = 100;
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, textCanvas.width, textCanvas.height);
        ctx.fillStyle = "#787878";
        ctx.font = "32px Arial"; // ใช้ Arial พื้นฐานที่รองรับไทยได้ดีใน browser
        ctx.textAlign = "right";
        ctx.fillText(printDateText, 780, 60);
      }
      const textImgData = textCanvas.toDataURL("image/jpeg", 0.92);

      // รอให้ React re-render ก่อนค่อย capture (เพื่อให้ style เฉพาะตอน PDF มีผล)
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      const canvas = await html2canvas(pageRef.current, {
        scale: 1.5,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      const pdf = new jsPDF("p", "mm", "a4");
      const imgWidth = 210;
      const pageHeight = 297;

      // Margin รอบด้าน (mm)
      const leftMargin = 10;
      const rightMargin = 10;
      const topMarginFirstPage = 7; // หน้าแรกมี margin เล็กน้อย
      const topMarginOtherPages = 20; // หน้าอื่นๆ มี margin บน
      const bottomMargin = 15; // ลดระยะล่างให้ไม่เว้นเยอะเกินไป แต่ยังเหลือ space ชัด

      const printableWidth = imgWidth - leftMargin - rightMargin;
      const printableHeightFirstPage = pageHeight - topMarginFirstPage - bottomMargin;
      const printableHeightOtherPages = pageHeight - topMarginOtherPages - bottomMargin;

      // ความสูงของรูปเมื่อย่อให้พอดีกับความกว้างที่หัก margin แล้ว
      const pdfImgHeight = (canvas.height * printableWidth) / canvas.width;

      const stampGenDate = () => {
        // วันที่มุมล่างขวา (แปะเป็นรูปภาพเพื่อป้องกันฟอนต์เพี้ยน)
        const stampWidth = 60; // mm
        const stampHeight = 7.5; // mm
        pdf.addImage(
          textImgData,
          "JPEG",
          imgWidth - rightMargin - stampWidth,
          pageHeight - bottomMargin + 2,
          stampWidth,
          stampHeight
        );
      };

      let shownHeight = 0; // ความสูงของรูปที่แสดงไปแล้ว (mm)

      const addPageWithMargins = (isFirstPage: boolean) => {
        const topMargin = isFirstPage ? topMarginFirstPage : topMarginOtherPages;
        const printableHeight = isFirstPage ? printableHeightFirstPage : printableHeightOtherPages;

        // วาดรูป โดยขยับตาม margin ซ้าย และเลื่อนขึ้นตาม shownHeight
        const position = topMargin - shownHeight;
        pdf.addImage(imgData, "JPEG", leftMargin, position, printableWidth, pdfImgHeight);

        // บังขอบด้วยแถบขาว 4 ด้าน (เพื่อไม่ให้เนื้อหาล้น)
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, imgWidth, topMargin, "F"); // บน
        pdf.rect(0, pageHeight - bottomMargin, imgWidth, bottomMargin, "F"); // ล่าง
        pdf.rect(0, 0, leftMargin, pageHeight, "F"); // ซ้าย
        pdf.rect(imgWidth - rightMargin, 0, rightMargin, pageHeight, "F"); // ขวา

        // วันที่มุมล่างขวา
        stampGenDate();

        shownHeight += printableHeight;
      };

      // หน้าแรก
      addPageWithMargins(true);

      // หน้าถัดไป
      while (shownHeight < pdfImgHeight - 0.1) {
        const remaining = pdfImgHeight - shownHeight;
        const sliceHeight = Math.min(remaining, printableHeightOtherPages);

        pdf.addPage();

        // ปรับ printableHeight ชั่วคราวสำหรับหน้าสุดท้าย (ถ้าต่ำกว่า margin)
        const adjustedPrintable = sliceHeight;

        // วาดรูป
        const position = topMarginOtherPages - shownHeight;
        pdf.addImage(imgData, "JPEG", leftMargin, position, printableWidth, pdfImgHeight);

        // บังขอบ
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, imgWidth, topMarginOtherPages, "F");
        pdf.rect(0, pageHeight - bottomMargin, imgWidth, bottomMargin, "F");
        pdf.rect(0, 0, leftMargin, pageHeight, "F");
        pdf.rect(imgWidth - rightMargin, 0, rightMargin, pageHeight, "F");

        // วันที่มุมล่างขวา
        stampGenDate();

        shownHeight += adjustedPrintable;
      }

      // เปิดเป็นตัวอย่างไฟล์ในแท็บใหม่ แทนการดาวน์โหลดทันที
      const blobUrl = pdf.output("bloburl");
      window.open(blobUrl, "_blank");
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsLoadingPdf(false);
      setIsCapturingPdf(false);
      setPrintDate("");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-[1200px] p-2 lg:p-4"
      showCloseButton={false}
      disableBackdropClose={true}
      disableEscClose={true}
    >
      <div
        className="modal-body"
        style={{ overflowY: "auto", maxHeight: "80vh" }}
      >
        {/* ปุ่ม Print และ ปิด */}
        <div
          style={{
            marginInline: "35px",
            marginTop: 20,
            textAlign: "center",
            display: "flex",
            justifyContent: "center",
            gap: 12,
          }}
        >
          <button
            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
            onClick={handleDownloadPdf}
            disabled={isLoadingPdf}
          >
            {isLoadingPdf ? "Generating PDF..." : "Print"}
          </button>

          <button
            className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-400 disabled:bg-gray-200 disabled:cursor-not-allowed"
            onClick={onClose}
            disabled={isLoadingPdf}
          >
            ปิด
          </button>
        </div>

        {/* Loading or Error State */}
        {isLoadingApi && !dataSection1 && (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <p>กำลังโหลดข้อมูล...</p>
          </div>
        )}

        {apiError && !isLoadingApi && !dataSection1 && (
          <div style={{ textAlign: "center", padding: "40px", color: "red" }}>
            <p>เกิดข้อผิดพลาด: {apiError}</p>
            <p style={{ marginTop: "10px", fontSize: "14px", color: "#666" }}>
              ไม่สามารถโหลดข้อมูลได้
            </p>
          </div>
        )}

        {/* เนื้อหาเอกสาร - แสดงแค่ส่วนบน */}
        {(!isLoadingApi || dataSection1) && (
          <div
            id="print-content"
            ref={pageRef}
            style={{
              background: "#fff",
              color: "#000",
              paddingTop: isCapturingPdf ? 7 : 20, // หน้าแรกมี margin เล็กน้อยเมื่อ gen PDF
              paddingBottom: 40,
              paddingInline: 40,
              fontFamily: "TH SarabunPSK, Arial, sans-serif",
              fontSize: 16,
              border: "none",
              boxShadow: "none",
              minHeight: "400px",
              opacity: isLoadingApi && !dataSection1 ? 0.5 : 1,
            }}
          >
            {/* ส่วนบน - Header */}
            <div
              style={{
                position: "relative",
                minHeight: 50,
                marginBottom: 8,
                border: "none",
                boxShadow: "none",
              }}
            >
              {/* โลโก้ซ้ายบน */}
              <img
                src={logoDataUrl || "/images/logo/logo.png"}
                alt="logo"
                style={{
                  height: 48,
                  width: "auto",
                  position: "absolute",
                  left: 0,
                  top: 0,
                  border: "none",
                  boxShadow: "none",
                }}
              />
              {/* หัวข้อตรงกลาง */}
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "30%",
                  transform: "translateX(-50%)",
                  textAlign: "center",
                  fontWeight: "bold",
                  fontSize: "20px",
                  color: "#000",
                }}
              >
                ใบบันทึกการอนุมัติโครงการ(BOQ)
              </div>
            </div>

            {/* ส่วนที่ 1 : ข้อมูลโครงการ + วันที่ (ไม่มีเส้นคั่น/กรอบ) */}
            <div style={{ marginBottom: 10 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  alignItems: "baseline",
                  marginBottom: 6,
                }}
              >
                <div style={{ width: 260 }}>
                  <UnderlineField
                    label="วันที่"
                    value={section1?.approve_date_step6 || section1?.approve_date_step5 || printDate}
                    align="center"
                  />
                </div>
              </div>

              <div style={{ fontWeight: "bold", marginBottom: 6 }}>
                ส่วนที่ 1 : ข้อมูลโครงการ
              </div>

              {/* ข้อมูลโครงการ */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                {/* แถวที่ 1: เลขที่ใบแจ้งซ่อม | บริษัท */}
                <div style={{ display: "flex", gap: 12 }}>
                  <div style={{ width: "30%", marginTop: 6 }}>
                    <UnderlineField
                      label="เลขที่ใบแจ้งซ่อม"
                      value={section1?.ticket_no || ""}
                    />
                  </div>
                  <div style={{ width: "70%", marginTop: 6 }}>
                    <UnderlineField label="บริษัท" value={section1?.company_name || ""} />
                  </div>
                </div>

                {/* แถวที่ 2: ชื่อโครงการ | สถานที่ */}
                <div style={{ display: "flex", gap: 12 }}>
                  <div style={{ width: "60%", marginTop: 6 }}>
                    <UnderlineField label="ชื่อโครงการ" value={section1?.problem_detail || ""} />
                  </div>
                  <div style={{ width: "40%", marginTop: 6 }}>
                    <UnderlineField label="สถานที่" value={section1?.location || ""} />
                  </div>
                </div>

                {/* แถวที่ 3: งบประมาณ | ผู้ดำเนินการ */}
                <div style={{ display: "flex", gap: 12 }}>
                  <div style={{ width: "60%", marginTop: 6 }}>
                    <UnderlineField
                      label="งบประมาณ"
                      value={
                        section1?.budget
                          ? `${Number(section1.budget).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                          : ""
                      }
                      afterLabel="บาท"
                      align="right"
                    />
                  </div>
                  <div style={{ width: "40%", marginTop: 6 }}>
                    <UnderlineField
                      label="ผู้ดำเนินการ"
                      value={section1.owner_part_name || ""}
                    />
                  </div>
                </div>

                {/* แถวที่ 4: ประมาณการระยะเวลาทำงาน (จำนวนวัน) | วันเริ่มต้น | วันสิ้นสุด */}
                <div style={{ display: "flex", gap: 6 }}>
                  <div style={{ width: "30%", marginTop: 6 }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                      <span style={{ whiteSpace: "nowrap" }}>ประมาณการระยะเวลาทำงาน (จำนวนวัน)</span>
                    </div>
                  </div>
                  <div style={{ width: "25%", marginTop: 6 }}>
                    <UnderlineField label="วันเริ่มต้น" value={section1?.start_date || ""} />
                  </div>
                  <div style={{ width: "35%" }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                      <div style={{ flex: 1 }}>
                        <UnderlineField label="วันสิ้นสุด" value={section1?.end_date || ""} />
                      </div>
                      <div style={{ width: 80, marginTop: 6 }}>
                        <UnderlineField
                          label=""
                          value={section1?.estimated_days || ""}
                          align="center"
                        />
                      </div>
                      <span style={{ whiteSpace: "nowrap", marginLeft: 8 }}>วัน</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ส่วนที่ 2 : เอกสารชุดบันทึกงานก่อสร้าง */}
            <div style={{ marginTop: 6, marginBottom: 8 }}>
              <div style={{ fontWeight: "bold", marginBottom: 6 }}>
                ส่วนที่ 2 : เอกสารชุดบันทึกงานก่อสร้าง
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(() => {
                  const docs = section1?.PJ_serviceReq_doc || [];
                  const hasBoq = docs.some((d: any) => d.docType_id === 1);
                  const hasWorkPlan = docs.some((d: any) => d.docType_id === 2);
                  const hasSafety = docs.some((d: any) => d.docType_id === 3);
                  const hasCertificate = docs.some((d: any) => d.docType_id === 4);
                  const otherDocs = docs.filter((d: any) => d.docType_id === 5);

                  return (
                    <>
                      <CheckboxLine
                        label="แบบบันทึกการอนุมัติโครงการและราคาต่อหน่วย(BOQ)"
                        checked={hasBoq}
                        isPdf={isCapturingPdf}
                      />
                      <CheckboxLine
                        label="สำเนาสัญญาจ้าง"
                        checked={hasCertificate}
                        isPdf={isCapturingPdf}
                      />
                      <CheckboxLine
                        label="แผนการดำเนินงาน"
                        checked={hasWorkPlan}
                        isPdf={isCapturingPdf}
                      />
                      <CheckboxLine
                        label="แบบแปลนก่อสร้าง"
                        checked={hasSafety}
                        isPdf={isCapturingPdf}
                      />
                      {otherDocs.length > 0 && (
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 14, height: 14, border: "1px solid #333", backgroundColor: "#000", position: "relative" }}>
                            <span
                              style={{
                                position: "absolute",
                                top: isCapturingPdf ? "38%" : "50%",
                                left: "50%",
                                transform: "translate(-50%, -50%)",
                                color: "#fff",
                                fontSize: "10px",
                                fontWeight: "bold",
                                lineHeight: 1,
                              }}
                            >
                              ✓
                            </span>
                          </div>
                          {/* ให้เส้นประลากได้ยาวสุด (ตามพื้นที่ที่เหลือ) */}
                          <div style={{ flex: 1, marginTop: 6 }}>
                            <UnderlineField
                              label="อื่นๆระบุ"
                              value={otherDocs.map((d: any) => d.description || d.file_name).filter(Boolean).join(", ")}
                            />
                          </div>
                        </div>
                      )}
                      {otherDocs.length === 0 && (
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 14, height: 14, border: "1px solid #333" }} />
                          {/* ให้เส้นประลากได้ยาวสุด (ตามพื้นที่ที่เหลือ) */}
                          <div style={{ flex: 1, marginTop: 6 }}>
                            <UnderlineField label="อื่นๆระบุ" />
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* ส่วนที่ 3 : การขออนุมัติงาน */}
            <div style={{ marginTop: 6, marginBottom: 8 }}>
              <div style={{ fontWeight: "bold", marginBottom: 6 }}>
                ส่วนที่ 3 : การขออนุมัติงาน
              </div>
              {/* ให้เส้นประของผู้ควบคุมงาน/ผู้รับเหมาช่วงยาวสุดตามหน้ากระดาษ */}
              <div style={{ display: "flex", gap: 16 }}>
                <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                    <span style={{ width: 18 }}>1)</span>
                    <div style={{ flex: 1 }}>
                      <UnderlineField label="ผู้ควบคุมงาน :" value={section1?.foreman_name || ""} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                    <span style={{ width: 18 }}>2)</span>
                    <div style={{ flex: 1 }}>
                      <UnderlineField label="ผู้รับเหมาช่วง :"
                        value={supplierNamesFromBoq || ""}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ส่วนที่ 4 : รายการค่าใช้จ่าย */}
            <div style={{ marginTop: 6 }}>
              <div style={{ fontWeight: "bold", marginBottom: 6 }}>
                ส่วนที่ 4 : รายการค่าใช้จ่าย
              </div>
              <div style={{ fontSize: 13, lineHeight: "18px" }}>
                <div
                  style={{
                    fontWeight: "bold",
                    marginBottom: 6,
                    display: "inline-block",
                    textDecorationLine: "underline",
                    textDecorationStyle: "double",
                    textUnderlineOffset: 2,
                  }}
                >
                  นิยาม
                </div>
                <div style={{ marginBottom: 6 }}>
                  <span style={{ fontWeight: "bold", textDecoration: "underline" }}>
                    ค่าจ้างเหมา
                  </span>{" "}
                  คือ ผู้รับจ้างเหมาทั้งค่าวัสดุและค่าแรงตลอดจนจัดหาอุปกรณ์เครื่องมือ/เครื่องจักรทั้งหมดที่ใช้ในการก่อสร้างทั้งหมด
                </div>
                <div>
                  <span style={{ fontWeight: "bold", textDecoration: "underline" }}>
                    ค่าแรง
                  </span>{" "}
                  คือ ผู้รับจ้างเหมาจัดหาแต่ค่าแรงเท่านั้น
                </div>
              </div>
            </div>

            {/* ตาราง BOQ */}
            <div style={{ marginTop: 8 }}> {/* ลบ overflowX: "auto" ออกเพื่อให้ html2canvas ไม่วาดแถบสีเทาทับ */}
              <table
                style={{
                  width: "100%",
                  // ใช้ collapse เพื่อให้เส้นขอบแนวตั้งแสดงชัดเจนใน PDF
                  borderCollapse: "collapse",
                  border: "1px solid #333",
                  fontSize: "12px",
                  tableLayout: "fixed", // ล็อคความกว้างเพื่อให้การคำนวณตำแหน่งตัวอักษรแม่นยำ
                }}
              >
                <thead>
                  <tr>
                    <th
                      rowSpan={3}
                      style={{
                        border: "1px solid #333",
                        borderRight: "1px solid #333",
                        padding: "4px 2px",
                        textAlign: "right",
                        width: "35px",
                        backgroundColor: "#ffffff",
                      }}
                    >
                      No.
                    </th>
                    <th
                      rowSpan={3}
                      style={{
                        border: "1px solid #333",
                        borderLeft: "1px solid #333",
                        padding: "4px 12px",
                        textAlign: "center",
                        width: "220px",
                        backgroundColor: "#ffffff",
                      }}
                    >
                      รายการ
                    </th>
                    <th
                      rowSpan={3}
                      style={{
                        border: "1px solid #333",
                        padding: "4px 4px",
                        textAlign: "center",
                        width: "60px",
                        backgroundColor: "#ffffff",
                      }}
                    >
                      ปริมาณ
                    </th>
                    <th
                      rowSpan={3}
                      style={{
                        border: "1px solid #333",
                        padding: "4px 4px",
                        textAlign: "center",
                        width: "50px",
                        backgroundColor: "#ffffff",
                      }}
                    >
                      หน่วย
                    </th>
                    <th
                      colSpan={6} // แก้จาก 7 เป็น 6 เพื่อให้ตรงกับจำนวนคอลัมน์จริง ป้องกันตัวหนังสือแตก "ะ ้"
                      style={{
                        border: "1px solid #333",
                        padding: "6px 8px",
                        textAlign: "center",
                        backgroundColor: "#d1fae5",
                      }}
                    >
                      A: ประมาณการมูลค่าโครงการขอเสนออนุมัติ
                    </th>
                  </tr>
                  <tr>
                    <th
                      colSpan={2}
                      style={{
                        border: "1px solid #333",
                        padding: "6px 8px", // เพิ่มระยะบน/ล่าง กันชิดเส้นขอบล่างใน PDF
                        textAlign: "center",
                        background: "#dbeafe",
                        width: "140px",
                        verticalAlign: "middle",
                      }}
                    >
                      ค่าวัสดุ
                    </th>
                    <th
                      colSpan={2}
                      style={{
                        border: "1px solid #333",
                        padding: "6px 8px", // เพิ่มระยะบน/ล่าง กันชิดเส้นขอบล่างใน PDF
                        textAlign: "center",
                        background: "#d1fae5",
                        width: "140px",
                        verticalAlign: "middle",
                      }}
                    >
                      ราคาค่าแรง
                    </th>
                    <th
                      rowSpan={2}
                      style={{
                        border: "1px solid #333",
                        padding: "6px 8px", // เพิ่มระยะบน/ล่าง กันชิดเส้นขอบล่างใน PDF
                        textAlign: "center",
                        width: "100px",
                        background: "#f3f4f6",
                        verticalAlign: "middle",
                      }}
                    >
                      รวมทั้งสิ้น
                    </th>
                    <th
                      rowSpan={2}
                      style={{
                        border: "1px solid #333",
                        padding: "6px 8px", // เพิ่มระยะบน/ล่าง กันชิดเส้นขอบล่างใน PDF
                        textAlign: "center",
                        width: "90px",
                        background: "#f3f4f6",
                        verticalAlign: "middle",
                      }}
                    >
                      คำอธิบาย
                    </th>
                  </tr>
                  <tr style={{ fontSize: "10px" }}>
                    <th style={{ border: "1px solid #333", padding: "4px 4px", textAlign: "center", background: "#dbeafe", verticalAlign: "middle" }}>ราคา/หน่วย</th>
                    <th style={{ border: "1px solid #333", padding: "4px 4px", textAlign: "center", background: "#dbeafe", verticalAlign: "middle" }}>รวมค่าวัสดุ</th>
                    <th style={{ border: "1px solid #333", padding: "4px 4px", textAlign: "center", background: "#d1fae5", verticalAlign: "middle" }}>ราคา/หน่วย</th>
                    <th
                      className="forceLastThBg"
                      style={{
                        border: "1px solid #333",
                        padding: "4px 4px",
                        textAlign: "center",
                        background: "#d1fae5",
                        verticalAlign: "middle",
                        ...({ ["--force-bg" as any]: "#d1fae5" } as any),
                      }}
                    >
                      รวมค่าแรง
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {projectItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        style={{
                          border: "1px solid #333",
                          padding: "24px",
                          textAlign: "center",
                          color: "#6b7280",
                        }}
                      >
                        ไม่พบรายการค่าใช้จ่าย
                      </td>
                    </tr>
                  ) : (
                    <>
                      {projectItems.map((parent) => (
                        <React.Fragment key={parent.id}>
                          {/* Parent Row */}
                          <tr style={{ backgroundColor: "#f0f9ff", fontWeight: "bold" }}>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 2px", textAlign: "right", backgroundColor: "#bae6fd" }}>
                              {parent.itemNo}
                            </td>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 12px", backgroundColor: "#bae6fd" }}>
                              {parent.name}
                            </td>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#bae6fd", whiteSpace: "nowrap" }}>
                              {parent.quantity > 0 ? parent.quantity.toFixed(2) : ""}
                            </td>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 4px", textAlign: "center", backgroundColor: "#bae6fd" }}>
                              {parent.unit}
                            </td>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#bae6fd", whiteSpace: "nowrap" }}>
                              {parent.pricePerUnit > 0 ? parent.pricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                            </td>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#bae6fd", whiteSpace: "nowrap" }}>
                              {parent.total > 0 ? parent.total.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                            </td>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#bae6fd", whiteSpace: "nowrap" }}>
                              {parent.laborPricePerUnit > 0 ? parent.laborPricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                            </td>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#bae6fd", whiteSpace: "nowrap" }}>
                              {parent.laborTotal > 0 ? parent.laborTotal.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                            </td>
                            <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", fontWeight: "600", backgroundColor: "#bae6fd", whiteSpace: "nowrap" }}>
                              {parent.sumAllTotal > 0 ? parent.sumAllTotal.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                            </td>
                            <td
                              className="forceLastThBg"
                              style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "center", ...({ ["--force-bg" as any]: "#bae6fd" } as any) }}
                            >
                              {"\u00A0"}
                            </td>
                          </tr>

                          {/* Child/Section Rows with Grandchildren */}
                          {parent.children.map((item) => {
                            if (isSectionItem(item)) {
                              const section = item;
                              return (
                                <React.Fragment key={section.id}>
                                  {/* Section Row (1.1 งานพื้น) - แสดงเฉพาะเลขและชื่อ ไม่มีตัวเลข แยก 8 เซลล์เพื่อให้มีเส้นแนวตั้ง */}
                                  <tr style={{ backgroundColor: "#f0f9ff", color: "#0c4a6e", fontWeight: "500" }}>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 2px", textAlign: "right", backgroundColor: "#e0f2fe" }}>
                                      {section.itemNo}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 12px", backgroundColor: "#e0f2fe" }}>
                                      {section.name}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", backgroundColor: "#e0f2fe" }}>{"\u00A0"}</td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 4px", backgroundColor: "#e0f2fe" }}>{"\u00A0"}</td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", backgroundColor: "#e0f2fe" }}>{"\u00A0"}</td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", backgroundColor: "#e0f2fe" }}>{"\u00A0"}</td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", backgroundColor: "#e0f2fe" }}>{"\u00A0"}</td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", backgroundColor: "#e0f2fe" }}>{"\u00A0"}</td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", backgroundColor: "#e0f2fe" }}>{"\u00A0"}</td>
                                    <td
                                      className="forceLastThBg"
                                      style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", ...({ ["--force-bg" as any]: "#e0f2fe" } as any) }}
                                    >
                                      {"\u00A0"}
                                    </td>
                                  </tr>
                                  {/* Child Rows under Section */}
                                  {section.children.map((child) => (
                                    <React.Fragment key={child.id}>
                                      {/* Child Row (1.1.1 พื้น ค.ส.ล. ผิวขัดมันเรียบ) */}
                                      <tr style={{ color: "#444" }}>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 2px", color: "#0c4a6e", textAlign: "right" }}>
                                          {child.itemNo}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 12px", color: "#0c4a6e", fontWeight: "500" }}>
                                          {child.name}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                          {child.quantity > 0 ? child.quantity.toFixed(2) : ""}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 4px", textAlign: "center" }}>
                                          {child.unit}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                          {child.pricePerUnit > 0 ? child.pricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                          {child.pricePerUnit > 0 && child.total > 0 ? child.total.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                          {child.laborPricePerUnit > 0 ? child.laborPricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                          {child.laborTotal > 0 ? child.laborTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                          {child.sumAllTotal > 0 ? child.sumAllTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                        </td>
                                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 4px", textAlign: "center", wordBreak: "break-word", maxWidth: 80, fontSize: 11 }}>
                                          {child.description}
                                        </td>
                                      </tr>
                                      {/* Grandchild Rows */}
                                      {child.children.map((grandchild) => (
                                        <tr key={grandchild.id} style={{ color: "#777" }}>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 2px", minWidth: 1, textAlign: "right" }}>{"\u00A0"}</td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 12px 6px 28px", color: "#6b7280" }}>
                                            <div style={{ lineHeight: "14px" }}>- {grandchild.name}</div>
                                            {grandchild?.isOther === true ? (
                                              <div style={{ marginTop: 2, marginBottom: 2, color: "#ea580c", fontSize: "10px", lineHeight: "12px" }}>
                                                Other
                                              </div>
                                            ) : (grandchild.partNo && String(grandchild.partNo).trim() !== '' && String(grandchild.partNo).trim() !== '0') ||
                                              (grandchild.purchaseCompanyCode && String(grandchild.purchaseCompanyCode).trim() !== '') ||
                                              (grandchild.ref_productDescription && String(grandchild.ref_productDescription).trim() !== '') ? (
                                              <div style={{ marginTop: 2, marginBottom: 2, color: "#ea580c", fontSize: "10px", lineHeight: "12px" }}>
                                                ({[grandchild?.purchaseCompanyCode, grandchild.partNo, grandchild.ref_productDescription].filter(Boolean).join(' | ')})
                                              </div>
                                            ) : null}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                            {grandchild.quantity > 0 ? grandchild.quantity.toFixed(2) : ""}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 4px", textAlign: "center" }}>
                                            {grandchild.unit}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                            {grandchild.pricePerUnit > 0 ? grandchild.pricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                            {grandchild.pricePerUnit > 0 && grandchild.total > 0 ? grandchild.total.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                            {grandchild.laborPricePerUnit > 0 ? grandchild.laborPricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                            {grandchild.laborTotal > 0 ? grandchild.laborTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                            {grandchild.sumAllTotal > 0 ? grandchild.sumAllTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 4px", textAlign: "center", wordBreak: "break-word", maxWidth: 80, fontSize: 11 }}>
                                            {grandchild.description}
                                          </td>
                                        </tr>
                                      ))}
                                      {/* Summary row for child */}
                                      {child.children.length > 0 && (
                                        <tr style={{ backgroundColor: "#e5e7eb", fontWeight: "600", color: "#374151" }}>
                                          <td colSpan={5} style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 12px", textAlign: "center", backgroundColor: "#e5e7eb" }}>
                                            รวมราคา {child.name}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#e5e7eb", whiteSpace: "nowrap" }}>
                                            {child.children.reduce((sum, gc) => sum + gc.total, 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", backgroundColor: "#e5e7eb" }}>{"\u00A0"}</td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#e5e7eb", whiteSpace: "nowrap" }}>
                                            {child.children.reduce((sum, gc) => sum + gc.laborTotal, 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                                          </td>
                                          <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#e5e7eb", whiteSpace: "nowrap" }}>
                                            {child.children.reduce((sum, gc) => sum + gc.sumAllTotal, 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                                          </td>
                                          <td
                                            className="forceLastThBg"
                                            style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "center", ...({ ["--force-bg" as any]: "#e5e7eb" } as any) }}
                                          >
                                            {"\u00A0"}
                                          </td>
                                        </tr>
                                      )}
                                    </React.Fragment>
                                  ))}
                                </React.Fragment>
                              );
                            }
                            const child = item as ChildItem;
                            return (
                              <React.Fragment key={child.id}>
                                {/* Child Row (Level 2) - โครงสร้าง 3 ระดับ */}
                                <tr style={{ color: "#444" }}>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 2px", color: "#0c4a6e", textAlign: "right" }}>
                                    {child.itemNo}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 12px", color: "#0c4a6e", fontWeight: "500" }}>
                                    {child.name}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                    {child.quantity > 0 ? child.quantity.toFixed(2) : ""}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 4px", textAlign: "center" }}>
                                    {child.unit}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                    {child.pricePerUnit > 0 ? child.pricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                    {child.pricePerUnit > 0 && child.total > 0 ? child.total.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                    {child.laborPricePerUnit > 0 ? child.laborPricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                    {child.laborTotal > 0 ? child.laborTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                    {child.sumAllTotal > 0 ? child.sumAllTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                  </td>
                                  <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "4px 4px", textAlign: "center", wordBreak: "break-word", maxWidth: 80, fontSize: 11 }}>
                                    {child.description}
                                  </td>
                                </tr>

                                {/* Grandchild Rows (Level 3) */}
                                {child.children.map((grandchild) => (
                                  <tr key={grandchild.id} style={{ color: "#777" }}>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 2px", minWidth: 1, textAlign: "right" }}>{"\u00A0"}</td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 12px 6px 28px", color: "#6b7280" }}>
                                      <div style={{ lineHeight: "14px" }}>- {grandchild.name}</div>
                                      {grandchild?.isOther === true ? (
                                        <div
                                          style={{
                                            marginTop: 2,
                                            marginBottom: 2,
                                            color: "#ea580c",
                                            fontSize: "10px",
                                            lineHeight: "12px",
                                          }}
                                        >
                                          Other
                                        </div>
                                      ) : (grandchild.partNo || grandchild.purchaseCompanyCode) &&
                                        String(grandchild.partNo || '').trim() !== '' &&
                                          String(grandchild.partNo || '').trim() !== '0' ? (
                                          <div
                                            style={{
                                              marginTop: 2,
                                              marginBottom: 2,
                                              color: "#ea580c",
                                              fontSize: "10px",
                                              lineHeight: "12px",
                                            }}
                                          >
                                            ({[grandchild?.purchaseCompanyCode, grandchild.partNo, grandchild.ref_productDescription].filter(Boolean).join(' | ')})
                                          </div>
                                        ) : null}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                      {grandchild.quantity > 0 ? grandchild.quantity.toFixed(2) : ""}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 4px", textAlign: "center" }}>
                                      {grandchild.unit}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                      {grandchild.pricePerUnit > 0 ? grandchild.pricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                      {grandchild.pricePerUnit > 0 && grandchild.total > 0 ? grandchild.total.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                      {grandchild.laborPricePerUnit > 0 ? grandchild.laborPricePerUnit.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                      {grandchild.laborTotal > 0 ? grandchild.laborTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                      {grandchild.sumAllTotal > 0 ? grandchild.sumAllTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 }) : ""}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 4px", textAlign: "center", wordBreak: "break-word", maxWidth: 80, fontSize: 11 }}>
                                      {grandchild.description}
                                    </td>
                                  </tr>
                                ))}

                                {/* Summary row for child (if has grandchildren) */}
                                {child.children.length > 0 && (
                                  <tr style={{ backgroundColor: "#e5e7eb", fontWeight: "600", color: "#374151" }}>
                                    <td colSpan={5} style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 12px", textAlign: "center", backgroundColor: "#e5e7eb" }}>
                                      รวมราคา {child.name}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#e5e7eb", whiteSpace: "nowrap" }}>
                                      {child.children.reduce((sum, gc) => sum + gc.total, 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", backgroundColor: "#e5e7eb" }}>{"\u00A0"}</td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#e5e7eb", whiteSpace: "nowrap" }}>
                                      {child.children.reduce((sum, gc) => sum + gc.laborTotal, 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                                    </td>
                                    <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#e5e7eb", whiteSpace: "nowrap" }}>
                                      {child.children.reduce((sum, gc) => sum + gc.sumAllTotal, 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                                    </td>
                                    <td
                                      className="forceLastThBg"
                                      style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "center", ...({ ["--force-bg" as any]: "#e5e7eb" } as any) }}
                                    >
                                      {"\u00A0"}
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}

                          {/* Summary row for parent (if has children) */}
                          {parent.children.length > 0 && (
                            <tr style={{ backgroundColor: "#fef3c7", fontWeight: "bold", color: "#000" }}>
                              <td colSpan={5} style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 12px", backgroundColor: "#fef3c7", textAlign: "center" }}>
                                รวม {parent.name}
                              </td>
                              <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#fef3c7", whiteSpace: "nowrap" }}>
                                {parent.total.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                              </td>
                              <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", backgroundColor: "#fef3c7" }}>{"\u00A0"}</td>
                              <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#fef3c7", whiteSpace: "nowrap" }}>
                                {parent.laborTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                              </td>
                              <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#fef3c7", whiteSpace: "nowrap" }}>
                                {parent.sumAllTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                              </td>
                              <td
                                className="forceLastThBg"
                                style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "center", ...({ ["--force-bg" as any]: "#fef3c7" } as any) }}
                              >
                                {"\u00A0"}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}

                      {/* Grand Total Row */}
                      <tr style={{ fontWeight: "600", backgroundColor: "#f3f4f6" }}>
                        <td
                          colSpan={5}
                          style={{
                            border: "1px solid #333",
                            borderLeft: "1px solid #333",
                            borderRight: "1px solid #333",
                            padding: "6px 12px",
                            textAlign: "right",
                            backgroundColor: "#f3f4f6",
                          }}
                        >
                          <span>รวม</span>
                        </td>
                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#f3f4f6" }}>{"\u00A0"}</td>
                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "center", backgroundColor: "#f3f4f6" }}>-</td>
                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#f3f4f6" }}>{"\u00A0"}</td>
                        <td style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "right", backgroundColor: "#fef3c7", fontWeight: "bold", whiteSpace: "nowrap" }}>
                          {projectItems.reduce((sum, parent) => sum + parent.sumAllTotal, 0).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td
                          className="forceLastThBg"
                          style={{ border: "1px solid #333", borderLeft: "1px solid #333", borderRight: "1px solid #333", padding: "6px 8px", textAlign: "center", ...({ ["--force-bg" as any]: "#f3f4f6" } as any) }}
                        >
                          {"\u00A0"}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>

            {/* ส่วนลงนาม/อนุมัติ (ต่อจากตาราง) */}
            <div style={{ marginTop: 14 }}>
              <div style={{ display: "flex", width: "100%", border: "1px solid #333", minHeight: 210, overflow: "hidden" }}>
                {/* ซ้าย: ผู้อนุมัติ */}
                <div
                  style={{
                    width: "50%",
                    borderRight: "1px solid #333",
                    padding: 12,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div style={{ textAlign: "center", fontWeight: "bold", marginTop: 6 }}>
                    ผู้อนุมัติ
                  </div>

                  <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                    <div style={{ display: "flex", justifyContent: "center" }}>
                      <div style={{ width: 280, position: "relative" }}>
                        {Number(section1?.serviceStatus_id) === 9 && (
                          <div
                            style={{
                              position: "absolute",
                              left: "50%",
                              top: isCapturingPdf ? -28 : -20,
                              transform: "translateX(-50%)",
                              width: "100%",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              textAlign: "center",
                              gap: 2,
                              pointerEvents: "none",
                              zIndex: isCapturingPdf ? 1 : "auto",
                            }}
                          >
                            <span style={{ backgroundColor: isCapturingPdf ? "#fff" : "transparent", padding: isCapturingPdf ? "0 6px" : 0 }}>Digitally Signed by</span>
                            <span style={{ backgroundColor: isCapturingPdf ? "#fff" : "transparent", padding: isCapturingPdf ? "0 6px" : 0 }}>
                              {Number(section1?.status_approve) === 1
                                ? section1?.approve_by_name_step5 || " "
                                : Number(section1?.status_approve) === 2
                                  ? section1?.approve_by_name_step6 || " "
                                  : " "}
                            </span>
                          </div>
                        )}
                        <UnderlineField
                          label=""
                          value=""
                          align="center"
                        />
                      </div>
                    </div>
                    {/* วงเล็บต้องมีเส้นจุดตลอด (ทำเป็นเส้น dotted ใต้ข้อความแบบ UnderlineField) */}
                    {/* <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "baseline",
                        gap: 4,
                        marginTop: 6,
                      }}
                    >
                      <span>(</span>
                      <span
                        style={{
                          width: 240,
                          minHeight: 26,
                          lineHeight: "24px",
                          padding: "0 4px 4px",
                          borderBottom: "2px dotted #333",
                          display: "inline-block",
                          textAlign: "center",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {section1?.approve_by_name_step6 || " "}
                      </span>
                      <span>)</span>
                    </div> */}
                  </div>

                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <div style={{ width: 280 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                        <span style={{ whiteSpace: "nowrap" }}>วันที่อนุมัติ</span>
                        <span
                          style={{
                            flex: 1,
                            minHeight: 30,
                            lineHeight: isCapturingPdf ? "30px" : "24px",
                            padding: isCapturingPdf ? "0 4px 10px" : "0 4px 4px",
                            borderBottom: "2px dotted #333",
                            whiteSpace: "pre-wrap",
                            overflowWrap: "break-word",
                            display: "inline-block",
                            textAlign: "left",
                          }}
                        >
                          {Number(section1?.serviceStatus_id) === 9
                            ? Number(section1?.status_approve) === 1
                              ? section1?.approve_date_step5 || " "
                              : Number(section1?.status_approve) === 2
                                ? section1?.approve_date_step6 || " "
                                : " "
                            : " "}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ขวา: ลงชื่อ 2 ช่อง */}
                <div style={{ width: "50%", display: "flex", flexDirection: "column", minHeight: 0, gap: 24, justifyContent: "center", paddingTop: 36, paddingBottom: 16 }}>
                  <div
                    style={{
                      flex: "none",
                      paddingLeft: 12,
                      paddingRight: 12,
                      paddingBottom: 0,
                      paddingTop: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    {/* เส้นประของ "ลงชื่อ" ต้องอยู่ตำแหน่งเดิม (เหมือน UnderlineField) */}
                    {/* Digitally Signed by + ชื่อให้ลอยทับด้านบน โดยไม่ดันเส้นประลง */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: 8,
                      }}
                    >
                      <span style={{ whiteSpace: "nowrap" }}>ลงชื่อ</span>
                      <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            position: "absolute",
                            left: "50%",
                            top: isCapturingPdf ? -28 : -20,
                            transform: "translateX(-50%)",
                            width: "100%",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            textAlign: "center",
                            gap: 2,
                            pointerEvents: "none",
                            zIndex: isCapturingPdf ? 1 : "auto",
                          }}
                        >
                          <span style={{ backgroundColor: isCapturingPdf ? "#fff" : "transparent", padding: isCapturingPdf ? "0 6px" : 0 }}>Digitally Signed by</span>
                          <span style={{ backgroundColor: isCapturingPdf ? "#fff" : "transparent", padding: isCapturingPdf ? "0 6px" : 0 }}>{section1?.engineer_name || " "}</span>
                        </div>
                        <span
                          style={{
                            width: "100%",
                            minHeight: 30,
                            lineHeight: "24px",
                            padding: "0 4px 4px",
                            borderBottom: "2px dotted #333",
                            whiteSpace: "pre-wrap",
                            overflowWrap: "break-word",
                            display: "inline-block",
                            textAlign: "center",
                          }}
                        >
                          {"\u00A0"}
                        </span>
                      </div>
                      <span style={{ whiteSpace: "nowrap" }}>พนักงานบริหารโครงการ</span>
                    </div>
                    {/* <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "baseline",
                        gap: 4,
                        textAlign: "center",
                        marginTop: 12,
                      }}
                    >
                      <span>(</span>
                      <span
                        style={{
                          width: 240,
                          minHeight: 26,
                          lineHeight: "24px",
                          padding: "0 4px 4px",
                          borderBottom: "2px dotted #333",
                          display: "inline-block",
                          textAlign: "center",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {section1?.engineer_name || " "}
                      </span>
                      <span>)</span>
                    </div> */}
                  </div>
                  <div style={{ flex: "none", padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                    {/* เส้นประของ "ลงชื่อ" ต้องอยู่ตำแหน่งเดิม (เหมือน UnderlineField) */}
                    {/* Digitally Signed by + ชื่อให้ลอยทับด้านบน โดยไม่ดันเส้นประลง */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: 8,
                      }}
                    >
                      <span style={{ whiteSpace: "nowrap" }}>ลงชื่อ</span>
                      <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
                        {(Number(section1?.serviceStatus_id) === 8 || Number(section1?.serviceStatus_id) === 9) && (
                          <div
                            style={{
                              position: "absolute",
                              left: "50%",
                              top: isCapturingPdf ? -28 : -20,
                              transform: "translateX(-50%)",
                              width: "100%",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              textAlign: "center",
                              gap: 2,
                              pointerEvents: "none",
                              zIndex: isCapturingPdf ? 1 : "auto",
                            }}
                          >
                            <span style={{ backgroundColor: isCapturingPdf ? "#fff" : "transparent", padding: isCapturingPdf ? "0 6px" : 0 }}>Digitally Signed by</span>
                            <span style={{ backgroundColor: isCapturingPdf ? "#fff" : "transparent", padding: isCapturingPdf ? "0 6px" : 0 }}>{section1?.approve_by_name_step5 || " "}</span>
                          </div>
                        )}
                        <span
                          style={{
                            width: "100%",
                            minHeight: 30,
                            lineHeight: "24px",
                            padding: "0 4px 4px",
                            borderBottom: "2px dotted #333",
                            whiteSpace: "pre-wrap",
                            overflowWrap: "break-word",
                            display: "inline-block",
                            textAlign: "center",
                          }}
                        >
                          {"\u00A0"}
                        </span>
                      </div>
                      <span style={{ whiteSpace: "nowrap", display: "inline-block", minWidth: 160, textAlign: "left" }}>ผู้จัดการฝ่าย</span>
                    </div>
                    {/* <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "baseline",
                        gap: 4,
                        textAlign: "center",
                        marginTop: 12,
                      }}
                    >
                      <span>(</span>
                      <span
                        style={{
                          width: 240,
                          minHeight: 26,
                          lineHeight: "24px",
                          padding: "0 4px 4px",
                          borderBottom: "2px dotted #333",
                          display: "inline-block",
                          textAlign: "center",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {section1?.approve_by_name_step5 || " "}
                      </span>
                      <span>)</span>
                    </div> */}

                    {/* วันที่อนุมัติ (step5) */}
                    <div style={{ display: "flex", alignItems: "baseline", gap: 16, paddingTop: 6 }}>
                      <span style={{ whiteSpace: "nowrap" }}>วันที่อนุมัติ</span>
                      <span
                        style={{
                          flex: 0.6,
                          minHeight: 30,
                          lineHeight: isCapturingPdf ? "30px" : "24px",
                          padding: isCapturingPdf ? "0 4px 10px 34px" : "0 4px 4px 34px",
                          borderBottom: "2px dotted #333",
                          display: "inline-block",
                          textAlign: "left",
                        }}
                      >
                        {(Number(section1?.serviceStatus_id) === 8 || Number(section1?.serviceStatus_id) === 9)
                          ? (section1?.approve_date_step5 || "\u00A0")
                          : "\u00A0"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

