import { useEffect, useState } from 'react';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';

/**
 * API ส่ง order_list เป็น array 28 รายการ เรียงลำดับคงที่:
 *   index 0  → id 1  (ยาง หน้า)
 *   index 1  → id 2  (สลับยาง/ถ่วงล้อ)
 *   ...
 *   index 26 → id 27 (โช๊คอัพหลัง)
 *   index 27 → id 28 (ยาง หลัง)
 *
 * แต่ API ส่ง id: 0 ทุก item → ServiceSections.tsx หาไม่เจอ
 * ฟังก์ชันนี้กำหนด id = index + 1 ให้ถูกต้อง
 */
function fixOrderListIds(orderList: any): any[] {
  if (!Array.isArray(orderList)) return [];

  // ถ้ามี id ที่ถูกต้องอยู่แล้ว (id > 0) → ใช้ได้เลย
  if (orderList.length > 0 && orderList.every((item: any) => typeof item?.id === 'number' && item.id > 0)) {
    return orderList;
  }

  // กำหนด id ตามลำดับ: index + 1
  return orderList.map((item: any, index: number) => ({
    ...item,
    id: index + 1,
  }));
}

/**
 * แปลงข้อมูลจาก API เป็นรูปแบบ Preview component
 * รองรับ 2 รูปแบบ:
 *   1. server ทำ transform มาให้แล้ว (มี HeaderData)
 *   2. raw format จาก form (มี csServiceReq_date, quotation, etc.)
 */
function transformForPreview(raw: any): any {
  // กรณี 1: server ทำ transform มาให้แล้ว → แก้แค่ order_list ids
  if (raw?.HeaderData) {
    if (raw?.VehicleData?.Quotation?.order_list) {
      raw.VehicleData.Quotation.order_list = fixOrderListIds(
        raw.VehicleData.Quotation.order_list
      );
    }
    return raw;
  }

  // กรณี 2: raw format → transform ทั้งหมด
  const orderList = fixOrderListIds(raw?.quotation?.order_list);

  return {
    HeaderData: {
      csServiceReq_date: raw?.csServiceReq_date || '',
      csServiceReq_time: raw?.csServiceReq_time || '',
      csTicket_no: raw?.csTicket_no || raw?.csServiceReq_id || '',
    },
    Equipments: {
      xVehicleID_c: raw?.ServiceType?.equipmentsDetail?.xVehicleID_c || '',
      Brand: raw?.ServiceType?.equipmentsDetail?.Brand || '',
      xBrand_c: raw?.ServiceType?.equipmentsDetail?.xBrand_c || '',
      color_name: raw?.ServiceType?.equipmentsDetail?.color_name || raw?.ServiceType?.equipmentsDetail?.xColor_c || '',
      xFuelType: (raw?.ServiceType?.equipmentsDetail?.xFuelType_c || []).map((id: string, i: number) => ({
        fuel_type_id: id,
        type_name: '',
        rank_no: i,
        isChecked: true,
      })),
      carType: (raw?.ServiceType?.equipmentsDetail?.carType_id || []).map((id: string, i: number) => ({
        carType_id: id,
        carType_name: '',
        rank_no: i,
        isChecked: true,
      })),
    },
    Customer: {
      name: `${raw?.CustomerInfo?.details?.firstname || ''} ${raw?.CustomerInfo?.details?.lastname || ''}`.trim(),
      sex: raw?.CustomerInfo?.details?.sex || '',
      address: raw?.CustomerInfo?.details?.address || '',
      district: raw?.CustomerInfo?.details?.district || '',
      province: raw?.CustomerInfo?.details?.province || '',
      zipcode: raw?.CustomerInfo?.details?.zipcode || '',
      email: raw?.CustomerInfo?.details?.email || '',
      phonenumber: raw?.CustomerInfo?.details?.phonenumber || '',
    },
    VehicleData: {
      CarInspectionData: raw?.carCondition || {
        Currentmileage: '',
        FuelLevel: 0,
        Nextmileagere: '',
        Sparetire: '',
        Vehiclecondition: '',
        Wheelcover: '',
        Oldtiresize: { front: '', rear: '' },
        tirepressure: { frontLeft: '', frontRight: '', rearLeft: '', rearRight: '', spare: '' },
      },
      Quotation: {
        member_code: raw?.quotation?.member_code || '',
        note: raw?.quotation?.note || '',
        discount: Number(raw?.quotation?.discount) || 0,
        discount_type: Number(raw?.quotation?.discount_type) || 0,
        total_amount: Number(raw?.total_amount) || 0,
        order_list: orderList,
      },
      CheckList_value: raw?.CheckTheCarCondition || {},
      is_consent_to_check: !!raw?.is_consent_to_check,
      is_sefety_check: !!raw?.is_sefety_check,
      is_consent_to_use: raw?.is_consent_to_use === '1' || raw?.is_consent_to_use === true,
    },
    FooterData: {
      posCustomer_name: raw?.posCustomer_name || `${raw?.CustomerInfo?.details?.firstname || ''} ${raw?.CustomerInfo?.details?.lastname || ''}`.trim(),
      create_by_name: raw?.create_by_name || '',
      csServiceReq_time: raw?.csServiceReq_time || '',
      remark: raw?.remark || '',
    },
  };
}

export function useVehicleReceiptPrintData(id: string) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await VehicleReceiptApi.getPrint(id);
        const transformed = transformForPreview(res);
        console.log('Print data (transformed):', transformed);
        setData(transformed);
      } catch (error) {
        console.error('Error fetching print data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id]);

  return { data, loading };
}
