'use client';
import React from 'react';
import callApi from '@/services/api';

export type SyncPoProduct = {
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
  poId?: string;
  uuid?: string;
};

export type SyncPoL1Item = {
  cateL1_id: number;
  mainCate_id: number;
  mainCateL1_no: string;
  cateL1_name: string;
  products: SyncPoProduct[];
  total_quantity: number;
  total_amount: number;
};

export type SyncPoCategory = {
  mainCate_name: string;
  mainCate_id: number;
  total_quantity: number;
  total_amount: number;
  products?: SyncPoProduct[];
  l1_items?: SyncPoL1Item[];
};

export type ActualExpenseRowType = 'category' | 'l1' | 'material' | 'labor' | 'grandTotal';

export type ActualExpenseRenderCellArgs = {
  rowType: ActualExpenseRowType;
  category?: SyncPoCategory;
  l1Item?: SyncPoL1Item;
  product?: SyncPoProduct;
};

export type ActualExpenseTableProps = {
  // ส่ง data เข้ามาเอง (ถ้าส่งมา จะไม่ fetch)
  syncPoData?: SyncPoCategory[];
  // ให้ component ยิง API เอง
  serviceReqId?: string;
  apiPath?: string; // default: /v1/maintenance-plan/get-sync-po-data
  // render ช่องสุดท้าย (คำอธิบาย) ตาม row type
  renderLastCell?: (args: ActualExpenseRenderCellArgs) => React.ReactNode;
  // เลือกวิธีนับลำดับหมวดหลัก (No.)
  categoryIndexMode?: 'all' | 'nonZeroOnly';
};

function getCategoryProducts(category: SyncPoCategory): SyncPoProduct[] {
  if (category?.l1_items && category.l1_items.length > 0) {
    return category.l1_items.flatMap((l1) => l1.products || []);
  }
  return category.products ?? [];
}

function isMaterial(p: SyncPoProduct) {
  return p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง';
}

function isLabor(p: SyncPoProduct) {
  return p.partNum === 9999999 || p.partDescription === 'ค่าแรง';
}

function calcMaterialAmount(p: SyncPoProduct) {
  const qty = Number(p.orderQty ?? 0) || 0;
  const price = Number(p.pricePerUnit ?? 0) || 0;
  const amount = Number(p.amount ?? 0) || 0;
  return amount || qty * price;
}

function calcLaborAmount(p: SyncPoProduct) {
  const amount = Number(p.amount ?? 0) || 0;
  const price = Number(p.pricePerUnit ?? 0) || 0;
  return amount || price;
}

function defaultLastCell({ rowType, product }: ActualExpenseRenderCellArgs) {
  if (rowType !== 'material' && rowType !== 'labor') return null;
  if (!product) return null;
  return (
    <div className="flex flex-col">
      {product.poRef && <span>{product.poRef}</span>}
      {product.poStatus && (
        <span className="text-orange-500 text-[10px] leading-tight">{product.poStatus}</span>
      )}
    </div>
  );
}

export function ActualExpenseTable({
  syncPoData: syncPoDataProp,
  serviceReqId,
  apiPath = '/v1/maintenance-plan/get-sync-po-data',
  renderLastCell = defaultLastCell,
  categoryIndexMode = 'nonZeroOnly',
}: ActualExpenseTableProps) {
  const [syncPoData, setSyncPoData] = React.useState<SyncPoCategory[]>(syncPoDataProp ?? []);
  const [isLoading, setIsLoading] = React.useState(false);

  const fetchSyncPo = React.useCallback(async () => {
    if (!serviceReqId || serviceReqId === 'new' || serviceReqId === 'view') {
      setSyncPoData([]);
      return;
    }
    setIsLoading(true);
    try {
      const response: any = await callApi<any>(apiPath, 'POST', { serviceReq_id: serviceReqId });
      if (response?.data?.data && Array.isArray(response.data.data)) {
        setSyncPoData(response.data.data);
      } else if (response?.data && Array.isArray(response.data)) {
        setSyncPoData(response.data);
      } else if (Array.isArray(response)) {
        setSyncPoData(response);
      } else {
        setSyncPoData([]);
      }
    } catch {
      setSyncPoData([]);
    } finally {
      setIsLoading(false);
    }
  }, [apiPath, serviceReqId]);

  React.useEffect(() => {
    if (syncPoDataProp) {
      setSyncPoData(syncPoDataProp);
      return;
    }
    fetchSyncPo();
  }, [fetchSyncPo, syncPoDataProp]);

  return (
    <div className="mt-4 overflow-x-auto">
      {isLoading && (
        <div className="mb-2 text-sm text-gray-500">กำลังดึงข้อมูล...</div>
      )}
      <table className="min-w-full border-collapse border border-gray-300 text-xs mt-4">
        <thead className="bg-red-100">
          <tr>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-right w-12">No.</th>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center min-w-[200px]">รายการ</th>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-20">ปริมาณ</th>
            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-16">หน่วย</th>
            <th colSpan={8} className="border border-gray-300 px-2 py-2 text-center !bg-yellow-100">
              B: ค่าใช้จ่ายจริง
            </th>
          </tr>
          <tr>
            <th colSpan={3} className="border border-gray-300 px-2 py-1 text-center bg-orange-100">ค่าวัสดุ</th>
            <th colSpan={3} className="border border-gray-300 px-2 py-1 text-center">ราคาค่าแรง</th>
            <th rowSpan={2} className="border border-gray-300 px-2 py-1 text-center !bg-gray-100">ผลรวมทั้งสิ้น</th>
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
          {(!syncPoData || syncPoData.length === 0) ? (
            <tr>
              <td colSpan={12} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                ไม่มีข้อมูลแสดง
              </td>
            </tr>
          ) : (
            <>
              {syncPoData.map((category, categoryIndex) => {
                const hasL1 = category.l1_items && category.l1_items.length > 0;
                const itemsToRender: SyncPoL1Item[] = hasL1
                  ? category.l1_items!
                  : [{
                    cateL1_id: 0,
                    mainCate_id: category.mainCate_id,
                    mainCateL1_no: '',
                    cateL1_name: '',
                    products: category.products ?? [],
                    total_quantity: category.total_quantity,
                    total_amount: category.total_amount,
                  }];

                const categoryProducts = getCategoryProducts(category);
                const categoryMaterialProducts = categoryProducts.filter(isMaterial);
                const categoryLaborProducts = categoryProducts.filter(isLabor);

                const totalMaterialAmount = categoryMaterialProducts.reduce((s, p) => s + (Number(p.amount) || 0), 0);
                const totalMaterialWithVat = categoryMaterialProducts.reduce((s, p) => s + (Number(p.amount) || 0) + (Number(p.vat) || 0), 0);
                const totalLaborAmount = categoryLaborProducts.reduce((s, p) => s + (Number(p.amount) || 0), 0);
                const totalLaborWithVat = categoryLaborProducts.reduce((s, p) => s + (Number(p.amount) || 0) + (Number(p.vat) || 0), 0);
                const categoryGrandTotal = totalMaterialWithVat + totalLaborWithVat;

                const categoryNo = (() => {
                  if (categoryIndexMode === 'all') return categoryIndex + 1;
                  const validIdx = syncPoData.slice(0, categoryIndex).filter((c) => c.mainCate_id !== 0).length;
                  return validIdx + 1;
                })();

                return (
                  <React.Fragment key={`sync-po-category-${category.mainCate_id}-${categoryIndex}`}>
                    {category.mainCate_id !== 0 ? (
                      <tr className="bg-yellow-50 font-bold">
                        <td className="border border-gray-300 px-2 py-2 text-center">{categoryNo}</td>
                        <td className="border border-gray-300 px-2 py-2">{category.mainCate_name}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {category.total_quantity > 0 ? Number(category.total_quantity).toFixed(2) : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {totalMaterialAmount > 0 ? totalMaterialAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {totalMaterialWithVat > 0 ? totalMaterialWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {totalLaborAmount > 0 ? totalLaborAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-right">
                          {totalLaborWithVat > 0 ? totalLaborWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-50 font-semibold">
                          {categoryGrandTotal > 0 ? categoryGrandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                        </td>
                        <td className="border border-gray-300 px-2 py-2 text-left !bg-yellow-50">
                          {renderLastCell({ rowType: 'category', category })}
                        </td>
                      </tr>
                    ) : null}

                    {itemsToRender.map((l1Item, l1Index) => {
                      const products = l1Item.products || [];
                      const materialProducts = products.filter(isMaterial);
                      const laborProducts = products.filter(isLabor);

                      const l1MaterialAmount = materialProducts.reduce((s, p) => s + (Number(p.amount) || 0), 0);
                      const l1MaterialWithVat = materialProducts.reduce((s, p) => s + (Number(p.amount) || 0) + (Number(p.vat) || 0), 0);
                      const l1LaborAmount = laborProducts.reduce((s, p) => s + (Number(p.amount) || 0), 0);
                      const l1LaborWithVat = laborProducts.reduce((s, p) => s + (Number(p.amount) || 0) + (Number(p.vat) || 0), 0);
                      const l1GrandTotal = l1MaterialWithVat + l1LaborWithVat;

                      const showL1Row = hasL1 && l1Item.mainCateL1_no && l1Item.cateL1_name;
                      const indentClass = showL1Row ? 'pl-8' : 'pl-6';

                      return (
                        <React.Fragment key={`sync-po-l1-${category.mainCate_id}-${l1Index}-${l1Item.cateL1_id}`}>
                          {showL1Row && (
                            <tr className="bg-gray-100 font-medium">
                              <td className="border border-gray-300 px-2 py-1 text-center">{l1Item.mainCateL1_no}</td>
                              <td className="border border-gray-300 px-2 py-1 pl-4">{l1Item.cateL1_name}</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">
                                {l1Item.total_quantity > 0 ? Number(l1Item.total_quantity).toFixed(2) : ''}
                              </td>
                              <td className="border border-gray-300 px-2 py-1 text-center">-</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">
                                {l1MaterialAmount > 0 ? l1MaterialAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                              </td>
                              <td className="border border-gray-300 px-2 py-1 text-right">
                                {l1MaterialWithVat > 0 ? l1MaterialWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                              </td>
                              <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                              <td className="border border-gray-300 px-2 py-1 text-right">
                                {l1LaborAmount > 0 ? l1LaborAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                              </td>
                              <td className="border border-gray-300 px-2 py-1 text-right">
                                {l1LaborWithVat > 0 ? l1LaborWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                              </td>
                              <td className="border border-gray-300 px-2 py-1 text-right">
                                {l1GrandTotal > 0 ? l1GrandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                              </td>
                              <td className="border border-gray-300 px-2 py-1 text-left !bg-gray-100">
                                {renderLastCell({ rowType: 'l1', category, l1Item })}
                              </td>
                            </tr>
                          )}

                          {materialProducts.map((product, productIndex) => {
                            const productAmount = calcMaterialAmount(product);
                            const productTotal = productAmount + (Number(product.vat) || 0);
                            return (
                              <tr key={`sync-po-product-${product.poRef || productIndex}-${productIndex}`} className="text-[#777]">
                                <td className="border border-gray-300 px-2 py-1"></td>
                                <td className={`border border-gray-300 px-2 py-1 ${indentClass}`}>
                                  <div className="flex items-start gap-2">
                                    <span className="mt-0.5">-</span>
                                    <div className="flex flex-col">
                                      <span>{product.partDescription}</span>
                                      {product.partNum &&
                                        String(product.partNum).trim() !== '' &&
                                        Number(product.partNum) !== 9999999 &&
                                        Number(product.partNum) !== 0 ? (
                                        <div className="text-orange-500 text-[10px] leading-tight">
                                          ({product.partNum})
                                        </div>
                                      ) : null}
                                    </div>
                                  </div>
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {product.orderQty > 0 ? Number(product.orderQty).toFixed(2) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-center">{product.unit || '-'}</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {product.pricePerUnit > 0 ? Number(product.pricePerUnit).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {productAmount > 0 ? productAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-left">
                                  {renderLastCell({ rowType: 'material', category, l1Item, product })}
                                </td>
                              </tr>
                            );
                          })}

                          {laborProducts.map((product, productIndex) => {
                            const productAmount = calcLaborAmount(product);
                            const productTotal = productAmount + (Number(product.vat) || 0);
                            return (
                              <tr key={`sync-po-labor-${product.poRef || productIndex}-${productIndex}`} className="text-[#777]">
                                <td className="border border-gray-300 px-2 py-1"></td>
                                <td className={`border border-gray-300 px-2 py-1 ${indentClass}`}>
                                  - {product.partDescription || 'ค่าแรง'}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                <td className="border border-gray-300 px-2 py-1 text-center">-</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {product.pricePerUnit > 0 ? Number(product.pricePerUnit).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {productAmount > 0 ? productAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-right">
                                  {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                </td>
                                <td className="border border-gray-300 px-2 py-1 text-left">
                                  {renderLastCell({ rowType: 'labor', category, l1Item, product })}
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                );
              })}

              {/* Grand Total Row */}
              {(() => {
                let grandTotalMaterialAmount = 0;
                let grandTotalMaterialWithVat = 0;
                let grandTotalLaborAmount = 0;
                let grandTotalLaborWithVat = 0;

                syncPoData.forEach((category) => {
                  const products = getCategoryProducts(category);
                  grandTotalMaterialAmount += products.filter(isMaterial).reduce((s, p) => s + (Number(p.amount) || 0), 0);
                  grandTotalMaterialWithVat += products.filter(isMaterial).reduce((s, p) => s + (Number(p.amount) || 0) + (Number(p.vat) || 0), 0);
                  grandTotalLaborAmount += products.filter(isLabor).reduce((s, p) => s + (Number(p.amount) || 0), 0);
                  grandTotalLaborWithVat += products.filter(isLabor).reduce((s, p) => s + (Number(p.amount) || 0) + (Number(p.vat) || 0), 0);
                });

                const syncPoTotal = grandTotalMaterialWithVat + grandTotalLaborWithVat;
                if (syncPoTotal === 0) return null;

                return (
                  <tr className="font-semibold bg-yellow-100">
                    <td colSpan={4} className="border border-gray-300 px-2 py-2 bg-yellow-100">
                      <div className="flex justify-between items-center">
                        <span className="ml-auto text-right">รวม</span>
                      </div>
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">-</td>
                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                      {grandTotalMaterialAmount > 0 ? grandTotalMaterialAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                      {grandTotalMaterialWithVat > 0 ? grandTotalMaterialWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">-</td>
                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                      {grandTotalLaborAmount > 0 ? grandTotalLaborAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                      {grandTotalLaborWithVat > 0 ? grandTotalLaborWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100 font-bold">
                      {syncPoTotal > 0 ? syncPoTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-left !bg-yellow-100">
                      {renderLastCell({ rowType: 'grandTotal' })}
                    </td>
                  </tr>
                );
              })()}
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}

