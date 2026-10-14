'use client';

import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash, faRotate, faPenToSquare, faSpinner } from '@fortawesome/free-solid-svg-icons';
import Swal from 'sweetalert2';

import callApi, { API_APPROVE_APIX_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
import { encrypt } from '@/lib/encryption';
import { formatDateTimeThai, formatDateThai } from '@/utils/dateTimeFormatUtils';

interface SyncPoResponse {
  success: boolean;
  data: SyncPoCategory[] | { message?: string; data: RawSyncPoMainCate[] };
  message: string;
  status_code: number;
  /** จาก sync-po-v2: boolean หรือ object เช่น { success: false, error, response } เมื่อดึง PO ล้มเหลว */
  resultPoDataError?: unknown;
  /** รายการจาก PO — ถ้าเป็น [] หมายถึงไม่มีข้อมูล PO */
  resultPoData?: unknown;
}

export function pickResultPoDataError(res: unknown): unknown {
  if (!res || typeof res !== 'object') return undefined;
  const r = res as Record<string, unknown>;
  if ('resultPoDataError' in r) return r.resultPoDataError;
  if ('result_po_data_error' in r) return r.result_po_data_error;
  const d = r.data;
  if (d && typeof d === 'object' && !Array.isArray(d)) {
    const inner = d as Record<string, unknown>;
    if ('resultPoDataError' in inner) return inner.resultPoDataError;
    if ('result_po_data_error' in inner) return inner.result_po_data_error;
  }
  return undefined;
}

/** true เมื่อมีข้อผิดพลาดจากการดึงข้อมูล PO (รวมกรณี success หลักเป็น true) */
export function isActiveResultPoDataError(value: unknown): boolean {
  if (value === undefined || value === null || value === false) return false;
  if (value === true) return true;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') {
    const o = value as Record<string, unknown>;
    if (typeof o.success === 'boolean') return o.success === false;
    if (o.error != null || o.response != null) return true;
    return Object.keys(o).length > 0;
  }
  return false;
}

export function pickResultPoData(res: unknown): unknown {
  if (!res || typeof res !== 'object') return undefined;
  const r = res as Record<string, unknown>;
  if ('resultPoData' in r) return r.resultPoData;
  if ('result_po_data' in r) return r.result_po_data;
  const d = r.data;
  if (d && typeof d === 'object' && !Array.isArray(d)) {
    const inner = d as Record<string, unknown>;
    if ('resultPoData' in inner) return inner.resultPoData;
    if ('result_po_data' in inner) return inner.result_po_data;
  }
  return undefined;
}

/** แจ้งเตือน "ไม่พบข้อมูลจากระบบ PO" เมื่อมี error จาก PO หรือ resultPoData เป็น [] */
export function shouldWarnNoPoFromSyncPoV2Response(res: unknown): boolean {
  if (isActiveResultPoDataError(pickResultPoDataError(res))) return true;
  const rows = pickResultPoData(res);
  return Array.isArray(rows) && rows.length === 0;
}

/** โครงสร้างจาก API ใหม่ (sync-po-v2) */
interface RawL3Item {
  list_id: number | null;
  cate_id: number | null;
  list_name: string;
  quantity: number;
  units: string;
  material_price_per_unit: number;
  material_price_total: number;
  labor_price_per_unit: number;
  labor_price_total: number;
  total_all: number;
  ref_productCode?: string | null;
  ref_productDescription?: string | null;
  po_description?: string | null;
  uuid?: string;
  /** ค่าที่บันทึกไว้ตอนสร้าง/แก้ไข – ใช้กำหนด dropdown ตอนแก้ไข */
  mainCate_id?: number | null;
  cateL1_id?: number | null;
  supplierName?: string | null;
  po_no?: string | null;
  po_status?: string | null;
  so_legalnumber?: string | null;
  so_invoicedate?: string | null;
}

interface RawL2Item {
  cate_id: number;
  cateL1_id: number;
  cate_name: string;
  mainCate_no: string;
  quantityL2: number;
  unitL2: string;
  l3_items: RawL3Item[];
  products?: unknown[];
}

interface RawL1Item {
  cateL1_id: number;
  mainCate_id: number;
  mainCateL1_no: string;
  cateL1_name: string;
  l2_items: RawL2Item[];
  products?: unknown[];
}

interface RawSyncPoMainCate {
  mainCate_id: number;
  mainCate_name: string;
  l1_items?: RawL1Item[];
  products?: unknown[];
}

/** แปลง response จาก API ใหม่เป็น SyncPoCategory[] */
function transformSyncPoResponse(rawList: RawSyncPoMainCate[]): SyncPoCategory[] {
  return rawList.map((main): SyncPoCategory => ({
    no: null,
    mainCate_id: main.mainCate_id,
    mainCate_name: main.mainCate_name ?? '',
    children: (main.l1_items ?? []).map((l1): SyncPoCateL1 => ({
      no: l1.mainCateL1_no ?? null,
      cateL1_id: l1.cateL1_id,
      cateL1_name: l1.cateL1_name ?? null,
      children: (l1.l2_items ?? []).map((l2): SyncPoCate => ({
        no: l2.mainCate_no ?? null,
        cate_id: l2.cate_id,
        cate_name: l2.cate_name ?? null,
        quantityL2: l2.quantityL2 ?? null,
        unitL2: l2.unitL2 ?? null,
        children: (l2.l3_items ?? []).map((l3): SyncPoItem => {
          const isLabor = (l3.material_price_total ?? 0) === 0 && (l3.labor_price_total ?? 0) > 0;
          const savedMain = l3.mainCate_id !== undefined && l3.mainCate_id !== null ? l3.mainCate_id : main.mainCate_id;
          const savedL1 = l3.cateL1_id !== undefined ? l3.cateL1_id : l1.cateL1_id;
          const savedCate = l3.cate_id !== undefined && l3.cate_id !== null
            ? (l3.cate_id === 0 || l3.cate_id === 9999999999 ? null : l3.cate_id)
            : (l2.cate_id === 0 || l2.cate_id === 9999999999 ? null : l2.cate_id);

          console.log("l3", l3);
          return {
            list_id: l3.list_id,
            partNum: l3.ref_productCode ?? '',
            partDescription: l3.list_name ?? l3.ref_productDescription ?? '',
            orderQty: l3.quantity ?? 0,
            pricePerUnit: l3.material_price_per_unit ?? 0,
            laborPricePerUnit: l3.labor_price_per_unit ?? 0,
            uuid: l3.uuid ?? '',
            unit: l3.units ?? '',
            amount: isLabor ? 0 : (l3.material_price_total ?? l3.total_all ?? 0),
            vat: null,
            remark: null,
            poRef: l3.po_no ?? null,
            supplierName: l3.supplierName ?? null,
            poId: null,
            poStatus: l3.po_status ?? null,
            poDescription: l3.po_description ?? null,
            mainCate_id: savedMain,
            cateL1_id: savedL1 === 9999999999 ? null : savedL1,
            cate_id: savedCate,
            so_legalnumber: l3.so_legalnumber ?? null,
            so_invoicedate: l3.so_invoicedate ?? null,
          };
        }),
      })),
    })),
  }));
}

/** Level 4: รายการสินค้า/บริการ */
interface SyncPoItem {
  no?: string | null;
  list_id: number | null;
  partNum: string;
  partDescription: string;
  orderQty: number;
  laborPricePerUnit: number;
  pricePerUnit: number;
  unit: string;
  amount: number;
  vat: number | null;
  remark: string | null;
  poRef: string | null;
  supplierName: string | null;
  poId: string | null;
  poStatus: string | null;
  poDescription?: string | null;
  isMrData?: boolean;
  uuid?: string;
  /** หมวดที่รายการนี้อยู่ (จาก tree ตอนโหลด หรือจาก API ถ้า backend ส่งมา) ใช้ตอนเปิดแก้ไข */
  mainCate_id?: number;
  cateL1_id?: number | null;
  cate_id?: number | null;
  so_legalnumber?: string | null;
  so_invoicedate?: string | null;
}

/** Level 3: หมวด L2 */
interface SyncPoCate {
  no: string | null;
  cate_id: number;
  cate_name: string | null;
  quantityL2: number | null;
  unitL2: string | null;
  children: SyncPoItem[];
}

/** Level 2: หมวด L1 */
interface SyncPoCateL1 {
  no: string | null;
  cateL1_id: number;
  cateL1_name: string | null;
  children: SyncPoCate[];
}

/** ประเภทค่าใช้จ่าย: ค่าวัสดุ | ค่าแรง */
export type ExpenseType = 'material' | 'labor';

/** Payload ตอนบันทึกจาก AddExpenseModal */
export interface AddExpenseModalSavePayload {
  itemName: string;
  quantity: string;
  unit: string;
  /** ราคาต่อหน่วย (บาท) */
  pricePerUnit: string;
  /** หมายเหตุ */
  remark: string;
  /** ประเภท: ค่าวัสดุ | ค่าแรง */
  expenseType: ExpenseType;
  /** mainCate_id ที่เลือก (Level 1) */
  selectedLevel1Id: number | null;
  /** key "mainIdx-l1Idx" สำหรับ Level 2 */
  selectedLevel2Key: string | null;
  /** key "mainIdx-l1Idx-cateIdx" สำหรับ Level 3 */
  selectedLevel3Key: string | null;
  mode: 'add' | 'edit';
  editItem?: unknown;
}

/** Modal สำหรับเพิ่ม/แก้ไขรายการ - ใช้ในไฟล์เดียวกัน */
interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** เรียกเมื่อกดบันทึก (รับ payload จากฟอร์ม) */
  onSave?: (payload: AddExpenseModalSavePayload) => void | Promise<void>;
  mode?: 'add' | 'edit';
  /** รายการที่กำลังแก้ไข (เมื่อ mode='edit') */
  editItem?: unknown;
  title?: string;
  children?: React.ReactNode | ((props: { mode: 'add' | 'edit'; editItem?: unknown }) => React.ReactNode);
  level1Sums?: Level1SumItem[];
  level2Sums?: Level2SumItem[];
  level3Sums?: Level3SumItem[];
  /** หมวดที่ใช้แสดงในโหมดแก้ไข (ให้ dropdown Level 1/2/3 ถูกเลือกไว้, cate_id เป็น null = ไม่เลือก Level 3) */
  editCategoryContext?: { mainCate_id: number; cateL1_id: number | null; cate_id: number | null } | null;
}

function AddExpenseModal({
  isOpen,
  onClose,
  onSave,
  mode = 'add',
  editItem,
  title,
  children,
  level1Sums,
  level2Sums,
  level3Sums,
  editCategoryContext,
}: AddExpenseModalProps) {
  const { user } = useAuth();
  const [itemName, setItemName] = React.useState('');
  const [quantity, setQuantity] = React.useState('');
  const [unit, setUnit] = React.useState('');
  const [pricePerUnit, setPricePerUnit] = React.useState('');
  const [remark, setRemark] = React.useState('');
  const [expenseType, setExpenseType] = React.useState<ExpenseType>('material');
  const [selectedLevel1Id, setSelectedLevel1Id] = React.useState<number | null>(null);
  const [selectedLevel2Key, setSelectedLevel2Key] = React.useState<string | null>(null);
  const [selectedLevel3Key, setSelectedLevel3Key] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [priceError, setPriceError] = React.useState<string | null>(null);
  /** รายการหน่วยจาก API getUOM */
  const [unitOptions, setUnitOptions] = React.useState<Array<{ value: string; label: string }>>([]);
  const [unitOptionsLoading, setUnitOptionsLoading] = React.useState(false);
  const [isUnitDropdownOpen, setIsUnitDropdownOpen] = React.useState(false);
  const [unitSearchTerm, setUnitSearchTerm] = React.useState('');
  const unitDropdownRef = React.useRef<HTMLDivElement>(null);

  /** Level 2 ที่อยู่ภายใต้ Level 1 ที่เลือก (ลำดับบนลงล่าง) */
  const filteredLevel2 = React.useMemo(
    () => (level2Sums ?? []).filter((x) => selectedLevel1Id != null && x.mainCate_id === selectedLevel1Id),
    [level2Sums, selectedLevel1Id]
  );

  /** Level 3 ที่อยู่ภายใต้ Level 1 + Level 2 ที่เลือก (selectedLevel2Key = cateL1_id) */
  const filteredLevel3 = React.useMemo(
    () =>
      (level3Sums ?? []).filter(
        (x) =>
          selectedLevel1Id != null &&
          x.mainCate_id === selectedLevel1Id &&
          selectedLevel2Key != null &&
          x.cateL1_id === Number(selectedLevel2Key)
      ),
    [level3Sums, selectedLevel1Id, selectedLevel2Key]
  );

  React.useEffect(() => {
    if (isOpen) {
      setSaveError(null);
      setPriceError(null);
      if (mode === 'edit' && editItem && typeof editItem === 'object') {
        const e = editItem as { partDescription?: string; orderQty?: number; unit?: string; amount?: number; pricePerUnit?: number; laborPricePerUnit?: number; remark?: string | null };
        setItemName(String(e.partDescription ?? ''));
        setQuantity(e.orderQty != null ? String(e.orderQty) : '');
        setUnit(String(e.unit ?? ''));
        const price = e.amount === 0 ? e.laborPricePerUnit : e.pricePerUnit;
        setPricePerUnit(price != null ? String(price) : '');
        setExpenseType(e.amount === 0 ? 'labor' : 'material');
        setRemark(String(e.remark ?? ''));
      } else {
        setItemName('');
        setQuantity('');
        setUnit('');
        setPricePerUnit('');
        setExpenseType('material');
        setRemark('');
      }
      if (mode === 'edit' && editCategoryContext) {
        const { mainCate_id, cateL1_id, cate_id } = editCategoryContext;
        setSelectedLevel1Id(mainCate_id === 9999999999 ? null : mainCate_id);
        setSelectedLevel2Key(cateL1_id == null || cateL1_id === 9999999999 ? null : String(cateL1_id));
        setSelectedLevel3Key(
          cate_id == null || cate_id === 0 || cate_id === 9999999999 ? null : String(cate_id)
        );
      } else {
        setSelectedLevel1Id(null);
        setSelectedLevel2Key(null);
        setSelectedLevel3Key(null);
      }
    }
  }, [isOpen, mode, editItem, editCategoryContext]);

  /** โหลดรายการหน่วยจาก API getUOM เมื่อเปิด modal */
  React.useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const fetchUOM = async () => {
      try {
        const username = user?.username || user?.user_name || '';
        if (!username) return;
        setUnitOptionsLoading(true);
        const tokenVal = encrypt(username);
        const authRes = await fetch(
          `${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`,
          { method: 'POST', headers: { accept: '*/*' } }
        );
        if (!authRes.ok || cancelled) return;
        const authData = await authRes.json();
        const token = authData?.results?.token;
        if (!token || cancelled) return;
        const res = await fetch(
          `${API_APPROVE_APIX_URL}/v1/master/getUOM`,
          {
            method: 'POST',
            headers: { accept: '*/*', 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ searchTerm: '' }),
          }
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const list = data?.results ?? data?.data ?? (Array.isArray(data) ? data : []);
        const options = Array.isArray(list)
          ? list.map((item: { uomDesc?: string; uomCode?: string; uom?: string; uomName?: string; name?: string;[k: string]: unknown }) => ({
            value: String(item.uomDesc ?? item.uomCode ?? item.uom ?? item.code ?? item.value ?? ''),
            label: String(item.uomDesc ?? item.uomName ?? item.name ?? item.label ?? ''),
          }))
          : [];
        if (!cancelled) setUnitOptions(options);
      } catch (err) {
        if (!cancelled) setUnitOptions([]);
        console.error('Error loading UOM:', err);
      } finally {
        if (!cancelled) setUnitOptionsLoading(false);
      }
    };
    fetchUOM();
    return () => { cancelled = true; };
  }, [isOpen, user?.username, user?.user_name]);

  /** รายการหน่วยที่กรองจาก search (สำหรับ custom dropdown) */
  const unitFilteredOptions = React.useMemo(() => {
    const term = unitSearchTerm.trim().toLowerCase();
    if (!term) return unitOptions;
    return unitOptions.filter(
      (o) =>
        (o.label || '').toLowerCase().includes(term) || (o.value || '').toLowerCase().includes(term)
    );
  }, [unitOptions, unitSearchTerm]);

  /** ปิด dropdown เมื่อคลิกนอก */
  React.useEffect(() => {
    if (!isUnitDropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (unitDropdownRef.current && !unitDropdownRef.current.contains(e.target as Node)) {
        setIsUnitDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [isUnitDropdownOpen]);

  const handleLevel1Change = (value: number | null) => {
    setSelectedLevel1Id(value);
    setSelectedLevel2Key(null);
    setSelectedLevel3Key(null);
  };

  const handleLevel2Change = (key: string | null) => {
    setSelectedLevel2Key(key);
    setSelectedLevel3Key(null);
  };

  const handleSave = React.useCallback(() => {
    const name = itemName.trim();
    if (!name) {
      setSaveError('กรุณากรอกชื่อรายการ');
      setPriceError(null);
      return;
    }
    const price = pricePerUnit.trim();
    if (!price || Number.isNaN(Number(price)) || Number(price) < 0) {
      setPriceError('กรุณากรอกราคาต่อหน่วย (บาท)');
      setSaveError(null);
      return;
    }
    setSaveError(null);
    setPriceError(null);
    onSave?.({
      itemName: name,
      quantity,
      unit,
      pricePerUnit: price,
      remark,
      expenseType,
      selectedLevel1Id,
      selectedLevel2Key,
      selectedLevel3Key,
      mode,
      editItem,
    });
    onClose();
  }, [itemName, quantity, unit, pricePerUnit, remark, expenseType, selectedLevel1Id, selectedLevel2Key, selectedLevel3Key, mode, editItem, onSave, onClose]);

  if (!isOpen) return null;

  const resolvedTitle = title ?? (mode === 'edit' ? 'แก้ไขรายการ' : 'เพิ่มรายการ');
  const content = typeof children === 'function' ? children({ mode, editItem }) : children;

  return (
    <div
      className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50"
      role="presentation"
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 text-center flex-1">{resolvedTitle} - รายการอุปกรณ์</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
            aria-label="ปิด"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-8 space-y-4">
          {content ?? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ชื่อรายการ <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => {
                    setItemName(e.target.value);
                    if (saveError) setSaveError(null);
                  }}
                  placeholder="กรอกชื่อรายการ"
                  className={`w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 ${saveError ? 'border-red-500 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'}`}
                />
                {saveError && <p className="mt-1 text-sm text-red-500">{saveError}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  หมวดสินค้า (Level 1)
                </label>
                <select
                  value={selectedLevel1Id ?? ''}
                  onChange={(e) => handleLevel1Change(e.target.value === '' ? null : Number(e.target.value))}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  disabled={mode === 'edit'}
                >
                  <option value="">-- เลือกหมวด --</option>
                  {level1Sums?.map((item) => (
                    item.mainCate_id != 9999999999 && (
                      <option key={item.mainCate_id} value={item.mainCate_id}>
                        {item.mainCate_name || `หมวด ${item.mainCate_id}`}
                      </option>
                    )
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  หมวดสินค้า (Level 2)
                </label>
                <select
                  value={selectedLevel2Key ?? ''}
                  onChange={(e) => handleLevel2Change(e.target.value === '' ? null : e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  disabled={filteredLevel2.length === 0 || mode === 'edit'}
                >
                  <option value="">-- เลือกหมวด --</option>
                  {filteredLevel2.map((item) => (
                    <option key={`${item.mainIdx}-${item.l1Idx}`} value={item.cateL1_id}>
                      {item.cateL1_name || `Level 2 (${item.l1Idx + 1})`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  หมวดสินค้า (Level 3)
                </label>
                <select
                  value={selectedLevel3Key ?? ''}
                  onChange={(e) =>
                    setSelectedLevel3Key(e.target.value === '' ? null : e.target.value)
                  }
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  disabled={filteredLevel3.length === 0 || mode === 'edit'}
                >
                  <option value="">-- เลือกหมวด --</option>
                  {filteredLevel3.map((item) => (
                    <option key={item.cate_id} value={item.cate_id}>
                      {item.cate_name || `Level 3 (${item.cateIdx + 1})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">ปริมาณ</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="กรอกปริมาณ"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="flex-1" ref={unitDropdownRef}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">หน่วย</label>
                  <div className="relative min-w-0 max-w-full">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => !unitOptionsLoading && setIsUnitDropdownOpen((o) => !o)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (!unitOptionsLoading) setIsUnitDropdownOpen((o) => !o);
                        }
                      }}
                      className="w-full max-w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 border-2 border-gray-300 rounded-xl bg-white cursor-pointer box-border text-sm leading-tight hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      style={{ color: unit ? '#111827' : '#6b7280' }}
                    >
                      <span className="flex-1 min-w-0 truncate pr-2 text-left">
                        {unit
                          ? unitOptions.find((o) => (o.value || o.label) === unit)?.label || unit
                          : 'เลือกหน่วย'}
                      </span>
                      <span className="text-gray-900 text-base leading-none flex-shrink-0">
                        {isUnitDropdownOpen ? '▴' : '▾'}
                      </span>
                    </div>
                    {isUnitDropdownOpen && (
                      <div
                        className="absolute top-[calc(100%+6px)] left-0 right-0 z-[99999] bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden"
                        style={{ boxShadow: '0 12px 28px rgba(0,0,0,0.12)' }}
                      >
                        <div className="p-2.5">
                          <input
                            type="text"
                            value={unitSearchTerm}
                            onChange={(e) => setUnitSearchTerm(e.target.value)}
                            placeholder="ค้นหา..."
                            className="w-full px-3 py-2.5 border-2 border-blue-500 rounded-xl outline-none box-border text-sm leading-tight"
                            autoFocus
                          />
                        </div>
                        <div
                          className="max-h-[260px] overflow-y-auto py-1.5"
                          style={{ padding: '6px 0' }}
                        >
                          {unitOptionsLoading ? (
                            <div className="py-3 text-center text-sm text-gray-500">
                              กำลังโหลด...
                            </div>
                          ) : unitFilteredOptions.length === 0 ? (
                            <div className="py-3 text-center text-sm text-gray-500">
                              ไม่พบข้อมูล
                            </div>
                          ) : (
                            <>
                              {unit.trim() &&
                                !unitFilteredOptions.some(
                                  (o) => (o.value || o.label) === unit
                                ) && (
                                  <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => {
                                      setIsUnitDropdownOpen(false);
                                      setUnitSearchTerm('');
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        setIsUnitDropdownOpen(false);
                                        setUnitSearchTerm('');
                                      }
                                    }}
                                    className="px-3 py-2.5 cursor-pointer text-sm border-b border-gray-100 hover:bg-blue-50 bg-blue-600 text-white"
                                  >
                                    {unit}
                                  </div>
                                )}
                              {unitFilteredOptions.map((opt) => {
                                const val = opt.value || opt.label;
                                const label = opt.label || opt.value;
                                const isSelected = Boolean(unit && (val === unit || label === unit));
                                return (
                                  <div
                                    key={val || label}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => {
                                      setUnit(val || '');
                                      setIsUnitDropdownOpen(false);
                                      setUnitSearchTerm('');
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        setUnit(val || '');
                                        setIsUnitDropdownOpen(false);
                                        setUnitSearchTerm('');
                                      }
                                    }}
                                    className="px-3 py-2.5 cursor-pointer text-sm border-b border-gray-100 last:border-0 hover:bg-blue-50"
                                    style={{
                                      backgroundColor: isSelected ? '#3b82f6' : 'white',
                                      color: isSelected ? 'white' : '#111827',
                                    }}
                                  >
                                    {label}
                                  </div>
                                );
                              })}
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ประเภท</label>
                <div className="flex gap-6">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="expenseType"
                      value="material"
                      checked={expenseType === 'material'}
                      onChange={() => setExpenseType('material')}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">ค่าวัสดุ</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="expenseType"
                      value="labor"
                      checked={expenseType === 'labor'}
                      onChange={() => setExpenseType('labor')}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">ค่าแรง</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ราคาต่อหน่วย (บาท) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={pricePerUnit}
                  onChange={(e) => {
                    setPricePerUnit(e.target.value);
                    if (priceError) setPriceError(null);
                  }}
                  placeholder="กรอกราคาต่อหน่วย"
                  className={`w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 ${priceError ? 'border-red-500 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'}`}
                />
                {priceError && <p className="mt-1 text-sm text-red-500">{priceError}</p>}
              </div>

              {/* เพิ่ม หมายเหตุ */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  หมายเหตุ
                </label>
                <input
                  type="text"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="กรอกหมายเหตุ"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 p-4 border-t border-gray-200">
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200 border border-gray-300"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

/** Level 1: หมวดหลัก */
interface SyncPoCategory {
  no: string | null;
  mainCate_id: number;
  mainCate_name: string;
  children: SyncPoCateL1[];
}

/** ผลรวมระดับ level 1 สำหรับเก็บใน state ใช้ในอนาคต */
export interface Level1SumItem {
  mainCate_id: number;
  mainCate_name: string;
  no: string | null;
  sumMaterial: number;
  sumMaterialVat: number;
  sumLabor: number;
  sumLaborVat: number;
  sumTotal: number;
}

/** ผลรวมระดับ level 2 (cateL1) สำหรับเก็บใน state ใช้ในอนาคต */
export interface Level2SumItem {
  mainCate_id: number;
  mainCate_name: string;
  cateL1_id: number;
  cateL1_name: string | null;
  no: string | null;
  mainIdx: number;
  l1Idx: number;
  sumMaterial: number;
  sumMaterialVat: number;
  sumLabor: number;
  sumLaborVat: number;
  sumTotal: number;
}

/** ผลรวมระดับ level 3 (cate) สำหรับเก็บใน state ใช้ในอนาคต */
export interface Level3SumItem {
  mainCate_id: number;
  cateL1_id: number;
  cate_id: number;
  cate_name: string | null;
  no: string | null;
  quantityL2: number | null;
  unitL2: string | null;
  mainIdx: number;
  l1Idx: number;
  cateIdx: number;
  sumMaterial: number;
  sumMaterialVat: number;
  sumLabor: number;
  sumLaborVat: number;
  sumTotal: number;
}

export type ActualMaterialAndLaborCostReportProps = {
  id: string;
  action?: boolean;
  /** ส่งผลรวมทั้งสิ้น (แถว "รวม") ไปให้ parent ใช้เป็น syncPoTotal/actual total */
  setTotalAll?: (total: number) => void;
};

const ActualMaterialAndLaborCostReport = ({ id, action, setTotalAll }: ActualMaterialAndLaborCostReportProps) => {

  const [isLoading, setIsLoading] = useState(false);
  const [syncPoData, setSyncPoData] = useState<SyncPoCategory[]>([]);
  /** เก็บผลรวม level 1 (mainCate) สำหรับใช้ในอนาคต */
  const [level1Sums, setLevel1Sums] = useState<Level1SumItem[]>([]);
  /** เก็บผลรวม level 2 (cateL1) สำหรับใช้ในอนาคต */
  const [level2Sums, setLevel2Sums] = useState<Level2SumItem[]>([]);
  /** เก็บผลรวม level 3 (cate) สำหรับใช้ในอนาคต */
  const [level3Sums, setLevel3Sums] = useState<Level3SumItem[]>([]);
  /** เปิด/ปิด modal และโหมด add/edit */
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [modalEditItem, setModalEditItem] = useState<SyncPoItem | null>(null);
  const [modalEditCategory, setModalEditCategory] = useState<{ mainCate_id: number; cateL1_id: number | null; cate_id: number | null } | null>(null);

  const formatNum = (n: number | null | undefined) =>
    n != null ? Number(n).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-';

  /** สร้างแถวสำหรับแสดง tree 4 level: mainCate -> cateL1 -> cate -> item */
  type TreeRow =
    | { level: 1; mainCate: SyncPoCategory; mainIdx: number }
    | { level: 2; mainCate: SyncPoCategory; l1: SyncPoCateL1; mainIdx: number; l1Idx: number }
    | { level: 3; mainCate: SyncPoCategory; l1: SyncPoCateL1; cate: SyncPoCate; mainIdx: number; l1Idx: number; cateIdx: number }
    | { level: 4; mainCate: SyncPoCategory; l1: SyncPoCateL1; cate: SyncPoCate; item: SyncPoItem; mainIdx: number; l1Idx: number; cateIdx: number; itemIdx: number };

  const treeRows: TreeRow[] = [];
  syncPoData.forEach((mainCate, mainIdx) => {
    treeRows.push({ level: 1, mainCate, mainIdx });
    mainCate.children?.forEach((l1, l1Idx) => {
      treeRows.push({ level: 2, mainCate, l1, mainIdx, l1Idx });
      l1.children?.forEach((cate, cateIdx) => {
        treeRows.push({ level: 3, mainCate, l1, cate, mainIdx, l1Idx, cateIdx });
        cate.children?.forEach((item, itemIdx) => {
          treeRows.push({ level: 4, mainCate, l1, cate, item, mainIdx, l1Idx, cateIdx, itemIdx });
        });
      });
    });
  });

  /** คำนวณค่าวัสดุและค่าแรงต่อ item (เมื่อ amount=0 ถือว่าเป็นค่าแรง) */
  const getItemMaterialLabor = (item: SyncPoItem) => {
    const amt = Number(item.amount) || 0;
    const v = Number(item.vat) || 0;
    const qty = Number(item.orderQty) || 0;
    const laborPrice = Number(item.laborPricePerUnit) || 0;
    const isLabor = amt === 0;
    const materialAmount = isLabor ? 0 : amt;
    const materialVat = isLabor ? 0 : v;
    const laborAmount = isLabor ? laborPrice * qty : 0;
    const laborVat = isLabor ? v : 0;
    return {
      materialAmount,
      materialVat,
      materialWithVat: materialAmount + materialVat,
      laborAmount,
      laborVat,
      laborWithVat: laborAmount + laborVat,
    };
  };

  /** ผลรวมจากรายการ level 4 เท่านั้น */
  const footerSum = React.useMemo(() => {
    let sumMaterial = 0;
    let sumMaterialVat = 0;
    let sumLabor = 0;
    let sumLaborVat = 0;
    syncPoData.forEach((main) => {
      main.children?.forEach((l1) => {
        l1.children?.forEach((cate) => {
          cate.children?.forEach((item) => {
            const m = getItemMaterialLabor(item);
            sumMaterial += m.materialAmount;
            sumMaterialVat += m.materialWithVat;
            sumLabor += m.laborAmount;
            sumLaborVat += m.laborWithVat;
          });
        });
      });
    });
    return {
      sumMaterial,
      sumMaterialVat,
      sumLabor,
      sumLaborVat,
      sumTotal: sumMaterialVat + sumLaborVat,
    };
  }, [syncPoData]);

  /** ส่งผลรวมทั้งสิ้น (แถว "รวม") ไปให้ parent */
  React.useEffect(() => {
    setTotalAll?.(footerSum.sumTotal);
  }, [footerSum.sumTotal, setTotalAll]);

  /** ผลรวมต่อ mainCate (level 1) */
  const mainCateSumMap = React.useMemo(() => {
    const map = new Map<number, { sumMaterial: number; sumMaterialVat: number; sumLabor: number; sumLaborVat: number; sumTotal: number }>();
    syncPoData.forEach((main, mainIdx) => {
      let sumMaterial = 0;
      let sumMaterialVat = 0;
      let sumLabor = 0;
      let sumLaborVat = 0;
      main.children?.forEach((l1) => {
        l1.children?.forEach((cate) => {
          cate.children?.forEach((item) => {
            const m = getItemMaterialLabor(item);
            sumMaterial += m.materialAmount;
            sumMaterialVat += m.materialWithVat;
            sumLabor += m.laborAmount;
            sumLaborVat += m.laborWithVat;
          });
        });
      });
      map.set(mainIdx, {
        sumMaterial,
        sumMaterialVat,
        sumLabor,
        sumLaborVat,
        sumTotal: sumMaterialVat + sumLaborVat,
      });
    });
    return map;
  }, [syncPoData]);

  /** อัปเดต state level1Sums เมื่อ syncPoData เปลี่ยน เพื่อใช้ในอนาคต */
  useEffect(() => {
    const items: Level1SumItem[] = syncPoData.map((main, mainIdx) => {
      const sums = mainCateSumMap.get(mainIdx);
      return {
        mainCate_id: main.mainCate_id,
        mainCate_name: main.mainCate_name,
        no: main.no,
        sumMaterial: sums?.sumMaterial ?? 0,
        sumMaterialVat: sums?.sumMaterialVat ?? 0,
        sumLabor: sums?.sumLabor ?? 0,
        sumLaborVat: sums?.sumLaborVat ?? 0,
        sumTotal: sums?.sumTotal ?? 0,
      };
    });
    setLevel1Sums(items);
  }, [syncPoData, mainCateSumMap]);

  /** ผลรวมต่อ L1 (level 2) */
  const l1SumMap = React.useMemo(() => {
    const map = new Map<string, { sumMaterial: number; sumMaterialVat: number; sumLabor: number; sumLaborVat: number; sumTotal: number }>();
    syncPoData.forEach((main, mainIdx) => {
      main.children?.forEach((l1, l1Idx) => {
        let sumMaterial = 0;
        let sumMaterialVat = 0;
        let sumLabor = 0;
        let sumLaborVat = 0;
        l1.children?.forEach((cate) => {
          cate.children?.forEach((item) => {
            const m = getItemMaterialLabor(item);
            sumMaterial += m.materialAmount;
            sumMaterialVat += m.materialWithVat;
            sumLabor += m.laborAmount;
            sumLaborVat += m.laborWithVat;
          });
        });
        map.set(`${mainIdx}-${l1Idx}`, {
          sumMaterial,
          sumMaterialVat,
          sumLabor,
          sumLaborVat,
          sumTotal: sumMaterialVat + sumLaborVat,
        });
      });
    });
    return map;
  }, [syncPoData]);

  /** ผลรวมต่อ cate (level 3) */
  const cateSumMap = React.useMemo(() => {
    const map = new Map<string, { sumMaterial: number; sumMaterialVat: number; sumLabor: number; sumLaborVat: number; sumTotal: number }>();
    syncPoData.forEach((main, mainIdx) => {
      main.children?.forEach((l1, l1Idx) => {
        l1.children?.forEach((cate, cateIdx) => {
          let sumMaterial = 0;
          let sumMaterialVat = 0;
          let sumLabor = 0;
          let sumLaborVat = 0;
          cate.children?.forEach((item) => {
            const m = getItemMaterialLabor(item);
            sumMaterial += m.materialAmount;
            sumMaterialVat += m.materialWithVat;
            sumLabor += m.laborAmount;
            sumLaborVat += m.laborWithVat;
          });
          map.set(`${mainIdx}-${l1Idx}-${cateIdx}`, {
            sumMaterial,
            sumMaterialVat,
            sumLabor,
            sumLaborVat,
            sumTotal: sumMaterialVat + sumLaborVat,
          });
        });
      });
    });
    return map;
  }, [syncPoData]);

  /** อัปเดต state level2Sums เมื่อ syncPoData / l1SumMap เปลี่ยน เพื่อใช้ในอนาคต */
  useEffect(() => {
    const items: Level2SumItem[] = [];
    syncPoData.forEach((main, mainIdx) => {
      main.children?.forEach((l1, l1Idx) => {
        const sums = l1SumMap.get(`${mainIdx}-${l1Idx}`);
        items.push({
          mainCate_id: main.mainCate_id,
          mainCate_name: main.mainCate_name,
          cateL1_id: l1.cateL1_id,
          cateL1_name: l1.cateL1_name,
          no: l1.no,
          mainIdx,
          l1Idx,
          sumMaterial: sums?.sumMaterial ?? 0,
          sumMaterialVat: sums?.sumMaterialVat ?? 0,
          sumLabor: sums?.sumLabor ?? 0,
          sumLaborVat: sums?.sumLaborVat ?? 0,
          sumTotal: sums?.sumTotal ?? 0,
        });
      });
    });

    setLevel2Sums(items);
  }, [syncPoData, l1SumMap]);

  /** อัปเดต state level3Sums เมื่อ syncPoData / cateSumMap เปลี่ยน เพื่อใช้ในอนาคต */
  useEffect(() => {
    const items: Level3SumItem[] = [];
    syncPoData.forEach((main, mainIdx) => {
      main.children?.forEach((l1, l1Idx) => {
        l1.children?.forEach((cate, cateIdx) => {
          const sums = cateSumMap.get(`${mainIdx}-${l1Idx}-${cateIdx}`);
          items.push({
            mainCate_id: main.mainCate_id,
            cateL1_id: l1.cateL1_id,
            cate_id: cate.cate_id,
            cate_name: cate.cate_name,
            no: cate.no,
            quantityL2: cate.quantityL2,
            unitL2: cate.unitL2,
            mainIdx,
            l1Idx,
            cateIdx,
            sumMaterial: sums?.sumMaterial ?? 0,
            sumMaterialVat: sums?.sumMaterialVat ?? 0,
            sumLabor: sums?.sumLabor ?? 0,
            sumLaborVat: sums?.sumLaborVat ?? 0,
            sumTotal: sums?.sumTotal ?? 0,
          });
        });
      });
    });
    console.log('setLevel3Sums', items);
    setLevel3Sums(items);
  }, [syncPoData, cateSumMap]);

  useEffect(() => {
    if (!id) return;
    fetchSyncPoData();
  }, [id]);

  // useEffect(() => {
  //   console.log('level1Sums', level1Sums);
  //   console.log('level2Sums', level2Sums);
  //   console.log('level3Sums', level3Sums);
  // }, [level1Sums, level2Sums, level3Sums])

  const handleSyncPo = async () => {

    const confirmResult = await Swal.fire({
      title: 'ยืนยันการเชื่อมค่าใช้จ่าย',
      html: `
            <p style="font-size: 14px;">คุณยืนยันการเชื่อมค่าใช้จ่ายจากระบบ PO และระบบเบิกหรือไม่?</p>
            `,
      // <p style="margin-bottom: 12px; font-size: 14px;">หากเชื่อมค่าใช้จ่ายจากระบบ PO แล้ว รายการที่ถูกเพิ่มมาจะถูกลบออกทั้งหมด</p>
      icon: 'warning',
      width: '550px',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก',
    });
    // ถ้าผู้ใช้ไม่ยืนยัน ให้ยกเลิก
    if (!confirmResult.isConfirmed) {
      return;
    }

    try {
      setIsLoading(true);
      await syncPoDataV2();

    } catch (error) {
      console.error(error);
    }
    finally {
      setIsLoading(false);
    }

  }

  // fetchSyncPoData();
  const fetchSyncPoData = async () => {
    try {
      setIsLoading(true);
      const response = await callApi<SyncPoResponse>(
        '/v1/maintenance-plan/sync-po-v2',
        'POST',
        {
          in_cache: true,
          serviceReq_id: id
        }
      );
      if (response?.success) {
        const raw = response.data;
        const list = Array.isArray(raw)
          ? raw
          : (raw && typeof raw === 'object' && 'data' in raw
            ? (raw as any).data
            : []);
        setSyncPoData(list);
      }
    } catch (error: unknown) {

      const message = error && typeof error === 'object' && 'message' in error ? String((error as { message: string }).message) : 'ไม่สามารถโหลดข้อมูลได้';
      Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: message });
    } finally {
      setIsLoading(false);
    }
  };

  const syncPoDataV2 = async () => {
    try {
      setIsLoading(true);
      Swal.fire({
        title: 'กำลังดึงข้อมูล...',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });
      const response = await callApi<SyncPoResponse>(
        '/v1/maintenance-plan/sync-po-v2',
        'POST',
        {
          serviceReq_id: id
        }
      );

      const rawErr = pickResultPoDataError(response);
      const errMsg =
        typeof rawErr === 'string'
          ? rawErr
          : rawErr && typeof rawErr === 'object' && typeof (rawErr as { error?: unknown }).error === 'string'
            ? (rawErr as { error: string }).error
            : '';

      console.log('[SyncPO] rawErr:', rawErr, '| errMsg:', errMsg);

      // รูปแบบเต็ม: "6 : Could not resolve host: <domain>" — domain เปลี่ยนได้
      if (/Could not resolve host/i.test(errMsg)) {
        Swal.fire({
          title: 'เกิดข้อผิดพลาดในการเชื่อมต่อ api ระบบ po กรุณาลองใหม่อีกครั้ง',
          text: errMsg || 'ไม่สามารถเชื่อมต่อ host ของระบบ PO ได้ กรุณาลองใหม่อีกครั้ง',
          icon: 'error',
          confirmButtonText: 'ปิด',
          confirmButtonColor: '#dc2626',
        });
        return;
      }

      const warnNoPo = shouldWarnNoPoFromSyncPoV2Response(response);
      if (warnNoPo) {
        Swal.fire({
          title: 'ไม่พบข้อมูลจากระบบ PO',
          icon: 'warning',
          confirmButtonText: 'ปิด',
          confirmButtonColor: '#dc2626',
        });
      } else if (response?.success) {
        Swal.fire({
          title: 'ดึงข้อมูลสำเร็จ!',
          icon: 'success',
          confirmButtonText: 'ตกลง',
        });
      } else {
        Swal.fire({
          title: 'เกิดข้อผิดพลาด!',
          text: (response as any)?.data?.message || (response as any)?.message || 'ไม่สามารถเชื่อมค่าใช้จ่ายได้',
          icon: 'error',
          confirmButtonText: 'ตกลง',
        });
      }

      if (response?.success) {
        const raw = response.data;
        const list = Array.isArray(raw)
          ? raw
          : (raw && typeof raw === 'object' && 'data' in raw
            ? (raw as any).data
            : []);
        setSyncPoData(list);
      }
    } catch (error: unknown) {
      const message = error && typeof error === 'object' && 'message' in error ? String((error as { message: string }).message) : 'ไม่สามารถเชื่อมค่าใช้จ่ายได้';
      Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: message });
    } finally {
      setIsLoading(false);
    }
  };
  const handleAddExpense = () => {
    setModalMode('add');
    setModalEditItem(null);
    setIsModalOpen(true);
  };

  const handleEditExpense = (
    item: SyncPoItem,
    row: { mainCate: SyncPoCategory; l1: SyncPoCateL1; cate: SyncPoCate }
  ) => {
    setModalMode('edit');
    setModalEditItem(item);
    const mainCate_id = item.mainCate_id !== undefined && item.mainCate_id !== null ? item.mainCate_id : row.mainCate.mainCate_id;
    const cateL1_id = item.cateL1_id !== undefined ? (item.cateL1_id === 9999999999 ? null : item.cateL1_id) : row.l1.cateL1_id;
    const rawCateId = item.cate_id !== undefined ? item.cate_id : row.cate.cate_id;
    const cate_id = rawCateId === 0 || rawCateId === 9999999999 ? null : rawCateId;
    setModalEditCategory({ mainCate_id, cateL1_id: cateL1_id ?? null, cate_id: cate_id ?? null });
    setIsModalOpen(true);
  };

  const handleDeleteExpense = async (item: SyncPoItem) => {
    if (item.uuid == null) return;
    const confirmed = await Swal.fire({
      icon: 'warning',
      title: 'ยืนยันการลบ',
      text: `ต้องการลบรายการ "${item.partDescription}" ใช่หรือไม่?`,
      showCancelButton: true,
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#dc2626',
    });
    if (!confirmed.isConfirmed) return;
    try {
      const response: { status?: number; status_code?: number; success?: boolean; message?: string } = await callApi(
        '/v1/maintenance-plan/delete-sync-po-items-v2',
        'POST',
        { serviceReq_id: id, uuid: item.uuid }
      );
      const ok = response?.status === 200 || response?.status_code === 200 || response?.success === true;
      if (ok) {
        Swal.fire({ icon: 'success', title: 'ลบสำเร็จ', text: 'ลบรายการเรียบร้อยแล้ว' });
        fetchSyncPoData();
      } else {
        Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: response?.message ?? 'ไม่สามารถลบได้' });
      }
    } catch (err) {

      Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: 'ไม่สามารถลบได้' });
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setModalEditItem(null);
    setModalEditCategory(null);
  };
  const handleSaveExpense = async (payload: AddExpenseModalSavePayload) => {

    const { selectedLevel1Id, selectedLevel2Key, selectedLevel3Key, itemName, quantity, unit, pricePerUnit, remark, expenseType, mode, editItem } = payload;
    const baseBody = {
      serviceReq_id: id,
      mainCate_id: selectedLevel1Id,
      cateL1_id: selectedLevel2Key,
      cate_id: selectedLevel3Key,
      partDescription: itemName,
      orderQty: Number(quantity),
      unit,
      pricePerUnit: expenseType === 'material' ? Number(pricePerUnit) : 0,
      amount: expenseType === 'material' ? Number(quantity) * Number(pricePerUnit) : 0,
      laborPricePerUnit: expenseType === 'labor' ? Number(pricePerUnit) : 0,
      laborPriceTotal: expenseType === 'labor' ? Number(quantity) * Number(pricePerUnit) : 0,
      vat: 0,
      remark: remark || null,
      poRef: null,
      supplierName: null,
      poId: null,
      poStatus: null,
      isMrData: false,
      mode: mode,
    };

    // ถ้ามีการเปลี่ยน expenseType จากเดิม (เช่น material → labor) ให้ล็อกฝั่งที่ไม่ใช้เป็น 0 และใช้ค่าจากฟอร์มฝั่งที่เลือก
    if (mode === 'edit' && editItem != null && typeof editItem === 'object') {
      const item = editItem as SyncPoItem;
      const originalExpenseType: ExpenseType = item.amount === 0 && (item.laborPricePerUnit ?? 0) > 0 ? 'labor' : 'material';
      if (expenseType !== originalExpenseType) {
        if (expenseType === 'material') {
          baseBody.pricePerUnit = Number(pricePerUnit);
          baseBody.amount = Number(quantity) * Number(pricePerUnit);
          baseBody.laborPricePerUnit = 0;
          baseBody.laborPriceTotal = 0;
        } else if (expenseType === 'labor') {
          baseBody.pricePerUnit = 0;
          baseBody.amount = 0;
          baseBody.laborPricePerUnit = Number(pricePerUnit);
          baseBody.laborPriceTotal = Number(quantity) * Number(pricePerUnit);
        }
      }
    }


    const isEdit = mode === 'edit'
    const listId = isEdit ? (editItem as { list_id: number }).list_id : undefined;

    const url = isEdit ? '/v1/maintenance-plan/update-sync-po-items-v2' : '/v1/maintenance-plan/add-sync-po-items-v2';
    const resBody = isEdit ? { list_id: listId, ...baseBody } : { uuid: crypto.randomUUID(), ...baseBody };
    if (mode === 'edit' && editItem != null && typeof editItem === 'object' && 'uuid' in editItem) {
      (resBody as { uuid: string }).uuid = (editItem as { uuid: string }).uuid;
    }
    const response: { status?: number; message?: string } = await callApi(url, 'POST', resBody);
    if (response?.status === 200) {
      Swal.fire({ icon: 'success', title: isEdit ? 'อัปเดตสำเร็จ' : 'บันทึกสำเร็จ', text: isEdit ? 'อัปเดตสำเร็จ' : 'บันทึกสำเร็จ' }).then(() => {
        fetchSyncPoData();
        handleCloseModal();
      });
    } else {
      Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: response?.message ?? 'ไม่สามารถบันทึกได้' }).then(() => {
        handleCloseModal();
      });
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
      table.actual-material-cost-report-table thead tr:first-child th.actual-cost-report-header-b {
        background-color: #fde68a !important;
      }
      table.actual-material-cost-report-table thead th.actual-cost-report-th-description {
        background-color: #fce7f3 !important;
      }
        table.actual-material-cost-report-table td.actual-cost-report-td-amber {
        background-color: oklch(96.2% 0.059 95.617) !important;
      }
      table.actual-material-cost-report-table td.actual-cost-report-td-amber-total {
        background-color: #fef08a !important;
      }
      table.actual-material-cost-report-table thead th.actual-cost-report-th-gray-100 {
        background-color: #f3f4f6 !important;
      }
    ` }} />
      <div className="mt-4 overflow-x-auto">
        {action && (
          <div className='flex justify-end gap-2 mb-4'>
            <button type="button" className="py-1 px-4 bg-gray-300 border-gray-500 rounded" onClick={() => handleSyncPo()}>
              <FontAwesomeIcon icon={faRotate} className='w-4 h-4 mr-2' />
              เชื่อมค่าใช้จ่าย
            </button>
            <button type="button" className="py-1 px-4 bg-gray-300 border-gray-500 rounded" onClick={() => handleAddExpense()}>
              <FontAwesomeIcon icon={faPlus} className="w-4 h-4 mr-2" />
              เพิ่มรายการ
            </button>
          </div>
        )}
        <table className="min-w-full border-collapse border border-gray-300 text-xs actual-material-cost-report-table">
          <thead>
            <tr>
              <th
                rowSpan={3}
                className="border border-gray-300 px-2 py-2 text-center w-12 bg-pink-100"
              >
                No.
              </th>
              <th
                rowSpan={3}
                className="border border-gray-300 px-2 py-2 text-center min-w-[200px] bg-pink-100"
              >
                รายการ
              </th>
              <th
                rowSpan={3}
                className="border border-gray-300 px-2 py-2 text-center w-20 bg-pink-100"
              >
                ปริมาณ
              </th>
              <th
                rowSpan={3}
                className="border border-gray-300 px-2 py-2 text-center w-16 bg-pink-100"
              >
                หน่วย
              </th>
              <th
                colSpan={8}
                className="border border-gray-300 px-2 py-2 text-center actual-cost-report-header-b"
              >
                B: ค่าใช้จ่ายจริง
              </th>
            </tr>
            <tr>
              <th
                colSpan={3}
                className="border border-gray-300 px-2 py-1 text-center bg-blue-50"
              >
                ค่าวัสดุ
              </th>
              <th
                colSpan={3}
                className="border border-gray-300 px-2 py-1 text-center bg-gray-100"
              >
                ราคาค่าแรง
              </th>
              <th
                rowSpan={2}
                className="border border-gray-300 px-2 py-1 text-center bg-pink-100"
              >
                ผลรวมทั้งสิ้น
              </th>
              <th
                rowSpan={2}
                className="border border-gray-300 px-2 py-1 text-center w-24 actual-cost-report-th-description"
              >
                คำอธิบาย
              </th>
            </tr>
            <tr>
              <th className="border border-gray-300 px-1 py-1 text-center bg-blue-50">
                ราคา/หน่วย
              </th>
              <th className="border border-gray-300 px-1 py-1 text-center bg-blue-50">
                รวมค่าวัสดุ
              </th>
              <th className="border border-gray-300 px-1 py-1 text-center bg-blue-50">
                รวมค่าวัสดุ+vat
              </th>
              <th className="border border-gray-300 px-1 py-1 text-center bg-gray-100">
                ราคา/หน่วย
              </th>
              <th className="border border-gray-300 px-1 py-1 text-center bg-gray-100">
                รวมค่าแรง
              </th>
              <th className="border border-gray-300 px-1 py-1 text-center actual-cost-report-th-gray-100">
                รวมค่าแรง+vat
              </th>
            </tr>
          </thead>
          {isLoading ? (
            <tbody>
              <tr>
                <td colSpan={12} className="text-center py-16 bg-gray-50/50">
                  <div className="flex flex-col justify-center items-center gap-3">
                    <FontAwesomeIcon icon={faSpinner} spin className="w-9 h-9 text-blue-600 animate-spin" />
                    <span className="text-base font-medium text-gray-700">กำลังดึงข้อมูล...</span>
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <>
              {syncPoData.length === 0 ? (
                <tbody>
                  <tr>
                    <td colSpan={12} className="text-center py-10 text-sm text-gray-500">
                      ไม่มีข้อมูลแสดง
                    </td>
                  </tr>
                </tbody>
              ) : (
                <tbody>
                  {treeRows.map((row, rowIndex) => {
                    if (row.level === 1) {
                      const mainSum = mainCateSumMap.get(row.mainIdx) ?? { sumMaterial: 0, sumMaterialVat: 0, sumLabor: 0, sumLaborVat: 0, sumTotal: 0 };
                      return (
                        <tr key={`L1-${row.mainIdx}`} className="bg-amber-100 font-bold">
                          <td className="border border-gray-300 px-2 py-2 text-center">{row.mainCate.no ?? ''}</td>
                          <td className="border border-gray-300 px-2 py-2">{row.mainCate.mainCate_name || '-'}</td>
                          <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                          <td className="border border-gray-300 px-2 py-2 text-center"></td>
                          <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(mainSum.sumMaterial)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(mainSum.sumMaterialVat)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(mainSum.sumLabor)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(mainSum.sumLaborVat)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right font-bold">{formatNum(mainSum.sumTotal)}</td>
                          <td className="border border-gray-300 px-2 py-2 actual-cost-report-td-amber"></td>
                        </tr>
                      );
                    }
                    if (row.level === 2) {
                      if (!row.l1.cateL1_id || row.l1.cateL1_id === 0 || row.l1.cateL1_id === 9999999999) return null;
                      if (!row.l1.cateL1_name || String(row.l1.cateL1_name).trim() === '') return null;
                      const l1Sum = l1SumMap.get(`${row.mainIdx}-${row.l1Idx}`) ?? { sumMaterial: 0, sumMaterialVat: 0, sumLabor: 0, sumLaborVat: 0, sumTotal: 0 };
                      return (
                        <tr key={`L2-${row.mainIdx}-${row.l1Idx}`} className="bg-gray-100 font-medium">
                          <td className="border border-gray-300 px-2 py-2 text-center">{row.l1.no ?? ''}</td>
                          <td className="border border-gray-300 px-2 py-2 pl-3">{row.l1.cateL1_name ?? '-'}</td>
                          <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                          <td className="border border-gray-300 px-2 py-2 text-center"></td>
                          <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(l1Sum.sumMaterial)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(l1Sum.sumMaterialVat)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(l1Sum.sumLabor)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(l1Sum.sumLaborVat)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right font-semibold">{formatNum(l1Sum.sumTotal)}</td>
                          <td className="border border-gray-300 px-2 py-2"></td>
                        </tr>
                      );
                    }
                    if (row.level === 3) {
                      if (!row.cate.cate_id || row.cate.cate_id === 0 || row.cate.cate_id === 9999999999) return null;
                      if (!row.cate.cate_name || String(row.cate.cate_name).trim() === '') return null;
                      const cateSum = cateSumMap.get(`${row.mainIdx}-${row.l1Idx}-${row.cateIdx}`) ?? { sumMaterial: 0, sumMaterialVat: 0, sumLabor: 0, sumLaborVat: 0, sumTotal: 0 };
                      return (
                        <tr key={`L3-${row.mainIdx}-${row.l1Idx}-${row.cateIdx}`} className="bg-gray-50">
                          <td className="border border-gray-300 px-2 py-2 text-center">{row.cate.no ?? ''}</td>
                          <td className="border border-gray-300 px-2 py-2 pl-5">{row.cate.cate_name ?? '-'}</td>
                          <td className="border border-gray-300 px-2 py-2 text-center">{formatNum(row.cate.quantityL2)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-center">{row.cate.unitL2 ?? '-'}</td>
                          <td className="border border-gray-300 px-2 py-2 text-center">{formatNum(row.cate.quantityL2 ? cateSum.sumMaterialVat / row.cate.quantityL2 : 0)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(cateSum.sumMaterial)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(cateSum.sumMaterialVat)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-center">{formatNum(row.cate.quantityL2 ? cateSum.sumLaborVat / row.cate.quantityL2 : 0)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(cateSum.sumLabor)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(cateSum.sumLaborVat)}</td>
                          <td className="border border-gray-300 px-2 py-2 text-right font-medium">{formatNum(cateSum.sumTotal)}</td>
                          <td className="border border-gray-300 px-2 py-2"></td>
                        </tr>
                      );
                    }
                    const { item } = row;
                    const m = getItemMaterialLabor(item);
                    const totalRow = m.materialWithVat + m.laborWithVat;
                    return (
                      <tr key={`L4-${row.mainIdx}-${row.l1Idx}-${row.cateIdx}-${row.itemIdx}-${item.list_id ?? item.partNum}`}>
                        <td className="border border-gray-300 px-2 py-2 text-center">{``}</td>
                        <td className="border border-gray-300 px-2 py-2 pl-7">
                          <div>
                            <div className="text-[#777]">
                              {(item.partDescription ?? item.partNum ?? '-').split(/\\n|\n/).map((line, idx) => (
                                <div key={idx}>{line}</div>
                              ))}
                            </div>

                            {item.partNum && (
                              <div className="text-orange-500 text-[10px] leading-tight mt-1">
                                ({item.partNum ?? ''})
                              </div>
                            )}

                            {item.so_legalnumber && (
                              <div className="text-blue-600 text-[10px] leading-tight mt-1">
                                เลขที่ใบกำกับภาษี : {item.so_legalnumber}
                                <br />
                                วันที่ : {item.so_invoicedate ? formatDateThai(item.so_invoicedate) : "-"}
                              </div>
                            )}
                            <div className="text-blue-500 text-[12px] leading-tight mt-1">
                              {item.poDescription}
                            </div>
                          </div>
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-center">{formatNum(item.orderQty)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-center">{item.unit}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(item.pricePerUnit)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(m.materialAmount)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(m.materialWithVat)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(item.laborPricePerUnit)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(m.laborAmount)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(m.laborWithVat)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(totalRow)}</td>
                        <td className="border border-gray-300 px-2 py-2">
                          <div className="flex items-center gap-2">
                            <div>
                              {item.poRef && <div className="text-[#777] leading-tight">{item.poRef}</div>}
                              {item.poStatus && <div className="text-orange-500 text-[9px] leading-tight mt-0.5">{item.poStatus}</div>}
                              {item.supplierName && <div className="text-[#001feb] leading-tight">{item.supplierName}</div>}
                            </div>
                            {action && (
                              <>
                                {item.uuid != null && (
                                  <div className="flex flex-col items-start gap-2">
                                    <div>
                                      <button
                                        type="button"
                                        onClick={() => handleEditExpense(item, { mainCate: row.mainCate, l1: row.l1, cate: row.cate })}
                                        className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded"
                                        title="แก้ไข"
                                      >
                                        <FontAwesomeIcon icon={faPenToSquare} className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteExpense(item)}
                                        className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded"
                                        title="ลบ"
                                      >
                                        <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
                                      </button>
                                    </div>
                                    <div>
                                      {item.remark && <div className="text-[#777] leading-tight">{item.remark}</div>}
                                    </div>

                                  </div>
                                )}

                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              )}
              <tfoot>
                <tr className="bg-yellow-200 font-semibold">
                  <td className="border border-gray-300 px-2 py-2 text-center"></td>
                  <td className="border border-gray-300 px-2 py-2">รวม</td>
                  <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                  <td className="border border-gray-300 px-2 py-2 text-center"></td>
                  <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                  <td className="border border-gray-300 px-2 py-2 text-right">
                    {formatNum(footerSum.sumMaterial)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-right">
                    {formatNum(footerSum.sumMaterialVat)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                  <td className="border border-gray-300 px-2 py-2 text-right">
                    {formatNum(footerSum.sumLabor)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-right">
                    {formatNum(footerSum.sumLaborVat)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-right font-bold">
                    {formatNum(footerSum.sumTotal)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 actual-cost-report-td-amber-total"></td>
                </tr>
              </tfoot>
            </>)}
        </table>
      </div>

      <AddExpenseModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveExpense}
        mode={modalMode}
        editItem={modalEditItem ?? undefined}
        editCategoryContext={modalEditCategory}
        level1Sums={level1Sums}
        level2Sums={level2Sums}
        level3Sums={level3Sums}
      />
    </>
  );
};

export default ActualMaterialAndLaborCostReport;