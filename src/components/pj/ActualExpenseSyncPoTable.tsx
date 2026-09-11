'use client';

import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import callApi, { API_BASE_URL } from '@/services/api';
import { formatDateTimeThai, formatDateThai } from '@/utils/dateTimeFormatUtils';

export interface SyncPoProduct {
  partNum: string | number;
  partDescription: string;
  orderQty: number;
  pricePerUnit: number;
  unit: string;
  amount: number;
  vat: number;
  remark: string;
  poRef?: string;
  poStatus?: string;
  so_legalnumber?: string;
  so_invoicedate?: string;
}

export interface SyncPoCategory {
  mainCate_name: string;
  mainCate_id: number;
  total_quantity: number;
  total_amount: number;
  products: SyncPoProduct[];
}

export interface SyncPoResponseLike {
  message?: string;
  data?: unknown;
}

function normalizeSyncPoCategories(payload: unknown): SyncPoCategory[] {
  // callApi() returns response.data already; API shapes we've seen vary.
  // Support:
  // - [ {mainCate_name,...} ]
  // - { data: [ ... ] }
  // - { data: { data: [ ... ] } }
  // - { data: { data: { data: [ ... ] } } }
  const tryGet = (v: any): any => v;

  const v = tryGet(payload) as any;
  const candidates: unknown[] = [
    v,
    v?.data,
    v?.data?.data,
    v?.data?.data?.data,
  ];

  for (const c of candidates) {
    if (Array.isArray(c)) return c as SyncPoCategory[];
  }
  return [];
}

export default function ActualExpenseSyncPoTable(props: {
  serviceReqId: string;
  isViewMode?: boolean;
  enabled?: boolean;
  /** Optional: if you already fetched elsewhere, pass data to avoid refetch */
  data?: SyncPoCategory[];
  className?: string;
}) {
  const { serviceReqId, enabled = true, isViewMode = true, data, className } = props;

  const [syncPoData, setSyncPoData] = useState<SyncPoCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (Array.isArray(data)) {
      setSyncPoData(data);
    }
  }, [data]);

  useEffect(() => {
    if (!enabled) return;
    if (Array.isArray(data)) return; // parent provided
    if (!serviceReqId || serviceReqId === 'new' || serviceReqId === 'view') return;

    const fetchSyncPoData = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await callApi<SyncPoResponseLike | SyncPoCategory[]>(
          `${API_BASE_URL}v1/maintenance-plan/get-sync-po-data`,
          'POST',
          { serviceReq_id: serviceReqId },
        );

        const normalized = normalizeSyncPoCategories(res);
        setSyncPoData(normalized);
      } catch (err: any) {
        console.error('Error fetching sync PO data:', err);
        setSyncPoData([]);
        setLoadError(err?.message || 'เกิดข้อผิดพลาดในการดึงข้อมูล');
      } finally {
        setLoading(false);
      }
    };

    fetchSyncPoData();
  }, [enabled, data, serviceReqId]);

  const totalColumns = 12;

  // คำนวณยอดรวมต่างๆ
  const totals = useMemo(() => {
    let materialAmount = 0;
    let materialWithVat = 0;
    let laborAmount = 0;
    let laborWithVat = 0;

    if (Array.isArray(syncPoData)) {
      syncPoData.forEach((category) => {
        const products = category?.products ?? [];

        const mProducts = products.filter(
          (p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง',
        );
        mProducts.forEach((p) => {
          materialAmount += (Number(p.amount) || 0);
          materialWithVat += (Number(p.amount) || 0) + (Number(p.vat) || 0);
        });

        const lProducts = products.filter(
          (p: SyncPoProduct) => p.partNum === 9999999 || p.partDescription === 'ค่าแรง',
        );
        lProducts.forEach((p) => {
          laborAmount += (Number(p.amount) || 0);
          laborWithVat += (Number(p.amount) || 0) + (Number(p.vat) || 0);
        });
      });
    }

    return {
      materialAmount,
      materialWithVat,
      laborAmount,
      laborWithVat,
      grandTotalAll: materialWithVat + laborWithVat,
    };
  }, [syncPoData]);

  const { materialAmount, materialWithVat, laborAmount, laborWithVat, grandTotalAll } = totals;

  return (
    <div className={className || ''}>
      <table className="min-w-full border-collapse border border-gray-300 text-xs">
        <thead className="bg-red-100">
          <tr>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-12">
              No.
            </th>
            <th
              rowSpan={3}
              className="border border-gray-300 px-2 py-2 text-center min-w-[200px]"
            >
              รายการ
            </th>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-20">
              ปริมาณ
            </th>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-16">
              หน่วย
            </th>
            <th colSpan={8} className="border border-gray-300 px-2 py-2 text-center !bg-yellow-100">
              B: ค่าใช้จ่ายจริง
            </th>
          </tr>
          <tr>
            <th colSpan={3} className="border border-gray-300 px-2 py-1 text-center bg-orange-100">ค่าวัสดุ</th>
            <th colSpan={3} className="border border-gray-300 px-2 py-1 text-center">
              ราคาค่าแรง
            </th>
            <th rowSpan={2} className="border border-gray-300 px-2 py-1 text-center !bg-gray-100">
              ผลรวมทั้งสิ้น
            </th>
            <th rowSpan={2} className="border border-gray-300 px-2 py-2 text-center w-24 !bg-gray-100">คำอธิบาย</th>
          </tr>
          <tr className="bg-gray-50 text-[10px]">
            <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">ราคา/หน่วย</th>
            <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าวัสดุ</th>
            <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าวัสดุ+vat</th>
            <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">ราคา/หน่วย</th>
            <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าแรง</th>
            <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าแรง+vat</th>
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td
                colSpan={totalColumns}
                className="border border-gray-300 px-4 py-8 text-center text-gray-500"
              >
                กำลังโหลดข้อมูล...
              </td>
            </tr>
          ) : syncPoData.length === 0 ? (
            <tr>
              <td
                colSpan={totalColumns}
                className="border border-gray-300 px-4 py-8 text-center text-gray-500"
              >
                {loadError ? 'ไม่สามารถดึงข้อมูลได้' : 'ไม่มีข้อมูลแสดง'}
              </td>
            </tr>
          ) : (
            <>
              {syncPoData.map((category, categoryIndex) => {
                const products = category?.products ?? [];
                const materialProducts = products.filter(
                  (p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง',
                );
                const laborProducts = products.filter(
                  (p: SyncPoProduct) => p.partNum === 9999999 || p.partDescription === 'ค่าแรง',
                );

                // คำนวณยอดรวมวัสดุ (แยกก่อน VAT และรวม VAT)
                const totalMaterialAmount = materialProducts.reduce(
                  (sum: number, p: SyncPoProduct) => sum + (Number(p.amount) || 0),
                  0,
                );
                const totalMaterialWithVat = materialProducts.reduce(
                  (sum: number, p: SyncPoProduct) => sum + (Number(p.amount) || 0) + (Number(p.vat) || 0),
                  0,
                );

                // คำนวณยอดรวมค่าแรง (แยกก่อน VAT และรวม VAT)
                const totalLaborAmount = laborProducts.reduce(
                  (sum: number, p: SyncPoProduct) => sum + (Number(p.amount) || 0),
                  0,
                );
                const totalLaborWithVat = laborProducts.reduce(
                  (sum: number, p: SyncPoProduct) => sum + (Number(p.amount) || 0) + (Number(p.vat) || 0),
                  0,
                );
                const grandTotal = totalMaterialWithVat + totalLaborWithVat;
                const validCategoryIndex = syncPoData
                  .slice(0, categoryIndex)
                  .filter((cat) => cat.mainCate_id != 0).length;

                return (
                  <React.Fragment key={`sync-po-category-${category.mainCate_id}-${categoryIndex}`}>
                    {/* Category row */}
                    {category.mainCate_id != 0 ? (
                      <tr className="bg-gray-50 font-bold">
                        <td className="border border-gray-300 px-2 py-2 text-center">
                          {validCategoryIndex + 1}
                        </td>
                        <td className="border border-gray-300 px-2 py-2">{category.mainCate_name}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {Number(category.total_quantity) > 0
                            ? Number(category.total_quantity).toFixed(2)
                            : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                        {/* Material */}
                        <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {totalMaterialAmount > 0
                            ? totalMaterialAmount.toLocaleString('th-TH', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                            : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {totalMaterialWithVat > 0
                            ? totalMaterialWithVat.toLocaleString('th-TH', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                            : ''}
                        </td>
                        {/* Labor */}
                        <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {totalLaborAmount > 0
                            ? totalLaborAmount.toLocaleString('th-TH', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                            : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {totalLaborWithVat > 0
                            ? totalLaborWithVat.toLocaleString('th-TH', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                            : ''}
                        </td>
                        {/* Total */}
                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-50 font-semibold">
                          {grandTotal > 0
                            ? grandTotal.toLocaleString('th-TH', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                            : ''}
                        </td>
                        {/* คำอธิบาย */}
                        <td className="border border-gray-300 px-2 py-1 text-left"></td>
                      </tr>
                    ) : null}

                    {/* Material products */}
                    {materialProducts.map((product: SyncPoProduct, productIndex: number) => {
                      const productAmount =
                        (Number(product.amount) ||
                          (Number(product.pricePerUnit) || 0) * (Number(product.orderQty) || 0));
                      const productTotal = productAmount + (Number(product.vat) || 0);

                      return (
                        <tr
                          key={`sync-po-product-${product.poRef ?? 'po'}-${productIndex}`}
                          className="text-[#777]"
                        >
                          <td className="border border-gray-300 px-2 py-1"></td>
                          <td className="border border-gray-300 px-2 py-1 pl-6">
                            <div className="flex flex-col">
                              <span>- {product.partDescription}</span>

                              {product.partNum &&
                                String(product.partNum).trim() !== '' &&
                                Number(product.partNum) !== 9999999 &&
                                Number(product.partNum) !== 0 ? (
                                <div className="text-orange-500 text-[10px] leading-tight ml-3 mt-1">
                                  ({product.partNum})
                                </div>
                              ) : null}

                              {product.so_legalnumber && (
                                <div className="text-blue-600 text-[10px] leading-tight ml-3 mt-1">
                                  เลขที่ใบกำกับภาษี : {product.so_legalnumber}
                                  <br />
                                  วันที่ : {product.so_invoicedate ? formatDateThai(product.so_invoicedate) : "-"}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {Number(product.orderQty) > 0 ? Number(product.orderQty).toFixed(2) : ''}
                          </td>
                          <td className="border border-gray-300 px-2 py-1 text-center">
                            {product.unit || '-'}
                          </td>
                          {/* Material */}
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {Number(product.pricePerUnit) > 0
                              ? Number(product.pricePerUnit).toLocaleString('th-TH', {
                                minimumFractionDigits: 2,
                              })
                              : ''}
                          </td>
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productAmount > 0
                              ? productAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productTotal > 0
                              ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          {/* Labor */}
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          {/* Total */}
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productTotal > 0
                              ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          {/* คำอธิบาย */}
                          <td className="border border-gray-300 px-2 py-1 text-left">
                            <div className="flex flex-col">
                              {product.poRef && <span>{product.poRef}</span>}
                              {product.poStatus && (
                                <span className="text-orange-500 text-[10px] leading-tight">{product.poStatus}</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {/* Labor products */}
                    {laborProducts.map((product: SyncPoProduct, productIndex: number) => {
                      const productAmount =
                        (Number(product.amount) ||
                          (Number(product.pricePerUnit) || 0) * (Number(product.orderQty) || 0));
                      const productTotal = productAmount + (Number(product.vat) || 0);

                      return (
                        <tr
                          key={`sync-po-labor-${product.poRef ?? 'po'}-${productIndex}`}
                          className="text-[#777]"
                        >
                          <td className="border border-gray-300 px-2 py-1"></td>
                          <td className="border border-gray-300 px-2 py-1 pl-6">
                            - {product.partDescription || 'ค่าแรง'}
                          </td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-center">-</td>
                          {/* Material */}
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          {/* Labor */}
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {Number(product.pricePerUnit) > 0
                              ? Number(product.pricePerUnit).toLocaleString('th-TH', {
                                minimumFractionDigits: 2,
                              })
                              : ''}
                          </td>
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productAmount > 0
                              ? productAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productTotal > 0
                              ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          {/* Total */}
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productTotal > 0
                              ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          {/* คำอธิบาย */}
                          <td className="border border-gray-300 px-2 py-1 text-left">
                            <div className="flex flex-col">
                              {product.poRef && <span>{product.poRef}</span>}
                              {product.poStatus && (
                                <span className="text-orange-500 text-[10px] leading-tight">{product.poStatus}</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}

              {/* Grand total */}
              <tr className="font-semibold bg-gray-100">
                <td colSpan={4} className="border border-gray-300 px-2 py-2">
                  <span className="block text-right">รวม</span>
                </td>
                {/* Material */}
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                <td className="border border-gray-300 px-2 py-2 text-right">
                  {materialAmount > 0
                    ? materialAmount.toLocaleString('th-TH', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                    : ''}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-right">
                  {materialWithVat > 0
                    ? materialWithVat.toLocaleString('th-TH', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                    : ''}
                </td>
                {/* Labor */}
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                <td className="border border-gray-300 px-2 py-2 text-right">
                  {laborAmount > 0
                    ? laborAmount.toLocaleString('th-TH', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                    : ''}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-right">
                  {laborWithVat > 0
                    ? laborWithVat.toLocaleString('th-TH', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                    : ''}
                </td>
                {/* Total */}
                <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100 font-bold">
                  {grandTotalAll.toLocaleString('th-TH', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                {/* คำอธิบาย */}
                <td className="border border-gray-300 px-2 py-2 text-left"></td>
              </tr>
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}

