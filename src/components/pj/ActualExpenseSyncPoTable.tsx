'use client';

import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import callApi, { API_BASE_URL } from '@/services/api';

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

    const syncPo = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await callApi<SyncPoResponseLike | SyncPoCategory[]>(
          `${API_BASE_URL}v1/maintenance-plan/sync-po`,
          'POST',
          { serviceReq_id: serviceReqId },
        );

        const normalized = normalizeSyncPoCategories(res);
        setSyncPoData(normalized);
      } catch (err: any) {
        console.error('Error syncing PO:', err);
        setSyncPoData([]);
        setLoadError(err?.message || 'เกิดข้อผิดพลาดในการดึงข้อมูล');
      } finally {
        setLoading(false);
      }
    };

    syncPo();
  }, [enabled, data, serviceReqId]);

  const totalColumns = isViewMode ? 13 : 14;

  const grandTotalAll = useMemo(() => {
    if (!Array.isArray(syncPoData)) return 0;
    return syncPoData.reduce((sum, category) => {
      const materialProducts = (category?.products ?? []).filter(
        (p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง',
      );
      const laborProducts = (category?.products ?? []).filter(
        (p: SyncPoProduct) => p.partNum === 9999999 || p.partDescription === 'ค่าแรง',
      );
      const totalMaterial = materialProducts.reduce(
        (s: number, p: SyncPoProduct) => s + (Number(p.amount) || 0),
        0,
      );
      const totalLabor = laborProducts.reduce(
        (s: number, p: SyncPoProduct) => s + (Number(p.amount) || 0),
        0,
      );
      return sum + totalMaterial + totalLabor;
    }, 0);
  }, [syncPoData]);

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
            <th
              colSpan={2}
              rowSpan={3}
              className="border border-gray-300 px-2 py-2 text-center bg-orange-100"
            >
              ค่าวัสดุ
            </th>
            <th colSpan={6} className="border border-gray-300 px-2 py-2 text-center bg-amber-100">
              B: ค่าใช้จ่ายจริง
            </th>
            <th
              rowSpan={4}
              colSpan={!isViewMode ? 2 : 1}
              className="border border-gray-300 px-2 py-2 text-center w-24 bg-yellow-100"
            >
              รวม
            </th>
          </tr>
          <tr>
            <th colSpan={6} className="border border-gray-300 px-2 py-2 text-center bg-amber-100">
              ค่าแรง / เครื่องจักร
            </th>
          </tr>
          <tr>
            <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center">
              ค่าแรงผู้รับเหมาภายใน (PTG)
            </th>
            <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center">
              ค่าแรงผู้รับเหมาภายนอก (Outsourcing)
            </th>
            <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center noBG_noShadow">
              ค่าจ้างเหมา(วัสดุ+ค่าแรง) (Outsourcing)
            </th>
          </tr>
          <tr className="bg-gray-50 text-[10px]">
            <th colSpan={4}></th>
            <th className="border border-gray-300 px-1 py-1 text-center">หน่วยละ</th>
            <th className="border border-gray-300 px-1 py-1 text-center">รวม</th>
            <th className="border border-gray-300 px-1 py-1 text-center">หน่วยละ</th>
            <th className="border border-gray-300 px-1 py-1 text-center">รวม</th>
            <th className="border border-gray-300 px-1 py-1 text-center">หน่วยละ</th>
            <th className="border border-gray-300 px-1 py-1 text-center">รวม</th>
            <th className="border border-gray-300 px-1 py-1 text-center">หน่วยละ</th>
            <th className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">รวม</th>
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
                {loadError ? `ไม่สามารถดึงข้อมูลได้: ${loadError}` : 'ไม่มีข้อมูลแสดง'}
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

                const totalMaterial = materialProducts.reduce(
                  (sum: number, p: SyncPoProduct) => sum + (Number(p.amount) || 0),
                  0,
                );
                const totalLabor = laborProducts.reduce(
                  (sum: number, p: SyncPoProduct) => sum + (Number(p.amount) || 0),
                  0,
                );
                const grandTotal = totalMaterial + totalLabor;

                return (
                  <React.Fragment key={`sync-po-category-${category.mainCate_id}-${categoryIndex}`}>
                    {/* Category row */}
                    <tr className="bg-gray-50 font-bold">
                      <td className="border border-gray-300 px-2 py-2 text-center">
                        {categoryIndex + 1}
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
                        {totalMaterial > 0
                          ? totalMaterial.toLocaleString('th-TH', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : ''}
                      </td>
                      {/* Labor (PTG) */}
                      <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                      <td className="border border-gray-300 px-2 py-2 text-right">
                        {totalLabor > 0
                          ? totalLabor.toLocaleString('th-TH', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : ''}
                      </td>
                      {/* Outsourcing */}
                      <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                      <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                      {/* Lump sum */}
                      <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                      <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                      {/* Total */}
                      <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-50 font-semibold">
                        {grandTotal > 0
                          ? grandTotal.toLocaleString('th-TH', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : ''}
                      </td>
                      {!isViewMode && <td className="px-2 py-2 text-right"></td>}
                    </tr>

                    {/* Material products */}
                    {materialProducts.map((product: SyncPoProduct, productIndex: number) => {
                      const productTotal =
                        Number(product.amount) ||
                        (Number(product.pricePerUnit) || 0) * (Number(product.orderQty) || 0);

                      return (
                        <tr
                          key={`sync-po-product-${product.poRef ?? 'po'}-${productIndex}`}
                          className="text-[#777]"
                        >
                          <td className="border border-gray-300 px-2 py-1"></td>
                          <td className="border border-gray-300 px-2 py-1 pl-6">
                            - {product.partDescription}
                            {product.partNum && product.partNum !== 9999999 && (
                              <div className="text-orange-500 text-xs ml-1.5">
                                ({product.partNum})
                              </div>
                            )}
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
                            {productTotal > 0
                              ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          {/* Labor (PTG) */}
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          {/* Outsourcing */}
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          {/* Lump sum */}
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          {/* Total */}
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productTotal > 0
                              ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          {!isViewMode && <td className="px-2 py-1 text-right"></td>}
                        </tr>
                      );
                    })}

                    {/* Labor products */}
                    {laborProducts.map((product: SyncPoProduct, productIndex: number) => {
                      const productTotal =
                        Number(product.amount) ||
                        (Number(product.pricePerUnit) || 0) * (Number(product.orderQty) || 0);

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
                          {/* Labor (PTG) */}
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {Number(product.pricePerUnit) > 0
                              ? Number(product.pricePerUnit).toLocaleString('th-TH', {
                                  minimumFractionDigits: 2,
                                })
                              : ''}
                          </td>
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productTotal > 0
                              ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          {/* Outsourcing */}
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          {/* Lump sum */}
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                          {/* Total */}
                          <td className="border border-gray-300 px-2 py-1 text-right">
                            {productTotal > 0
                              ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })
                              : ''}
                          </td>
                          {!isViewMode && <td className="px-2 py-1 text-right"></td>}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}

              {/* Grand total */}
              <tr className="font-semibold bg-gray-100">
                <td colSpan={4} className="border border-gray-300 px-2 py-2">
                  รวม
                </td>
                {/* Material */}
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                {/* Labor */}
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                {/* Outsourcing */}
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                {/* Lump sum */}
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                {/* Total */}
                <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100 font-bold">
                  {grandTotalAll.toLocaleString('th-TH', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                {!isViewMode && <td className="px-2 py-2 text-right"></td>}
              </tr>
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}

