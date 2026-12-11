'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { COMPANIES } from '@/constants/companies';
import { getPoQuotationFileUrl, getPoRequestByTempNumber } from '@/services/poService';
import {
  formatPoItemClass,
  getPoStockTag,
  getPurchaseReasonLabel,
  parsePurchaseReason,
  type PoStockTag,
} from '@/utils/poItemDisplayUtils';

interface PoRequestDetailCardProps {
  poNumberTemp?: string | null;
}

interface NormalizedPoItem {
  key: string;
  poNumber: string;
  partNum: string;
  partDescription: string;
  equipmentLabel: string;
  itemRemark: string;
  approveReason: string;
  needApprove: boolean;
  vendorName: string;
  itemType: string;
  stockTag: PoStockTag | null;
  qty: number;
  unit: string;
  unitPrice: number;
  lineTotal: number;
  poClass: string;
  warehouseLabel: string;
  subWarehouseLabel: string;
}

interface NormalizedPeriodItem {
  percent: number;
  amount: number;
}

interface NormalizedPoData {
  companyName: string;
  companyCode: string;
  divisionName: string;
  divisionCode: string;
  departmentName: string;
  departmentCode: string;
  agencyName: string;
  agencyCode: string;
  createdDateLabel: string;
  requestDateLabel: string;
  items: NormalizedPoItem[];
  remark: string;
  filePdf: string;
  paymentMethodLabel: string;
  isBillPayment: boolean;
  bankName: string;
  bankBranch: string;
  bankAccountNo: string;
  billComCode: string;
  billRef1: string;
  billRef2: string;
  billRef3: string;
  isPayInAdvance: boolean;
  payInAdvancePercent: number;
  payInAdvanceBaht: number;
  isPeriod: boolean;
  periodQty: number;
  periods: NormalizedPeriodItem[];
  noApproveCount: number;
  noApproveAmount: number;
  needApproveCount: number;
  needApproveAmount: number;
  totalAmount: number;
  vatAmount: number;
  netAmount: number;
}

function toNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').trim();
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function formatMoney(val: number): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatQty(val: number): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function pickString(...candidates: unknown[]): string {
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim() !== '') return c.trim();
  }
  return '';
}

function resolveCompanyName(companyCode: string, explicitName: string): string {
  const normalizedCode = companyCode.trim().toLowerCase();
  if (normalizedCode) {
    const matched = COMPANIES.find(
      (c) =>
        c.code.toLowerCase() === normalizedCode ||
        c.orgCode.toLowerCase() === normalizedCode ||
        c.company_id.toLowerCase() === normalizedCode,
    );
    if (matched) return matched.nameTh;
  }
  return explicitName || companyCode || '';
}

function formatThaiDate(raw: string, includeTime = false): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const parseLocalYmd = (input: string): Date | null => {
    const ymdMatch = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!ymdMatch) return null;
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    const localDate = new Date(year, month - 1, day);
    return Number.isNaN(localDate.getTime()) ? null : localDate;
  };

  if (!includeTime) {
    const localDate = parseLocalYmd(trimmed);
    if (localDate) {
      return new Intl.DateTimeFormat('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(localDate);
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return trimmed;
    return new Intl.DateTimeFormat('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  }

  const hasTime = /\d{2}:\d{2}/.test(trimmed);
  if (!hasTime) {
    const localDate = parseLocalYmd(trimmed);
    if (localDate) {
      return new Intl.DateTimeFormat('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(localDate);
    }
  }

  const normalizedIso = trimmed.includes(' ') && !trimmed.includes('T')
    ? trimmed.replace(' ', 'T')
    : trimmed;
  const parsed = new Date(normalizedIso);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date(trimmed);
    if (Number.isNaN(fallback.getTime())) return trimmed;
    return new Intl.DateTimeFormat('th-TH', {
      dateStyle: 'medium',
      ...(hasTime ? { timeStyle: 'short' as const } : {}),
    }).format(fallback);
  }

  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    ...(hasTime ? { timeStyle: 'short' as const } : {}),
  }).format(parsed);
}

function parseJsonDetail(raw: unknown): Record<string, any> | null {
  if (!raw) return null;
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, any>;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, any>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function resolvePaymentInfo(raw: Record<string, any>): {
  paymentMethodLabel: string;
  isBillPayment: boolean;
  bankName: string;
  bankBranch: string;
  bankAccountNo: string;
  billComCode: string;
  billRef1: string;
  billRef2: string;
  billRef3: string;
} {
  const paymentTypeNum =
    raw.paymentType !== undefined && raw.paymentType !== null
      ? Number(raw.paymentType)
      : raw.payment_type !== undefined && raw.payment_type !== null
        ? Number(raw.payment_type)
        : NaN;

  const cashDetailObj = parseJsonDetail(raw.cash_detail ?? raw.cashDetail);
  const billDetailObj = parseJsonDetail(
    raw.BillPayment_detail ?? raw.billPaymentDetail ?? raw.bill_payment_detail,
  );

  let detailObj: Record<string, any> | null = null;
  let paymentMethodLabel = '-';

  if (paymentTypeNum === 1) {
    paymentMethodLabel = 'โอนเงิน';
    detailObj = cashDetailObj;
  } else if (paymentTypeNum === 2) {
    paymentMethodLabel = 'Bill Payment';
    detailObj = billDetailObj;
  } else {
    const explicit = pickString(
      raw.paymentMethodLabel,
      raw.payment_method_label,
      raw.paymentMethodName,
      raw.payment_method_name,
      raw.paymentMethod,
      raw.payment_method,
    );
    if (explicit) {
      const lower = explicit.toLowerCase();
      if (lower === 'transfer' || lower === 'bank_transfer') {
        paymentMethodLabel = 'โอนเงิน';
      } else if (lower === 'bill_payment' || lower === 'billpayment') {
        paymentMethodLabel = 'Bill Payment';
      } else if (lower === 'cash') {
        paymentMethodLabel = 'เงินสด';
      } else {
        paymentMethodLabel = explicit;
      }
    } else if (billDetailObj) {
      paymentMethodLabel = 'Bill Payment';
    } else if (cashDetailObj) {
      paymentMethodLabel = 'โอนเงิน';
    } else if (raw.bankName || raw.bank_name || raw.bankAccountNo || raw.bank_account_no) {
      paymentMethodLabel = 'โอนเงิน';
    }
    detailObj = billDetailObj || cashDetailObj;
  }

  const bankName = pickString(
    detailObj?.bankName,
    detailObj?.bank_name,
    raw.bankName,
    raw.bank_name,
  );
  const bankBranch = pickString(
    detailObj?.bankBranch,
    detailObj?.bank_branch,
    raw.bankBranch,
    raw.bank_branch,
  );
  const bankAccountNo = pickString(detailObj?.bankAcctNumber)

  const isBillPayment = paymentTypeNum === 2 || paymentMethodLabel === 'Bill Payment';
  const billComCode = pickString(billDetailObj?.comCode, billDetailObj?.com_code);
  const billRef1 = pickString(billDetailObj?.ref1);
  const billRef2 = pickString(billDetailObj?.ref2);
  const billRef3 = pickString(billDetailObj?.ref3);

  return {
    paymentMethodLabel,
    isBillPayment,
    bankName,
    bankBranch,
    bankAccountNo,
    billComCode,
    billRef1,
    billRef2,
    billRef3,
  };
}

function normalizePoResponse(rawResponse: any): NormalizedPoData | null {
  if (!rawResponse || typeof rawResponse !== 'object') return null;

  // Unwrap `{ data: ... }` or `{ result: ... }` or array
  const payload =
    rawResponse.data && typeof rawResponse.data === 'object'
      ? Array.isArray(rawResponse.data)
        ? rawResponse.data[0]
        : rawResponse.data
      : Array.isArray(rawResponse)
        ? rawResponse[0]
        : rawResponse;

  if (!payload || typeof payload !== 'object') return null;

  const rawItems: any[] = Array.isArray(payload.items) ? payload.items : [];

  const headerPoNo = pickString(payload.poNumber)

  const items: NormalizedPoItem[] = rawItems.map((item: any, idx: number) => {
    const qty = toNumber(item.poQty, 0);
    const unitPrice = toNumber(item.poPrice, 0);
    const lineTotal = toNumber(item.poTotal, qty * unitPrice);

    const approveReason = pickString(item.reasons_for_approve);

    const needApproveFlag = item.status_approve === 1 || Boolean(approveReason)
    const equipmentLabel = [
      pickString(item.EquipID),
      pickString(item.EquipDescription),
      pickString(item.xVehicleID_c)
    ].filter(Boolean).join(' | ');
    const warehouseLabel = [item.wareHouseCode, pickString(item.wareHouseName)].filter(Boolean).join(' / ') || '-';
    const subWarehouseLabel = [item.subWarehouse, pickString(item.subWarehouseName)].filter(Boolean).join(' / ') || '-';
    const poClass = formatPoItemClass(pickString(item.classID), pickString(item.className));
    const reason = parsePurchaseReason(item.reason);
    const unit = [pickString(item.poUnit), pickString(item.UOMCode)].filter(Boolean).join(' | ') || '-';
    const vendorName = [pickString(item.supplierId), pickString(item.supplierName)].filter(Boolean).join(' | ') || '-';
    return {
      key: String(item.poRequestList_id),
      poNumber: headerPoNo,
      partNum: pickString(item.partNum),
      partDescription: pickString(item.partDescription),
      equipmentLabel,
      itemRemark: pickString(item.remark),
      approveReason,
      needApprove: needApproveFlag,
      vendorName,
      itemType: getPurchaseReasonLabel(reason),
      stockTag: getPoStockTag(reason, pickString(item.POType)),
      qty,
      unit,
      unitPrice,
      lineTotal,
      poClass,
      warehouseLabel,
      subWarehouseLabel,
      poDescription: pickString(item.poDescription),
    };
  });

  const computedTotal = items.reduce((sum, it) => sum + it.lineTotal, 0);
  const totalAmount = toNumber(
    payload.sub_totals ?? payload.totalAmount ?? payload.total_amount ?? payload.subTotal ?? payload.sub_total,
    computedTotal,
  );
  const vatAmount = toNumber(
    payload.vat_totals ?? payload.vatAmount ?? payload.vat_amount ?? payload.taxAmount ?? payload.tax_amount,
    Number((totalAmount * 0.07).toFixed(2)),
  );
  const netAmount = toNumber(
    payload.totals ?? payload.netAmount ?? payload.net_amount ?? payload.grandTotal ?? payload.grand_total,
    totalAmount + vatAmount,
  );

  const computedNoApproveItems = items.filter((it) => !it.needApprove);
  const computedNeedApproveItems = items.filter((it) => it.needApprove);

  const noApproveCount = toNumber(
    payload.noApproveCount ?? payload.no_approve_count,
    computedNoApproveItems.length,
  );
  const noApproveAmount = toNumber(
    payload.noApproveAmount ?? payload.no_approve_amount,
    computedNoApproveItems.reduce((sum, it) => sum + it.lineTotal, 0),
  );
  const needApproveCount = toNumber(
    payload.needApproveCount ?? payload.need_approve_count,
    computedNeedApproveItems.length,
  );
  const needApproveAmount = toNumber(
    payload.needApproveAmount ?? payload.need_approve_amount,
    computedNeedApproveItems.reduce((sum, it) => sum + it.lineTotal, 0),
  );

  const paymentInfo = resolvePaymentInfo(payload);

  const isPayInAdvance = Number(payload.is_PayInAdvance) === 1;
  const payInAdvancePercent = toNumber(payload.PayInAdvance_percent, 0);
  const payInAdvanceBaht = toNumber(payload.PayInAdvance_baht, 0);

  const isPeriod = Number(payload.is_period) === 1;
  let rawPeriods: unknown[] = [];
  if (Array.isArray(payload.periodDetail)) {
    rawPeriods = payload.periodDetail;
  } else if (typeof payload.periodDetail === 'string' && payload.periodDetail.trim()) {
    try {
      const parsed = JSON.parse(payload.periodDetail);
      if (Array.isArray(parsed)) rawPeriods = parsed;
    } catch {
      rawPeriods = [];
    }
  }
  const periods: NormalizedPeriodItem[] = rawPeriods.map((p: any) => ({
    percent: toNumber(p?.percent ?? p?.period_percent ?? p?.pct, 0),
    amount: toNumber(p?.amount ?? p?.period_baht ?? p?.baht, 0),
  }));
  const periodQty = toNumber(payload.periodQty, periods.length) || periods.length;

  const companyCode = pickString(payload.company_code, payload.orgCode);
  const companyName = resolveCompanyName(
    companyCode,
    pickString(payload.companyName, payload.company_name),
  );
  const divisionCode = pickString(payload.majorCode);
  const divisionName = pickString(
    payload.orgUnitName,
    payload.divisionName,
    payload.majorName,
  );
  const departmentCode = pickString(payload.orgUnitCode);
  const departmentName = pickString(payload.departName, payload.departmentName);
  const agencyCode = pickString(payload.agencyId);
  const agencyName = pickString(payload.agencyName);
  const createdDateLabel = formatThaiDate(
    pickString(
      payload.create_date,
      payload.created_at,
      payload.createdAt,
      payload.createDate,
      payload.po_date,
      payload.poDate,
    ),
    true,
  );
  const requestDateLabel = formatThaiDate(
    pickString(payload.requestDate, payload.request_date),
    false,
  );

  return {
    companyName,
    companyCode,
    divisionName,
    divisionCode,
    departmentName,
    departmentCode,
    agencyName,
    agencyCode,
    createdDateLabel,
    requestDateLabel,
    items,
    remark: pickString(payload.remark_po),
    filePdf: pickString(payload.file_pdf, payload.filePdf, rawResponse?.file_pdf),
    paymentMethodLabel: paymentInfo.paymentMethodLabel,
    isBillPayment: paymentInfo.isBillPayment,
    bankName: paymentInfo.bankName,
    bankBranch: paymentInfo.bankBranch,
    bankAccountNo: paymentInfo.bankAccountNo,
    billComCode: paymentInfo.billComCode,
    billRef1: paymentInfo.billRef1,
    billRef2: paymentInfo.billRef2,
    billRef3: paymentInfo.billRef3,
    isPayInAdvance,
    payInAdvancePercent,
    payInAdvanceBaht,
    isPeriod,
    periodQty,
    periods,
    noApproveCount,
    noApproveAmount,
    needApproveCount,
    needApproveAmount,
    totalAmount,
    vatAmount,
    netAmount,
  };
}

export default function PoRequestDetailCard({ poNumberTemp }: PoRequestDetailCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawData, setRawData] = useState<any>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  const fetchPoRequest = useCallback(async () => {
    if (!poNumberTemp || !poNumberTemp.trim()) return;
    setLoading(true);
    setError(null);
    const res = await getPoRequestByTempNumber(poNumberTemp.trim());
    setLoading(false);

    if (!res?.status) {
      setError(res?.message || 'ไม่สามารถโหลดข้อมูลใบขอซื้อ (PO Request) ได้');
      setRawData(null);
      return;
    }

    setRawData(res);
  }, [poNumberTemp]);

  useEffect(() => {
    fetchPoRequest();
  }, [fetchPoRequest]);

  const normalized = useMemo(() => normalizePoResponse(rawData), [rawData]);

  if (!poNumberTemp || !poNumberTemp.trim()) {
    return null;
  }

  return (
    <section className="mt-0" aria-label="รายละเอียดใบขอซื้อ (PO Request)">
      {loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="bg-white px-4 py-3">
                <div className="h-3 w-20 animate-pulse rounded bg-gray-200" />
                <div className="mt-2 h-4 w-36 animate-pulse rounded bg-gray-100" />
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="h-9 w-full animate-pulse rounded-lg bg-gray-900/10" />
            <div className="mt-3 space-y-2.5">
              <div className="h-14 w-full animate-pulse rounded-lg bg-gray-100" />
              <div className="h-14 w-full animate-pulse rounded-lg bg-gray-100" />
            </div>
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <div>
              <p className="font-semibold">ไม่สามารถดึงข้อมูลใบขอซื้อ ({poNumberTemp})</p>
              <p className="mt-0.5 text-xs text-red-600">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchPoRequest}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 sm:self-auto"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
              <path d="M16 16h5v5" />
            </svg>
            ลองใหม่
          </button>
        </div>
      )}

      {!loading && !error && normalized && (
        <div className="space-y-4">
          {/* ข้อมูลหัวเอกสาร PO Request */}
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 shadow-xs sm:grid-cols-2 lg:grid-cols-3">
            {/* 1. ชื่อบริษัท */}
            <div className="bg-white px-4 py-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-[#1b497d]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                  <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
                  <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
                  <path d="M10 6h4" />
                  <path d="M10 10h4" />
                  <path d="M10 14h4" />
                  <path d="M10 18h4" />
                </svg>
                <span>ชื่อบริษัท</span>
              </dt>
              <dd className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-sm leading-5">
                {normalized.companyName ? (
                  <>
                    <span className="font-semibold text-gray-900">
                      {normalized.companyName}
                    </span>
                    {normalized.companyCode &&
                      normalized.companyCode !== normalized.companyName && (
                        <span className="text-xs font-medium text-gray-400 tabular-nums">
                          ({normalized.companyCode})
                        </span>
                      )}
                  </>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </dd>
            </div>

            {/* 2. วันที่ทำรายการ */}
            <div className="bg-white px-4 py-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-[#1b497d]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                  <path d="M12 14v3l2 1" />
                </svg>
                <span>วันที่ทำรายการ</span>
              </dt>
              <dd className="mt-1 text-sm leading-5 tabular-nums">
                {normalized.createdDateLabel ? (
                  <span className="font-semibold text-gray-900">
                    {normalized.createdDateLabel}
                  </span>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </dd>
            </div>

            {/* 3. วันที่ต้องการสินค้า */}
            <div className="bg-white px-4 py-3 sm:col-span-2 lg:col-span-1">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-[#1b497d]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                  <path d="m9 16 2 2 4-4" />
                </svg>
                <span>วันที่ต้องการสินค้า</span>
              </dt>
              <dd className="mt-1 text-sm leading-5 tabular-nums">
                {normalized.requestDateLabel ? (
                  <span className="font-semibold text-[#1b497d]">
                    {normalized.requestDateLabel}
                  </span>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </dd>
            </div>

            {/* 4. ฝ่าย */}
            <div className="bg-white px-4 py-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-[#1b497d]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m12 2 9 4.5-9 4.5L3 6.5 12 2Z" />
                  <path d="m3 12 9 4.5 9-4.5" />
                  <path d="m3 17.5 9 4.5 9-4.5" />
                </svg>
                <span>ฝ่าย</span>
              </dt>
              <dd className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-sm leading-5">
                {normalized.divisionName || normalized.divisionCode ? (
                  <>
                    <span className="font-semibold text-gray-900">
                      {normalized.divisionName || normalized.divisionCode}
                    </span>
                    {normalized.divisionName && normalized.divisionCode && (
                      <span className="text-xs font-medium text-gray-400 tabular-nums">
                        ({normalized.divisionCode})
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </dd>
            </div>

            {/* 5. แผนก */}
            <div className="bg-white px-4 py-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-[#1b497d]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>แผนก</span>
              </dt>
              <dd className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-sm leading-5">
                {normalized.departmentName || normalized.departmentCode ? (
                  <>
                    <span className="font-semibold text-gray-900">
                      {normalized.departmentName || normalized.departmentCode}
                    </span>
                    {normalized.departmentName && normalized.departmentCode && (
                      <span className="text-xs font-medium text-gray-400 tabular-nums">
                        ({normalized.departmentCode})
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </dd>
            </div>

            {/* 6. หน่วยงานที่ขอซื้อ */}
            <div className="bg-white px-4 py-3 sm:col-span-2 lg:col-span-1">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-[#1b497d]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>หน่วยงานที่ขอซื้อ</span>
              </dt>
              <dd className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-sm leading-5">
                {normalized.agencyName || normalized.agencyCode ? (
                  <>
                    <span className="font-semibold text-gray-900">
                      {normalized.agencyName || normalized.agencyCode}
                    </span>
                    {normalized.agencyName && normalized.agencyCode && (
                      <span className="text-xs font-medium text-gray-400 tabular-nums">
                        ({normalized.agencyCode})
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </dd>
            </div>
          </dl>

          {/* ตารางรายการสินค้า PO */}
          <div className="notFixedColumn overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-black text-white">
                    <th className="w-12 border-r border-white/15 px-3 py-3 text-center font-semibold">
                      ลำดับ
                    </th>
                    <th className="w-28 border-r border-white/15 px-3 py-3 text-center font-semibold">
                      เลขที่ PO
                    </th>
                    <th className="min-w-[230px] border-r border-white/15 px-3 py-3 font-semibold">
                      รายการสินค้า
                    </th>
                    <th className="min-w-[130px] border-r border-white/15 px-3 py-3 font-semibold">
                      ผู้ขาย
                    </th>
                    <th className="min-w-[100px] border-r border-white/15 px-3 py-3 font-semibold">
                      ประเภท
                    </th>
                    <th className="w-20 border-r border-white/15 px-3 py-3 text-right font-semibold">
                      จำนวน
                    </th>
                    <th className="w-24 border-r border-white/15 px-3 py-3 text-center font-semibold">
                      หน่วย
                    </th>
                    <th className="w-24 border-r border-white/15 px-3 py-3 text-right font-semibold">
                      ราคา/หน่วย
                    </th>
                    <th className="w-24 border-r border-white/15 px-3 py-3 text-right font-semibold">
                      ราคารวม
                    </th>
                    <th className="min-w-[115px] border-r border-white/15 px-3 py-3 font-semibold">
                      Class
                    </th>
                    <th
                      className="min-w-[160px] border-r border-white/15 px-3 py-3 font-semibold forceLastThBg !bg-black"
                      style={{ ["--force-bg" as any]: "#000000" }}
                    >
                      คลังสินค้า
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {normalized.items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-8 text-center text-sm text-gray-500"
                      >
                        ไม่พบรายการสินค้าในใบขอซื้อ {poNumberTemp}
                      </td>
                    </tr>
                  ) : (
                    normalized.items.map((item, idx) => (
                      <tr
                        key={item.key}
                        className="align-top transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-3 py-3.5 text-center font-medium text-gray-700 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span className="inline-block whitespace-nowrap rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600 tabular-nums">
                            {item.poNumber}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="space-y-1">
                            <p className="font-semibold text-gray-900">
                              {item.partNum}
                            </p>
                            {item.partDescription && (
                              <p className="text-gray-500">{item.partDescription}</p>
                            )}
                            {item.equipmentLabel && (
                              <p className="text-[11px] text-gray-500">
                                อุปกรณ์: {item.equipmentLabel}
                              </p>
                            )}
                            <p className="text-[11px] text-gray-600">
                              <span className="font-medium text-amber-600">
                                หมายเหตุ:{' '}
                              </span>
                              {item.itemRemark || '-'}
                            </p>
                            {item.approveReason && (
                              <div className="pt-0.5">
                                <span className="inline-block rounded-md border border-red-100 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-600">
                                  เหตุผลขออนุมัติ: {item.approveReason}
                                </span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3.5 font-medium text-gray-800">
                          {item.vendorName}
                        </td>
                        <td className="px-3 py-3.5 text-gray-700">
                          <div>{item.itemType}</div>
                          {item.stockTag && (
                            <span
                              className={`mt-1 inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                item.stockTag.isStock
                                  ? 'border-green-200 bg-green-50 text-green-700'
                                  : 'border-orange-200 bg-orange-50 text-orange-700'
                              }`}
                            >
                              {item.stockTag.label}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold text-gray-900 tabular-nums">
                          {formatQty(item.qty)}
                        </td>
                        <td className="px-3 py-3.5 text-center font-medium text-sky-600">
                          {item.unit}
                        </td>
                        <td className="px-3 py-3.5 text-right text-gray-800 tabular-nums">
                          {formatMoney(item.unitPrice)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold text-blue-600 tabular-nums">
                          {formatMoney(item.lineTotal)}
                        </td>
                        <td className="px-3 py-3.5 text-gray-700">
                          {item.poClass}
                        </td>
                        <td className="px-3 py-3.5 text-gray-700">
                          คลังหลัก: {item.warehouseLabel}
                          <br />
                          คลังย่อย: {item.subWarehouseLabel}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* สรุปหมายเหตุ การชำระเงิน และยอดรวม */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* ซ้าย: หมายเหตุ + วิธีการชำระ */}
            <div className="flex flex-col gap-4 lg:col-span-7">
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-gray-900">หมายเหตุ</h3>
                  {normalized.filePdf && (
                    <button
                      type="button"
                      onClick={() => setIsPdfModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 cursor-pointer"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                        <polyline points="10 9 9 9 8 9" />
                      </svg>
                      <span>ดูไฟล์ใบเสนอราคา (.pdf)</span>
                    </button>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-gray-500">
                  {normalized.remark || 'ไม่มีหมายเหตุ'}
                </p>
              </div>

              {(normalized.isPayInAdvance || normalized.isPeriod) && (
                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <svg
                      className="h-4 w-4 text-[#1b497d]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </svg>
                    <span>กำหนดงวดชำระเงิน</span>
                  </div>

                  <div className="mt-3 space-y-3 text-xs">
                    {/* จ่ายล่วงหน้า */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                      <span className="font-medium text-gray-600">จ่ายล่วงหน้า</span>
                      {normalized.isPayInAdvance ? (
                        <div className="flex items-center gap-2 font-semibold text-gray-900 tabular-nums">
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-blue-700">
                            {normalized.payInAdvancePercent}%
                          </span>
                          <span>{formatMoney(normalized.payInAdvanceBaht)} บาท</span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-500">
                          ไม่ได้เลือก
                        </span>
                      )}
                    </div>

                    {/* แบ่งชำระเป็นงวด */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-gray-600">แบ่งชำระเป็นงวด</span>
                        {normalized.isPeriod ? (
                          <span className="font-semibold text-gray-900">
                            จำนวนงวด: {normalized.periodQty} งวด
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-500">
                            ไม่ได้เลือก
                          </span>
                        )}
                      </div>

                      {normalized.isPeriod && normalized.periods.length > 0 && (
                        <div className="mt-2.5 space-y-1.5">
                          {normalized.periods.map((period, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between rounded-lg border border-gray-100 bg-slate-50/80 px-3 py-2"
                            >
                              <span className="font-medium text-gray-700">
                                งวดที่ {idx + 1}
                              </span>
                              <div className="flex items-center gap-3 font-semibold text-gray-900 tabular-nums">
                                <span className="text-blue-700">{period.percent}%</span>
                                <span>{formatMoney(period.amount)} บาท</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <svg
                    className="h-4 w-4 text-[#1b497d]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="3" y1="22" x2="21" y2="22" />
                    <line x1="6" y1="18" x2="6" y2="11" />
                    <line x1="10" y1="18" x2="10" y2="11" />
                    <line x1="14" y1="18" x2="14" y2="11" />
                    <line x1="18" y1="18" x2="18" y2="11" />
                    <polygon points="12 2 20 7 4 7" />
                  </svg>
                  <span>วิธีการชำระ: {normalized.paymentMethodLabel}</span>
                </div>
                {normalized.isBillPayment ? (
                  <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                    <div className="text-gray-500">
                      Com Code:{' '}
                      <span className="font-semibold text-gray-900 tabular-nums">
                        {normalized.billComCode || '-'}
                      </span>
                    </div>
                    <div className="text-gray-500">
                      Ref 1:{' '}
                      <span className="font-semibold text-gray-900 tabular-nums">
                        {normalized.billRef1 || '-'}
                      </span>
                    </div>
                    <div className="text-gray-500">
                      Ref 2:{' '}
                      <span className="font-semibold text-gray-900 tabular-nums">
                        {normalized.billRef2 || '-'}
                      </span>
                    </div>
                    <div className="text-gray-500">
                      Ref 3:{' '}
                      <span className="font-semibold text-gray-900 tabular-nums">
                        {normalized.billRef3 || '-'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                    <div className="text-gray-500">
                      ธนาคาร:{' '}
                      <span className="font-semibold text-gray-900">
                        {normalized.bankName || '-'}
                      </span>
                    </div>
                    <div className="text-gray-500">
                      เลขที่บัญชี:{' '}
                      <span className="font-semibold text-gray-900 tabular-nums">
                        {normalized.bankAccountNo || '-'}
                      </span>
                    </div>
                    <div className="text-gray-500 sm:col-span-2">
                      สาขา:{' '}
                      <span className="font-semibold text-gray-900">
                        {normalized.bankBranch || '-'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ขวา: สรุปยอด */}
            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-xl border border-sky-100 bg-gradient-to-b from-white to-sky-50/70 p-4 shadow-xs">
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">ราคาสินค้ารวม</span>
                    <span className="font-medium text-gray-900 tabular-nums">
                      {formatMoney(normalized.totalAmount)} บาท
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">ภาษีมูลค่าเพิ่ม</span>
                    <span className="font-medium text-gray-900 tabular-nums">
                      {formatMoney(normalized.vatAmount)} บาท
                    </span>
                  </div>
                </div>

                <div className="my-2 border-t border-gray-200/80" />

                <div className="mt-2 flex items-center justify-between rounded-xl bg-[#1b497d] px-4 py-3 text-white">
                  <span className="text-sm font-semibold">ยอดรวมสุทธิ</span>
                  <span className="text-lg font-bold tabular-nums">
                    {formatMoney(normalized.netAmount)} บาท
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isPdfModalOpen && normalized?.filePdf && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setIsPdfModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="ตัวอย่างไฟล์ใบเสนอราคา PDF"
        >
          <div
            className="flex w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <svg
                  className="h-5 w-5 shrink-0 text-blue-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                <h3 className="truncate text-sm font-semibold text-gray-900">
                  ใบเสนอราคา: {normalized.filePdf}
                </h3>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={getPoQuotationFileUrl(normalized.filePdf)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  <span>เปิดในแท็บใหม่</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsPdfModalOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
                  aria-label="ปิดหน้าต่าง"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="bg-gray-100 p-3">
              <iframe
                src={getPoQuotationFileUrl(normalized.filePdf)}
                className="h-[75vh] w-full rounded-lg border border-gray-200 bg-white"
                title="PDF Preview"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
