'use client';
import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import callApi from '@/services/api';

/** แยกคอลัมน์ No. กับรายการให้ชัด — ใช้ชุดเดียวกับหน้า expenses-by-project */
const noColDivider = 'border-r border-gray-300';

export type EstimatedGrandchildItem = {
  id: string;
  name: string;
  partNo?: string | null;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  laborPricePerUnit: number;
  laborTotal: number;
  sumAllTotal: number;
  description?: string;
  isOther?: boolean;
  purchaseCompanyCode?: string;
  laborUnit?: string;
  productDescription?: string | null;
  priceOrderCompleted?: number;
  /** ผู้รับผิดชอบค่าแรง: 0=ไม่ระบุ, 1=คนงาน PTG, 2=ผู้รับเหมา */
  isResponsible?: 0 | 1 | 2;
};

export type EstimatedChildItem = {
  id: string;
  itemNo: number | string;
  name: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  laborPricePerUnit: number;
  laborTotal: number;
  sumAllTotal: number;
  description?: string;
  children: EstimatedGrandchildItem[];
  // optional: ใช้กรณี parent.children เป็นแบบ flat แล้วต้อง group เป็น section
  sectionItemNo?: string;
  sectionName?: string;
};

export type EstimatedSectionItem = {
  id: string;
  itemNo: number | string;
  name: string;
  children: EstimatedChildItem[];
};

export type EstimatedParentItem = {
  id: string;
  itemNo: number | string;
  name: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  laborPricePerUnit: number;
  laborTotal: number;
  sumAllTotal: number;
  // รองรับทั้ง children เป็น Section[] หรือ Child[] (บางหน้าทำ flat ไว้)
  children: Array<EstimatedSectionItem | EstimatedChildItem>;
};

type GroupedSection = {
  key: string;
  itemNo?: string;
  name?: string;
  children: EstimatedChildItem[];
};

function isSection(x: EstimatedSectionItem | EstimatedChildItem): x is EstimatedSectionItem {
  return (x as EstimatedSectionItem)?.children?.[0] != null && (x as any)?.name != null && (x as any)?.itemNo != null &&
    // section.children เป็น ChildItem (ต้องมี children: GrandchildItem[])
    Array.isArray((x as any).children) &&
    ((x as any).children.length === 0 || Array.isArray((x as any).children[0]?.children));
}

function parseSectionNoFromItemNo(itemNo: number | string): string | undefined {
  const str = String(itemNo ?? '').trim();
  if (!str) return undefined;
  const parts = str.split('.');
  if (parts.length < 2) return undefined;
  return `${parts[0]}.${parts[1]}`;
}

function normalizeToSections(children: Array<EstimatedSectionItem | EstimatedChildItem>): GroupedSection[] {
  if (!Array.isArray(children) || children.length === 0) return [];

  // ถ้าเป็นแบบ Section[] อยู่แล้ว แปลงเป็น GroupedSection[] ตรง ๆ
  if (children.every((c) => isSection(c))) {
    return (children as EstimatedSectionItem[]).map((sec) => ({
      key: String(sec.id ?? sec.itemNo ?? ''),
      itemNo: String(sec.itemNo ?? ''),
      name: sec.name,
      children: sec.children ?? [],
    }));
  }

  // ถ้าเป็นแบบ flat Child[] => group ตาม sectionItemNo/sectionName (หรือ parse จาก itemNo)
  const groups: GroupedSection[] = [];
  const map = new Map<string, GroupedSection>();
  (children as EstimatedChildItem[]).forEach((child) => {
    const sectionNo = (child.sectionItemNo && String(child.sectionItemNo).trim() !== '')
      ? String(child.sectionItemNo).trim()
      : parseSectionNoFromItemNo(child.itemNo);
    const key = sectionNo || '__no_section__';

    const existing = map.get(key);
    if (!existing) {
      const entry: GroupedSection = {
        key,
        itemNo: sectionNo,
        name: child.sectionName,
        children: [child],
      };
      map.set(key, entry);
      groups.push(entry);
    } else {
      if ((!existing.name || String(existing.name).trim() === '') && child.sectionName) {
        existing.name = child.sectionName;
      }
      existing.children.push(child);
    }
  });
  return groups;
}

/** รวมค่าวัสดุ/ค่าแรงจากใบรายการระดับลูก และยอดสั่งซื้อแล้วแยกฝั่งวัสดุ–แรง (ให้สอดคล้องแถวสรุปสีเทา) */
function sumMaterialLaborOrderedFromParent(parent: EstimatedParentItem): {
  materialTotal: number;
  laborTotal: number;
  orderedMaterial: number;
  orderedLabor: number;
} {
  const sections = normalizeToSections(parent.children ?? []);
  let materialTotal = 0;
  let laborTotal = 0;
  let orderedMaterial = 0;
  let orderedLabor = 0;
  for (const sec of sections) {
    for (const ch of sec.children) {
      for (const gc of ch.children ?? []) {
        materialTotal += Number(gc.total) || 0;
        laborTotal += Number(gc.laborTotal) || 0;
        const po = Number(gc.priceOrderCompleted) || 0;
        if (gc.laborPricePerUnit <= 0) orderedMaterial += po;
        else orderedLabor += po;
      }
    }
  }
  return { materialTotal, laborTotal, orderedMaterial, orderedLabor };
}

export type EstimatedExpenseTableProps = {
  // ให้ component ยิง API เอง (เส้นเดียวกับ assign-task/view)
  serviceReqId?: string;
  apiPath?: string; // default: /v1/boq-upload-excel/sum-all
  // เผื่อบางหน้าอยากส่ง data เข้ามาเอง (ถ้าส่งมา จะไม่ fetch)
  projectItems?: EstimatedParentItem[];
  isViewMode: boolean;
  hideErrorMessage?: boolean;
  onAddChildItem?: (parentId: string) => void;
  onDeleteParentItem?: (parentId: string) => void;
};

export function EstimatedExpenseTable({
  serviceReqId,
  apiPath = '/v1/boq-upload-excel/sum-all',
  projectItems: projectItemsProp,
  isViewMode,
  hideErrorMessage = false,
  onAddChildItem,
  onDeleteParentItem,
}: EstimatedExpenseTableProps) {
  const [projectItems, setProjectItems] = React.useState<EstimatedParentItem[]>(projectItemsProp ?? []);
  const [isLoading, setIsLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const mapBoqApiToProjectItems = React.useCallback((apiData: any[]): EstimatedParentItem[] => {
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
      const parentChildren: Array<EstimatedSectionItem | EstimatedChildItem> = [];
      const rawChildren = main?.children ?? [];

      const mapCateToChild = (cate: any): EstimatedChildItem => {
        const grandChildren: EstimatedGrandchildItem[] = (cate?.children ?? []).map((item: any) => {
          const quantity = Number(item?.quantity ?? 0) || 0;
          const materialPricePerUnit = Number(item?.material_price_per_unit ?? 0) || 0;
          const materialTotal = Number(item?.material_price_total ?? 0) || quantity * materialPricePerUnit;
          const laborPricePerUnit = Number(item?.labor_price_per_unit ?? 0) || 0;
          const laborTotal = Number(item?.labor_price_total ?? 0) || quantity * laborPricePerUnit;
          const sumAllTotal = Number(item?.total_all ?? 0) || materialTotal + laborTotal;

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

          const priceOrderCompleted = Number(item?.price_order_completed ?? 0) || 0;

          const rawIsResponsible = pick(item, ['is_responsible', 'isResponsible']);
          const isResponsible: 0 | 1 | 2 =
            rawIsResponsible === 1 || rawIsResponsible === '1' ? 1
              : rawIsResponsible === 2 || rawIsResponsible === '2' ? 2
                : 0;

          return {
            id: `grandchild-${pick(item, ['list_id', 'listId']) ?? `${pick(main, ['mainCate_id', 'mainCateId'])}-${pick(cate, ['cate_id', 'cateId'])}-${pick(item, ['list_name', 'listName'])}`}`,
            name: String(pick(item, ['list_name', 'listName']) ?? ''),
            partNo: pick(item, ['ref_productCode', 'refProductCode', 'ref_product_code']) != null ? String(pick(item, ['ref_productCode', 'refProductCode', 'ref_product_code'])) : null,
            quantity,
            unit: String(pick(item, ['units', 'unit', 'ium']) ?? ''),
            pricePerUnit: materialPricePerUnit,
            total: materialTotal,
            laborPricePerUnit,
            laborTotal,
            sumAllTotal,
            description: itemDescription,
            isOther,
            purchaseCompanyCode: (item?.purchaseCompanyCode ?? item?.purchase_company_code) ? String(item?.purchaseCompanyCode ?? item?.purchase_company_code) : undefined,
            laborUnit: String(pick(item, ['labor_unit', 'laborUnit']) ?? ''),
            productDescription: pick(item, ['ref_productDescription', 'refProductDescription']) != null ? String(pick(item, ['ref_productDescription', 'refProductDescription'])) : null,
            priceOrderCompleted,
            isResponsible,
          };
        });

        const aggTotal = grandChildren.reduce((sum, gc) => sum + (Number(gc.total) || 0), 0);
        const aggLaborTotal = grandChildren.reduce((sum, gc) => sum + (Number(gc.laborTotal) || 0), 0);
        const aggSumAllTotal = grandChildren.reduce((sum, gc) => sum + (Number(gc.sumAllTotal) || 0), 0);

        const total = Number(pick(cate, ['material_price_total', 'materialPriceTotal', 'material_price_total', 'material_priceTotal']) ?? aggTotal) || aggTotal;
        const laborTotal = Number(pick(cate, ['labor_price_total', 'laborPriceTotal', 'labor_price_total', 'labor_priceTotal']) ?? aggLaborTotal) || aggLaborTotal;
        const sumAllTotal =
          Number(pick(cate, ['total_all', 'totalAll']) ?? aggSumAllTotal) ||
          aggSumAllTotal ||
          (total + laborTotal);

        const pricePerUnit = Number(pick(cate, ['material_price_per_unit', 'materialPricePerUnit', 'material_price_per_unit', 'material_pricePerUnit']) ?? 0) || 0;
        const laborPricePerUnit = Number(pick(cate, ['labor_price_per_unit', 'laborPricePerUnit', 'labor_price_per_unit', 'labor_pricePerUnit']) ?? 0) || 0;

        let description = '';
        const isPtg = Boolean(cate?.is_responsible_ptg);
        const isSupplier = Boolean(cate?.is_responsible_supplier);
        if (isPtg && isSupplier) description = 'ผู้รับผิดชอบ: PTG, ผู้รับเหมา';
        else if (isPtg) description = 'ใช้พนักงาน PTG';
        else if (isSupplier) description = 'บริษัทผู้รับเหมา';

        return {
          id: `child-${pick(cate, ['cate_id', 'cateId']) ?? `${pick(main, ['mainCate_id', 'mainCateId'])}-${pick(cate, ['cate_name', 'cateName', 'name'])}`}`,
          itemNo: String(pick(cate, ['mainCate_no', 'mainCateNo']) ?? ''),
          name: String(pick(cate, ['cate_name', 'cateName', 'name']) ?? ''),
          quantity: Number(pick(cate, ['quantityL2', 'quantity_l2', 'quantity']) ?? 0) || 0,
          unit: String(pick(cate, ['unitL2', 'unit_l2', 'unit']) ?? ''),
          pricePerUnit,
          total,
          laborPricePerUnit,
          laborTotal,
          sumAllTotal,
          description,
          children: grandChildren,
        };
      };

      if (is4Level(main)) {
        for (const cateL1 of rawChildren) {
          const sectionChildren: EstimatedChildItem[] = [];
          const cateList = cateL1?.children ?? [];
          for (const cate of cateList) {
            sectionChildren.push(mapCateToChild(cate));
          }

          parentChildren.push({
            id: `section-${pick(cateL1, [...cateL1IdKeys, 'cate_id']) ?? `${pick(main, ['mainCate_id', 'mainCateId'])}-${pick(cateL1, [...cateL1NameKeys, 'name'])}`}`,
            itemNo: String(pick(cateL1, [...mainCateL1NoKeys, 'mainCate_no', 'mainCateNo']) ?? ''),
            name: String(pick(cateL1, [...cateL1NameKeys, 'cate_name', 'cateName', 'name']) ?? ''),
            children: sectionChildren,
          });
        }
      } else {
        for (const cate of rawChildren) {
          parentChildren.push(mapCateToChild(cate));
        }
      }

      const sections = normalizeToSections(parentChildren);
      const parentTotal = sections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + (Number(ch.total) || 0), 0), 0);
      const parentLaborTotal = sections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + (Number(ch.laborTotal) || 0), 0), 0);
      const parentSumAllTotal = sections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + (Number(ch.sumAllTotal) || 0), 0), 0);

      return {
        id: `parent-${pick(main, ['mainCate_id', 'mainCateId']) ?? pick(main, ['mainCate_name', 'mainCateName']) ?? 'unknown'}`,
        itemNo: String(String(pick(main, ['mainCate_no', 'mainCateNo']) ?? '').replace(/\.$/, '')),
        name: String(pick(main, ['mainCate_name', 'mainCateName', 'name']) ?? ''),
        quantity: 0,
        unit: '',
        pricePerUnit: 0,
        total: parentTotal,
        laborPricePerUnit: 0,
        laborTotal: parentLaborTotal,
        sumAllTotal: parentSumAllTotal,
        children: parentChildren,
      };
    });
  }, []);

  const fetchBoq = React.useCallback(async () => {
    if (!serviceReqId || serviceReqId === 'new' || serviceReqId === 'view') {
      setProjectItems([]);
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await callApi<any>(`${apiPath}?serviceReq_id=${encodeURIComponent(serviceReqId)}`, 'GET');
      const data = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setProjectItems(mapBoqApiToProjectItems(data));
    } catch (err: any) {
      setProjectItems([]);
      setLoadError(err?.message || 'ไม่สามารถดึงข้อมูล BOQ ได้');
    } finally {
      setIsLoading(false);
    }
  }, [apiPath, mapBoqApiToProjectItems, serviceReqId]);

  React.useEffect(() => {
    // ถ้าส่ง projectItems เข้ามาเอง ให้ใช้ของนั้น (ไม่ fetch)
    if (projectItemsProp) {
      setProjectItems(projectItemsProp);
      return;
    }
    fetchBoq();
  }, [fetchBoq, projectItemsProp]);

  const showActions = !isViewMode && (Boolean(onAddChildItem) || Boolean(onDeleteParentItem));
  const totalColumns = showActions ? 11 : 10;

  const grandTotal = React.useMemo(() => {
    return (projectItems ?? []).reduce((sum, p) => sum + (Number(p.sumAllTotal) || 0), 0);
  }, [projectItems]);

  const orderedGrandTotal = React.useMemo(() => {
    return (projectItems ?? []).reduce((sum, parent) => {
      const parentOrderedTotal = (parent.children ?? []).reduce((s, sec) => {
        // sec could be EstimatedSectionItem or EstimatedChildItem
        if ((sec as any).children?.[0]?.children) {
          // It's a Section (4 levels)
          return s + (sec.children as any[]).reduce((c, ch) => {
            return c + (ch.children ?? []).reduce((g: number, gc: any) => g + (Number(gc.priceOrderCompleted) || 0), 0);
          }, 0);
        } else {
          // It's a Child (3 levels)
          return s + (sec.children as any[]).reduce((g: number, gc: any) => g + (Number(gc.priceOrderCompleted) || 0), 0);
        }
      }, 0);
      return sum + parentOrderedTotal;
    }, 0);
  }, [projectItems]);

  const { budgetMaterialTotal, budgetLaborTotal } = React.useMemo(() => {
    return (projectItems ?? []).reduce(
      (acc, parent) => {
        const x = sumMaterialLaborOrderedFromParent(parent);
        return {
          budgetMaterialTotal: acc.budgetMaterialTotal + (x.materialTotal - x.orderedMaterial),
          budgetLaborTotal: acc.budgetLaborTotal + (x.laborTotal - x.orderedLabor),
        };
      },
      { budgetMaterialTotal: 0, budgetLaborTotal: 0 },
    );
  }, [projectItems]);

  return (
    <div className="mt-4 overflow-x-auto">
      {isLoading && (
        <div className="mb-2 text-sm text-gray-500">กำลังดึงข้อมูล...</div>
      )}
      {loadError && !hideErrorMessage && (
        <div className="mb-2 text-sm text-red-600">{loadError}</div>
      )}
      <table className="min-w-full border-collapse border border-gray-300 text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th rowSpan={3} className={`border border-gray-300 px-2 py-2 text-right w-12 ${noColDivider}`}>
              No.
            </th>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center min-w-[200px]">รายการ</th>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-20">ปริมาณ</th>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-16">หน่วย</th>
            <th colSpan={6} className="border border-gray-300 px-2 py-2 text-center bg-green-100">
              A: ประมาณการมูลค่าโครงการขอเสนออนุมัติ
            </th>
          </tr>
          <tr>
            <th colSpan={2} className="border border-gray-300 px-2 py-2 text-center bg-blue-50">ค่าวัสดุ</th>
            <th colSpan={2} className="border border-gray-300 px-2 py-2 text-center bg-green-50">ราคาค่าแรง</th>
            <th rowSpan={2} className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">ผลรวมทั้งสิ้น</th>
            <th rowSpan={2} className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">คำอธิบาย</th>
          </tr>
          <tr className="bg-gray-50 text-[10px]">
            <th className="border border-gray-300 px-1 py-1 text-center">ราคา/หน่วย</th>
            <th className="border border-gray-300 px-1 py-1 text-center">รวมค่าวัสดุ</th>
            <th className="border border-gray-300 px-1 py-1 text-center">ราคา/หน่วย</th>
            <th className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">รวมค่าแรง</th>
          </tr>
        </thead>

        <tbody>
          {!projectItems || projectItems.length === 0 ? (
            <tr>
              <td colSpan={totalColumns} className="border border-gray-300 px-4 py-6 text-center text-gray-500">
                ไม่พบรายการค่าใช้จ่าย
              </td>
            </tr>
          ) : (
            <>
              {projectItems.map((parent) => {
                const sections = normalizeToSections(parent.children ?? []);
                return (
                  <React.Fragment key={parent.id}>
                    {/* Parent Row */}
                    <tr className="bg-gray-50 font-bold">
                      <td className={`border border-gray-300 px-2 py-2 text-right bg-cyan-100 ${noColDivider}`}>
                        {parent.itemNo}
                      </td>
                      <td className="border border-gray-300 px-2 py-2 bg-cyan-100">{parent.name}</td>
                      <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">
                        {parent.quantity > 0 ? Number(parent.quantity).toFixed(2) : ''}
                      </td>
                      <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-100">{parent.unit}</td>
                      <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">
                        {parent.pricePerUnit > 0 ? Number(parent.pricePerUnit).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                      </td>
                      <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">
                        {parent.total > 0 ? Number(parent.total).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                      </td>
                      <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">
                        {parent.laborPricePerUnit > 0 ? Number(parent.laborPricePerUnit).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                      </td>
                      <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">
                        {parent.laborTotal > 0 ? Number(parent.laborTotal).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                      </td>
                      <td className="border border-gray-300 px-2 py-2 text-right font-semibold bg-cyan-100">
                        {parent.sumAllTotal > 0 ? Number(parent.sumAllTotal).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                      </td>
                      {showActions ? (
                        <td className="w-[16px] border border-gray-300 px-1 py-2 text-right bg-cyan-100">
                          <div className="flex items-center gap-2 justify-end">
                            {onAddChildItem && (
                              <button
                                type="button"
                                className="text-blue-500 hover:text-blue-700 transition-colors"
                                onClick={() => onAddChildItem(parent.id)}
                                title="เพิ่มรายการย่อย"
                              >
                                <FontAwesomeIcon icon={faPlus} className="w-4 h-4" />
                              </button>
                            )}
                            {onDeleteParentItem && (
                              <button
                                type="button"
                                className="text-red-500 hover:text-red-700 transition-colors"
                                onClick={() => onDeleteParentItem(parent.id)}
                                title="ลบรายการ"
                              >
                                <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      ) : null}
                      <td className="border border-gray-300 px-2 py-2 text-center !bg-cyan-100"></td>
                    </tr>

                    {/* Sections */}
                    {sections.map((sec) => (
                      <React.Fragment key={`${parent.id}-${sec.key}`}>
                        {sec.key !== '__no_section__' && !(
                          sec.children.length === 1 &&
                          String(sec.itemNo ?? '').trim() === String(sec.children[0]?.itemNo ?? '').trim() &&
                          String(sec.name ?? '').trim() === String(sec.children[0]?.name ?? '').trim()
                        ) && (
                          <tr className="bg-cyan-50 text-black">
                            <td
                              className={`border border-gray-300 px-2 py-1 text-right text-black font-medium !bg-cyan-50 ${noColDivider}`}
                            >
                              {sec.itemNo}
                            </td>
                            <td className="border border-gray-300 px-2 py-1 pl-3 text-black font-medium !bg-cyan-50">{sec.name}</td>
                            {/* เติมช่องว่างให้ครบทุกคอลัมน์ (เพื่อให้สี/เส้นแบ่งคอลัมน์แสดงครบ) */}
                            {Array.from({ length: showActions ? 9 : 8 }).map((_, i) => (
                              <td key={`sec-fill-${parent.id}-${sec.key}-${i}`} className="border border-gray-300 px-2 py-1 !bg-cyan-50"></td>
                            ))}
                          </tr>
                        )}

                        {sec.children.map((child) => (
                          <React.Fragment key={child.id}>
                            {/* Child Row */}
                            <tr className="text-[#444]">
                              <td className={`border border-gray-300 px-2 py-1 text-right text-cyan-900 ${noColDivider}`}>
                                {child.itemNo}
                              </td>
                              <td className="border border-gray-300 px-2 py-1 pl-4 text-cyan-900 font-medium">{child.name}</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">{child.quantity > 0 ? Number(child.quantity).toFixed(2) : ''}</td>
                              <td className="border border-gray-300 px-2 py-1 text-center">{child.unit}</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">{child.pricePerUnit > 0 ? Number(child.pricePerUnit).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">{child.total > 0 ? Number(child.total).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">{child.laborPricePerUnit > 0 ? Number(child.laborPricePerUnit).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">{child.laborTotal > 0 ? Number(child.laborTotal).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">{child.sumAllTotal > 0 ? Number(child.sumAllTotal).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                              {showActions ? (
                                <td className="w-[16px] border border-gray-300 px-1 py-1 text-right"></td>
                              ) : null}
                              <td className="border border-gray-300 px-2 py-2 text-left text-xs">{child.description ?? ''}</td>
                            </tr>

                            {/* Grandchild Rows */}
                            {child.children.map((grandchild) => (
                              <tr key={grandchild.id} className="text-[#777]">
                                <td className={`border border-gray-300 px-2 py-1 ${noColDivider}`} />
                                <td className="border border-gray-300 px-2 py-1 pl-6 text-gray-500">
                                  <div className="flex flex-col">
                                    <span>- {grandchild.name}</span>
                                    {grandchild?.isOther === true ? (
                                      <div className="text-orange-500 text-[10px] leading-tight ml-3">
                                        Other
                                      </div>
                                    ) : (grandchild.partNo && String(grandchild.partNo).trim() !== '' && String(grandchild.partNo).trim() !== '0') ||
                                      (grandchild.purchaseCompanyCode && String(grandchild.purchaseCompanyCode).trim() !== '') ||
                                      (grandchild.productDescription && String(grandchild.productDescription).trim() !== '') ? (
                                      <div className="text-orange-500 text-[10px] leading-tight ml-3">
                                        ({[grandchild?.purchaseCompanyCode, grandchild.partNo, grandchild.productDescription].filter((v) => v && String(v).trim() !== '' && String(v).trim() !== '0').join(' | ')})
                                      </div>
                                    ) : null}
                                    {(() => {
                                      const hasLabor =
                                        (Number(grandchild.laborPricePerUnit ?? 0) || 0) > 0 ||
                                        (Number(grandchild.laborTotal ?? 0) || 0) > 0;
                                      if (!hasLabor) return null;
                                      if (grandchild.isResponsible !== 1 && grandchild.isResponsible !== 2) return null;
                                      return (
                                        <div className="text-blue-600 text-[10px] leading-tight ml-3">
                                          {grandchild.isResponsible === 1 ? 'คนงาน PTG' : 'ผู้รับเหมา'}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">{grandchild.quantity > 0 ? Number(grandchild.quantity).toFixed(2) : ''}</td>
                                <td className="border border-gray-300 px-2 py-1 text-center">
                                  {(() => {
                                    const laborUnit = String(grandchild.laborUnit ?? '').trim();
                                    const qtyUnit = String(grandchild.unit ?? '').trim();
                                    const fromLabor = laborUnit !== '' && laborUnit !== 'ไม่ระบุ' ? laborUnit : '';
                                    const fromQty = qtyUnit !== '' && qtyUnit !== 'ไม่ระบุ' ? qtyUnit : '';
                                    return fromLabor || fromQty || '';
                                  })()}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">{grandchild.pricePerUnit > 0 ? Number(grandchild.pricePerUnit).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">{grandchild.total > 0 ? Number(grandchild.total).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">{grandchild.laborPricePerUnit > 0 ? Number(grandchild.laborPricePerUnit).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">{grandchild.laborTotal > 0 ? Number(grandchild.laborTotal).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">{grandchild.sumAllTotal > 0 ? Number(grandchild.sumAllTotal).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                                {showActions ? (
                                  <td className="w-[16px] border border-gray-300 px-1 py-1 text-right"></td>
                                ) : null}
                                <td className="border border-gray-300 px-2 py-2 text-left text-xs">{grandchild.description ?? ''}</td>
                              </tr>
                            ))}

                            {/* subtotal grandchild */}
                            {child.children.length > 0 && (
                              <>
                                <tr className="font-semibold text-gray-800 !bg-gray-200">
                                  <td className={`border border-gray-300 px-2 py-1 !bg-gray-200 ${noColDivider}`} />
                                  <td className="border border-gray-300 px-2 py-1 pl-6 text-center !bg-gray-200">รวมราคา {child.name}</td>
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-200"></td>
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-200"></td>
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-200"></td>
                                  <td className="border border-gray-300 px-2 py-1 text-right !bg-gray-200">
                                    {child.children.reduce((sum, gc) => sum + (Number(gc.total) || 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-200"></td>
                                  <td className="border border-gray-300 px-2 py-1 text-right !bg-gray-200">
                                    {child.children.reduce((sum, gc) => sum + (Number(gc.laborTotal) || 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-1 text-right !bg-gray-200">
                                    {child.children.reduce((sum, gc) => sum + (Number(gc.sumAllTotal) || 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  {showActions ? (
                                    <td className="w-[16px] border border-gray-300 px-1 py-1 !bg-gray-200"></td>
                                  ) : null}
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-200"></td>
                                </tr>
                                <tr className="font-semibold text-gray-800 !bg-gray-300">
                                  <td className={`border border-gray-300 px-2 py-1 !bg-gray-300 ${noColDivider}`} />
                                  <td className="border border-gray-300 px-2 py-1 pl-6 text-center !bg-gray-300 text-sm">รวมราคา {child.name}ที่สั่งซื้อไปแล้ว</td>
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-300"></td>
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-300"></td>
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-300"></td>
                                  <td className="border border-gray-300 px-2 py-1 text-right !bg-gray-300">
                                    {child.children.reduce((sum, gc) => sum + (gc.laborPricePerUnit <= 0 ? (gc.priceOrderCompleted ?? 0) : 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-300"></td>
                                  <td className="border border-gray-300 px-2 py-1 text-right !bg-gray-300">
                                    {child.children.reduce((sum, gc) => sum + (gc.laborPricePerUnit > 0 ? (gc.priceOrderCompleted ?? 0) : 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-1 text-right !bg-gray-300">
                                    {child.children.reduce((sum, gc) => sum + (gc.priceOrderCompleted ?? 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  {showActions ? (
                                    <td className="w-[16px] border border-gray-300 px-1 py-1 !bg-gray-300"></td>
                                  ) : null}
                                  <td className="border border-gray-300 px-2 py-1 !bg-gray-300"></td>
                                </tr>
                              </>
                            )}
                          </React.Fragment>
                        ))}
                      </React.Fragment>
                    ))}

                    {/* Parent total row */}
                    {sections.length > 0 && (
                      <tr className="font-bold text-gray-800 !bg-yellow-100">
                        <td className={`border border-gray-300 px-2 py-2 !bg-yellow-100 ${noColDivider}`} />
                        <td className="border border-gray-300 px-2 py-2 pl-4 !bg-yellow-100">รวม {parent.name}</td>
                        <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                        <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                        <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                        <td className="border border-gray-300 px-2 py-2 text-right !bg-yellow-100">
                          {sections.reduce((sum, sec) => sum + sec.children.reduce((s, ch) => s + ch.children.reduce((ss, gc) => ss + (Number(gc.total) || 0), 0), 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                        <td className="border border-gray-300 px-2 py-2 text-right !bg-yellow-100">
                          {sections.reduce((sum, sec) => sum + sec.children.reduce((s, ch) => s + ch.children.reduce((ss, gc) => ss + (Number(gc.laborTotal) || 0), 0), 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-right !bg-yellow-100">
                          {sections.reduce((sum, sec) => sum + sec.children.reduce((s, ch) => s + ch.children.reduce((ss, gc) => ss + (Number(gc.sumAllTotal) || 0), 0), 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                        {showActions ? (
                          <td className="w-[16px] border border-gray-300 px-1 py-2 !bg-yellow-100"></td>
                        ) : null}
                        <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {/* Grand Total */}
              <tr className="font-semibold !bg-orange-100 text-gray-800">
                <td className={`border border-gray-300 px-2 py-2 !bg-orange-100 ${noColDivider}`} />
                <td colSpan={3} className="border border-gray-300 px-2 py-2 !bg-orange-100">
                    รวม
                </td>
                <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-100"></td>
                <td className="border border-gray-300 px-2 py-2 text-center !bg-orange-100"></td>
                <td className="border border-gray-300 px-2 py-2 text-center !bg-orange-100"></td>
                <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-100"></td>
                <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-100 font-bold text-gray-900">
                  {grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                {showActions ? <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-100"></td> : null}
                <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-100"></td>
              </tr>

              {/* Requested Budget Row */}
              <tr className="font-semibold !bg-orange-200 text-gray-800">
                <td className={`border border-gray-300 px-2 py-2 !bg-orange-200 ${noColDivider}`} />
                <td colSpan={3} className="border border-gray-300 px-2 py-2 !bg-orange-200">
                    งบประมาณที่ขออนุมัติ
                </td>
                <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200"></td>
                <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200">
                  {budgetMaterialTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200"></td>
                <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200">
                  {budgetLaborTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200 font-bold text-gray-900">
                  {(grandTotal - orderedGrandTotal).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                {showActions ? <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-200"></td> : null}
                <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-200"></td>
              </tr>
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}

