'use client';

import React from 'react';

export interface PaymentInstallment {
  period: number;
  percentage: number;
  amount: number;
  condition: string;
}

export interface SupplierPaymentTerm {
  supplierId: string;
  supplierName: string;
  totalLabor: number;
  orderedLabor: number;
  remainingLabor: number;
  installmentCount: number;
  installments: PaymentInstallment[];
}

export type PaymentTermsMap = Record<string, SupplierPaymentTerm>;

export type PaymentInstallmentMode = 'view' | 'edit';

const amountFieldKey = (supplierId: string, index: number) => `${supplierId}:${index}`;

/** แสดงจำนวนเงินมีตัวคั่นหลักพัน (สอดคล้องกับ "ค่าแรงรวม" ใน section เดียวกัน) */
const formatAmountTh = (n: number): string => {
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/** ตัวเลขแบบไม่มี grouping ระหว่างแก้ไข */
const amountToPlainEditString = (n: number): string => {
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  });
};

const parseAmountInput = (raw: string): number => {
  const normalized = raw.replace(/,/g, '').replace(/\s/g, '').trim();
  if (normalized === '' || normalized === '.') return NaN;
  const v = parseFloat(normalized);
  return Number.isFinite(v) ? v : NaN;
};

interface PaymentInstallmentSectionProps {
  /** ข้อมูลงวดชำระของ supplier ทั้งหมด (key = supplierId) */
  paymentTerms: PaymentTermsMap;
  /** callback เมื่อมีการแก้ไข (จำเป็นเฉพาะโหมด edit) */
  onChange?: (next: PaymentTermsMap) => void;
  /** โหมดการแสดงผล: 'view' = อ่านอย่างเดียว, 'edit' = แก้ไขได้ */
  mode?: PaymentInstallmentMode;
  /** ซ่อน section ถ้าไม่มีข้อมูล (default = true) */
  hideWhenEmpty?: boolean;
  /** className เพิ่มเติมของกรอบนอก */
  className?: string;
  /** หัวข้อ section (default = "กำหนดแบ่งงวดชำระ") */
  title?: string;
}

/**
 * แสดง/แก้ไข งวดชำระค่าแรงของผู้รับเหมาแต่ละราย
 * - รองรับโหมด view (disabled inputs) และ edit
 * - บังคับรวม % ไม่เกิน 100 ต่อ supplier
 * - คำนวณจำนวนเงินอัตโนมัติจาก % * remainingLabor
 */
const PaymentInstallmentSection: React.FC<PaymentInstallmentSectionProps> = ({
  paymentTerms,
  onChange,
  mode = 'edit',
  hideWhenEmpty = true,
  className = '',
  title = 'กำหนดแบ่งงวดชำระ',
}) => {
  const isViewMode = mode === 'view';
  const [amountEdit, setAmountEdit] = React.useState<{ key: string; text: string } | null>(null);

  if (hideWhenEmpty && Object.keys(paymentTerms).length === 0) {
    return null;
  }

  const emitChange = (updater: (prev: PaymentTermsMap) => PaymentTermsMap) => {
    if (!onChange) return;
    onChange(updater(paymentTerms));
  };

  const clampNumber = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

  const handleInstallmentCountChange = (supId: string, count: number) => {
    emitChange((prev) => {
      const current = prev[supId];
      if (!current) return prev;
      const term: SupplierPaymentTerm = { ...current };
      const safeCount = Math.max(1, count);
      term.installmentCount = safeCount;
      const currentLen = term.installments.length;
      if (safeCount > currentLen) {
        const nextInstallments = [...term.installments];
        for (let i = currentLen; i < safeCount; i++) {
          nextInstallments.push({ period: i + 1, percentage: 0, amount: 0, condition: '' });
        }
        term.installments = nextInstallments;
      } else if (safeCount < currentLen) {
        term.installments = term.installments.slice(0, safeCount);
      }
      return { ...prev, [supId]: term };
    });
  };

  const handleInstallmentPercentChange = (supId: string, index: number, percent: number) => {
    emitChange((prev) => {
      const current = prev[supId];
      if (!current) return prev;
      const term: SupplierPaymentTerm = { ...current };
      const nextInstallments = term.installments.map((inst) => ({ ...inst }));

      const otherTotal = nextInstallments.reduce(
        (sum, inst, idx) => (idx === index ? sum : sum + (Number(inst.percentage) || 0)),
        0,
      );

      let validatedPercent = percent;
      if (otherTotal + validatedPercent > 100) {
        validatedPercent = 100 - otherTotal;
      }
      if (validatedPercent < 0) validatedPercent = 0;

      nextInstallments[index].percentage = validatedPercent;
      nextInstallments[index].amount = (term.remainingLabor * validatedPercent) / 100;

      term.installments = nextInstallments;
      return { ...prev, [supId]: term };
    });
  };

  const handleInstallmentAmountChange = (supId: string, index: number, amount: number) => {
    emitChange((prev) => {
      const current = prev[supId];
      if (!current) return prev;
      const term: SupplierPaymentTerm = { ...current };
      const nextInstallments = term.installments.map((inst) => ({ ...inst }));

      const otherTotalPercent = nextInstallments.reduce(
        (sum, inst, idx) => (idx === index ? sum : sum + (Number(inst.percentage) || 0)),
        0,
      );

      const remainingLabor = Number(term.remainingLabor) || 0;
      const maxPercentForThis = clampNumber(100 - otherTotalPercent, 0, 100);
      const maxAmountForThis = (remainingLabor * maxPercentForThis) / 100;

      const safeAmount = clampNumber(Number(amount) || 0, 0, maxAmountForThis);
      const nextPercent = remainingLabor > 0 ? (safeAmount / remainingLabor) * 100 : 0;

      nextInstallments[index].amount = safeAmount;
      nextInstallments[index].percentage = nextPercent;

      term.installments = nextInstallments;
      return { ...prev, [supId]: term };
    });
  };

  const handleInstallmentConditionChange = (supId: string, index: number, condition: string) => {
    emitChange((prev) => {
      const current = prev[supId];
      if (!current) return prev;
      const term: SupplierPaymentTerm = { ...current };
      const nextInstallments = [...term.installments];
      nextInstallments[index] = { ...nextInstallments[index], condition };
      term.installments = nextInstallments;
      return { ...prev, [supId]: term };
    });
  };

  const getDisplaySupplierName = (name: string) =>
    name?.includes(' | ') ? name.split(' | ')[1] : name;

  return (
    <div className={`rounded-md border p-4 mt-4 ${className}`}>
      <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">{title}</h2>
      <div className="space-y-4 mt-6">
        {Object.values(paymentTerms).map((term) => {
          const totalPercent = term.installments.reduce(
            (sum, i) => sum + (Number(i.percentage) || 0),
            0,
          );
          const isComplete = totalPercent === 100;

          return (
            <div
              key={term.supplierId}
              className="rounded-md border p-4 bg-white shadow-sm border-gray-300"
            >
              <div className="mb-4 pb-2 border-b">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-3">
                  <span className="font-bold text-red-600 text-lg">
                    {getDisplaySupplierName(term.supplierName)}
                  </span>
                  <span className="text-gray-600 font-medium">
                    ค่าแรงรวม{' '}
                    <span className="text-black font-bold">
                      {term.remainingLabor.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </span>{' '}
                    บาท
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-bold text-gray-700">แบ่งชำระ</label>
                  <div className="flex items-center gap-2 bg-gray-50 px-3 py-1 rounded border border-gray-200">
                    <input
                      type="number"
                      min="1"
                      value={term.installmentCount}
                      onChange={(e) =>
                        handleInstallmentCountChange(term.supplierId, parseInt(e.target.value) || 1)
                      }
                      onKeyDown={(e) =>
                        ['e', 'E', '+', '-', '.'].includes(e.key) && e.preventDefault()
                      }
                      className="w-14 border rounded px-1 py-0.5 text-center border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 font-bold bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
                      disabled={isViewMode}
                    />
                    <span className="text-sm font-bold text-gray-700">งวด</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {term.installments.map((inst, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-gray-50/30 p-2 rounded"
                  >
                    <div className="md:col-span-1 text-sm font-bold text-gray-600 text-center md:text-left whitespace-nowrap min-w-[84px]">
                      งวดที่ {idx + 1}
                    </div>

                    <div className="md:col-span-2 flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={
                          Number.isFinite(inst.percentage)
                            ? String(inst.percentage)
                            : ''
                        }
                        min="0"
                        max="100"
                        onChange={(e) =>
                          handleInstallmentPercentChange(
                            term.supplierId,
                            idx,
                            parseFloat(e.target.value) || 0,
                          )
                        }
                        onKeyDown={(e) =>
                          ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()
                        }
                        className="w-28 border rounded px-3 py-2 text-right border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 font-medium disabled:bg-gray-100 disabled:cursor-not-allowed"
                        placeholder="0"
                        disabled={isViewMode}
                      />
                      <span className="text-gray-500 font-bold">%</span>
                    </div>

                    <div className="md:col-span-3 flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={
                          isViewMode
                            ? formatAmountTh(inst.amount)
                            : amountEdit?.key === amountFieldKey(term.supplierId, idx)
                              ? amountEdit.text
                              : formatAmountTh(inst.amount)
                        }
                        min="0"
                        onFocus={() => {
                          if (isViewMode) return;
                          setAmountEdit({
                            key: amountFieldKey(term.supplierId, idx),
                            text: amountToPlainEditString(inst.amount),
                          });
                        }}
                        onBlur={() => setAmountEdit(null)}
                        onChange={(e) => {
                          if (isViewMode) return;
                          const nextText = e.target.value;
                          const key = amountFieldKey(term.supplierId, idx);
                          setAmountEdit({ key, text: nextText });
                          const normalized = nextText.replace(/,/g, '').replace(/\s/g, '').trim();
                          if (normalized === '') {
                            handleInstallmentAmountChange(term.supplierId, idx, 0);
                            return;
                          }
                          const parsed = parseAmountInput(nextText);
                          if (!Number.isNaN(parsed)) {
                            handleInstallmentAmountChange(term.supplierId, idx, parsed);
                          }
                        }}
                        onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                        className="w-full border rounded px-3 py-2 text-right border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 font-bold text-gray-700 disabled:bg-gray-100 disabled:cursor-not-allowed"
                        placeholder="0.00"
                        disabled={isViewMode}
                      />
                      <span className="text-gray-400 font-bold whitespace-nowrap">บาท</span>
                    </div>

                    <div className="md:col-span-6 flex items-center gap-2 group">
                      <span className="text-sm font-bold text-gray-600 whitespace-nowrap">
                        จ่ายเมื่อ
                      </span>
                      <input
                        type="text"
                        value={inst.condition}
                        onChange={(e) =>
                          handleInstallmentConditionChange(term.supplierId, idx, e.target.value)
                        }
                        className="w-full border rounded px-3 py-2 border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                        placeholder={`กรอกเงื่อนไขการจ่ายเงิน เช่น ส่งมอบงานงวดที่ ${idx + 1}`}
                        disabled={isViewMode}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t flex justify-end">
                <div
                  className={`px-3 py-1 rounded text-sm font-bold border ${
                    isComplete
                      ? 'bg-green-50 border-green-200 text-green-600'
                      : 'bg-orange-50 border-orange-200 text-orange-600'
                  }`}
                >
                  ยอดรวม: {totalPercent} / 100%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PaymentInstallmentSection;
