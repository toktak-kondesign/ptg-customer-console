import React, { useState, useCallback } from 'react';
import Select2 from '@/components/ui/select/Select2Api';
import { useWatch } from 'react-hook-form';
import { CustomerInfoProps, CustomerOption } from '@/types/vehicle-receipt';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';
export default function CustomerInfo({ register, control, setValue }: CustomerInfoProps) {
  const [customerOptions, setCustomerOptions] = useState<CustomerOption[]>([]);
  const CustomerInfo = useWatch({
    control,
    name: 'CustomerInfo',
  });
  const CustomerCode = CustomerInfo?.value || '';
  const fetchCustomer = useCallback(async (query: string) => {
    const data = await VehicleReceiptApi.fetchCustomer(query);
    setCustomerOptions(data);
    return data
      .filter((item) => !!item.value) // กัน undefined
      .map((item) => ({
        value: item.value as string, // ✅ บังคับให้เป็น string
        label: item.label || '',
      }));
  }, []);
  const handlCustomerSelect = (value: string) => {
    const customerSelect = customerOptions.find((item) => item.value === value);
    setValue(
      'CustomerInfo',
      {
        value: value,
        label: customerSelect?.label ?? '',
        details: {
          code: customerSelect?.details?.code ?? '',
          firstname: customerSelect?.details?.firstname ?? '',
          lastname: customerSelect?.details?.lastname ?? '',
          sex: customerSelect?.details?.sex ?? '',
          address: customerSelect?.details?.address ?? '',
          district: customerSelect?.details?.district ?? '',
          province: customerSelect?.details?.province ?? '',
          zipcode: customerSelect?.details?.zipcode ?? '',
          phonenumber: customerSelect?.details?.phonenumber ?? '',
          email: customerSelect?.details?.email ?? '',
        },
      },
      {
        shouldDirty: true,
        // shouldValidate: true,
      },
    );
  };
  const serviceHistory = useWatch({
    control,
    name: 'serviceHistory',
  });
  return (
    <div className="border border-gray-400 mb-1">
      <div className="grid grid-cols-12 gap-1 p-2 text-[12px]">
        <div className="col-span-12 grid grid-cols-12 gap-2 mb-1">
          {/* แท็กหัวข้อ */}
          <div className="w-[70px] -mt-2 -ml-2">
            <label className="bg-green-600 text-white px-1 py-1 text-[12px] font-bold whitespace-nowrap block w-full">
              ข้อมูลลูกค้า
            </label>
          </div>

          {/* เนื้อหา */}
          <div className="col-span-7 flex flex-wrap items-center gap-3 -mt-2 ml-2">
            <label className="flex items-center gap-1">
              <input
                // disabled={serviceHistory == '2'}
                readOnly
                type="radio"
                value={'male'}
                {...register('CustomerInfo.details.sex')}
                onClick={(e) => {
                  e.preventDefault();
                }}
              />{' '}
              ชาย
            </label>

            <label className="flex items-center gap-1">
              <input
                // disabled={serviceHistory == '2'}
                readOnly
                type="radio"
                value={'fmail'}
                {...register('CustomerInfo.details.sex')}
                onClick={(e) => {
                  e.preventDefault();
                }}
              />{' '}
              หญิง
            </label>

            <label className="flex items-center gap-1">
              <input
                // disabled={serviceHistory == '2'}
                readOnly
                type="radio"
                value={''}
                {...register('CustomerInfo.details.sex')}
                onClick={(e) => {
                  e.preventDefault();
                }}
              />{' '}
              ไม่ระบุ
            </label>

            <span>ชื่อ - นามสกุล:</span>
            {/* <input
              disabled={serviceHistory == '2'}
              type="text"
              className="flex-1 border-b border-gray-200 min-w-[120px]"
              aria-label="ชื่อ - นามสกุล"
            /> */}
            <Select2
              // disabled={serviceHistory == '2'}
              value={CustomerCode}
              onChange={handlCustomerSelect}
              options={[]}
              fetchOptions={fetchCustomer}
              isSearchable={true}
              placeholder="ค้นหาลูกค้า"
              required={false}
              className="flex-1 border-b border-gray-200 w-full"
              classNameSelect="!h-8 !py-1 !text-[12px] !border-b  "
              boxDecorationClass="!h-8 !py-1 !text-[12px] !border-0 !pb-0  "
            />
          </div>
          <div className="col-span-4">
            <div className="flex w-[50%] whitespace-nowrap items-center">
              วันเกิด
              <input
                disabled={serviceHistory == '2'}
                // readOnly
                type="text"
                className="w-full border-b border-gray-200"
                aria-label="วันเกิด"
                value={' - '}
              />
            </div>
          </div>
        </div>

        <div className="col-span-3">
          <label className="font-semibold text-[10px]">หมู่/บ้านเลขที่:</label>
          <input
            // disabled={serviceHistory == '2'}
            readOnly
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="หมู่/บ้านเลขที่"
            {...register('CustomerInfo.details.address')}
          />
        </div>
        <div className="col-span-4">
          <label className="font-semibold text-[10px]">ตรอก/ซอย:</label>
          <input
            disabled={serviceHistory == '2'}
            readOnly
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="ตรอก/ซอย"
            value={' - '}
          />
        </div>
        <div className="col-span-3">
          <label className="font-semibold text-[10px]">ถนน/ตำบล:</label>
          <input
            // disabled={serviceHistory == '2'}
            readOnly
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="ถนน/ตำบล"
            value={' - '}
          />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">อำเภอ/เขต:</label>
          <input
            // disabled={serviceHistory == '2'}
            readOnly
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="อำเภอ/เขต"
            {...register('CustomerInfo.details.district')}
          />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">จังหวัด:</label>
          <input
            // disabled={serviceHistory == '2'}
            readOnly
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="จังหวัด"
            {...register('CustomerInfo.details.province')}
          />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">รหัสไปรษณีย์:</label>
          <input
            // disabled={serviceHistory == '2'}
            readOnly
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="รหัสไปรษณีย์"
            {...register('CustomerInfo.details.zipcode')}
          />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">โทรศัพท์:</label>
          <input
            // disabled={serviceHistory == '2'}
            readOnly
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="โทรศัพท์"
            {...register('CustomerInfo.details.phonenumber')}
          />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">อีเมล:</label>
          <input
            // disabled={serviceHistory == '2'}
            readOnly
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="อีเมล"
            {...register('CustomerInfo.details.email')}
          />
        </div>
        {/* <div className="col-span-4">
          <label className="font-semibold text-[10px]">ประวัติการเข้ารับบริการ</label>
          <div className="flex w-full items-center gap-2">
            <label className="flex items-center gap-1 mr-2">
              <input disabled={serviceHistory=='2'} type="checkbox" /> เคย
            </label>
            <label className="flex items-center gap-1">
              <input disabled={serviceHistory=='2'} type="checkbox" /> ไม่เคย
            </label>
          </div>
        </div> */}
      </div>
    </div>
  );
}
