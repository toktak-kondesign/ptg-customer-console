'use client';

import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash, faRotate, faPenToSquare, faSpinner } from '@fortawesome/free-solid-svg-icons';
import Swal from 'sweetalert2';

import callApi from '@/services/api';

interface SyncPoResponse {
  success: boolean;
  data: SyncPoCategory[];
  message: string;
  status_code: number;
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
  poId: string | null;
  poStatus: string | null;
  isMrData?: boolean;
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

/** Level 1: หมวดหลัก */
interface SyncPoCategory {
  no: string | null;
  mainCate_id: number;
  mainCate_name: string;
  children: SyncPoCateL1[];
}

const ActualMaterialAndLaborCostReport = ({ id }: { id: string }) => {

  const [isLoading, setIsLoading] = useState(false);
  const [syncPoData, setSyncPoData] = useState<SyncPoCategory[]>([]);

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


  useEffect(() => {
    if (!id) return;
    fetchSyncPoData();
  }, [id]);

  const handleSyncPo = async () => {
    console.log('handleSyncPo');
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
      await fetchSyncPoData();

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
      const response = await callApi<SyncPoResponse>(
        '/v1/maintenance-plan/sync-po-v2',
        'POST',
        {
          serviceReq_id: id
        }
      );
      if (response.success) {
        setSyncPoData(response.data);
      }
    } catch (error) {
      console.error(error);
    }
    finally {
      setIsLoading(false);
    }
  }
  const handleAddExpense = () => {
    console.log('handleAddExpense');
  }
  return (
    <div className="mt-4 overflow-x-auto">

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

      <table className="min-w-full border-collapse border border-gray-300 text-xs">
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
              colSpan={6}
              className="border border-gray-300 px-2 py-2 text-center bg-yellow-200"
            >
              B: ค่าใช้จ่ายจริง
            </th>
            <th
              rowSpan={3}
              className="border border-gray-300 px-2 py-2 text-center bg-pink-100"
            >
              ผลรวมทั้งสิ้น
            </th>
            <th
              rowSpan={3}
              className="border border-gray-300 px-2 py-2 text-center w-24 bg-pink-100"
            >
              คำอธิบาย
            </th>
          </tr>
          <tr>
            <th
              colSpan={3}
              className="border border-gray-300 px-2 py-1 text-center bg-pink-100"
            >
              ค่าวัสดุ
            </th>
            <th
              colSpan={3}
              className="border border-gray-300 px-2 py-1 text-center bg-pink-100"
            >
              ราคาค่าแรง
            </th>
          </tr>
          <tr>
            <th className="border border-gray-300 px-1 py-1 text-center bg-white">
              ราคา/หน่วย
            </th>
            <th className="border border-gray-300 px-1 py-1 text-center bg-white">
              รวมค่าวัสดุ
            </th>
            <th className="border border-gray-300 px-1 py-1 text-center bg-white">
              รวมค่าวัสดุ+vat
            </th>
            <th className="border border-gray-300 px-1 py-1 text-center bg-white">
              ราคา/หน่วย
            </th>
            <th className="border border-gray-300 px-1 py-1 text-center bg-white">
              รวมค่าแรง
            </th>
            <th className="border border-gray-300 px-1 py-1 text-center bg-white">
              รวมค่าแรง+vat
            </th>
          </tr>
        </thead>
        {isLoading ? (
          <tbody>
            <tr>
              <td colSpan={12} className="text-center">
                <div className="flex justify-center items-center h-full">
                  <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 mr-2" />
                  <span>กำลังดึงข้อมูล...</span>
                </div>
              </td>
            </tr>
          </tbody>
        ) : (
          <>
            {syncPoData.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={12} className="text-center">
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
                        <td className="border border-gray-300 px-2 py-2"></td>
                      </tr>
                    );
                  }
                  if (row.level === 2) {
                    if (row.l1.cateL1_id === 9999999999) return null;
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
                    if (row.cate.cate_id === 0 || row.cate.cate_id === 9999999999) return null;
                    const cateSum = cateSumMap.get(`${row.mainIdx}-${row.l1Idx}-${row.cateIdx}`) ?? { sumMaterial: 0, sumMaterialVat: 0, sumLabor: 0, sumLaborVat: 0, sumTotal: 0 };
                    return (
                      <tr key={`L3-${row.mainIdx}-${row.l1Idx}-${row.cateIdx}`} className="bg-gray-50">
                        <td className="border border-gray-300 px-2 py-2 text-center">{row.cate.no ?? ''}</td>
                        <td className="border border-gray-300 px-2 py-2 pl-5">{row.cate.cate_name ?? '-'}</td>
                        <td className="border border-gray-300 px-2 py-2 text-center">{formatNum(row.cate.quantityL2)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-center">{row.cate.unitL2 ?? '-'}</td>
                        <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(cateSum.sumMaterial)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-right">{formatNum(cateSum.sumMaterialVat)}</td>
                        <td className="border border-gray-300 px-2 py-2 text-center">-</td>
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
                            {item.partDescription ?? item.partNum ?? '-'}
                          </div>
                          <div className="text-orange-500 text-[10px] leading-tight">
                            ({item.partNum ?? ''})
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
                        <>
                          {item.poRef && <div className="text-[#777] leading-tight">{item.poRef}</div>}
                          {item.poStatus && <span className="text-orange-500 text-[9px] leading-tight">{item.poStatus}</span>}
                        </>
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
                <td className="border border-gray-300 px-2 py-2"></td>
              </tr>
            </tfoot>
          </>)}
      </table>
    </div>
  );
};

export default ActualMaterialAndLaborCostReport;