import React, { useEffect, useState, useCallback } from 'react';
import DateThaiPicker from '@/components/form/input/DateThaiPicker';
import { OrderRepairInformationProps } from '@/types/vehicle-receipt';
export default function CustomerInfo({ isChecked }: { isChecked: boolean }) {
  const [customerBirthDate, setCustomerBirthDate] = useState<string>('');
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
          <div className="col-span-6 flex flex-wrap items-center gap-3 -mt-2 ml-2">
            <label className="flex items-center gap-1">
              <input type="checkbox" /> ชาย
            </label>

            <label className="flex items-center gap-1">
              <input type="checkbox" /> หญิง
            </label>

            <label className="flex items-center gap-1">
              <input type="checkbox" /> ไม่ระบุ
            </label>

            <span>ชื่อ - นามสกุล:</span>
            <input
              type="text"
              className="flex-1 border-b border-gray-200 min-w-[120px]"
              aria-label="ชื่อ - นามสกุล"
            />
          </div>
          <div className="col-span-4">
            <div className="flex w-[50%] whitespace-nowrap items-center">
              วันเกิด
              <DateThaiPicker
                selectedDate={customerBirthDate}
                onDateChange={setCustomerBirthDate}
                placeholderText="เลือกวันที่"
                defaultToCurrentDate={true}
                customClass={'!border-0 !border-b !p-0 rounded-none ml-2'}
              />
            </div>
          </div>
        </div>

        <div className="col-span-3">
          <label className="font-semibold text-[10px]">หมู่/บ้านเลขที่:</label>
          <input
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="หมู่/บ้านเลขที่"
          />
        </div>
        <div className="col-span-4">
          <label className="font-semibold text-[10px]">ตรอก/ซอย:</label>
          <input type="text" className="w-full border-b border-gray-200" aria-label="ตรอก/ซอย" />
        </div>
        <div className="col-span-3">
          <label className="font-semibold text-[10px]">ถนน/ตำบล:</label>
          <input type="text" className="w-full border-b border-gray-200" aria-label="ถนน/ตำบล" />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">อำเภอ/เขต:</label>
          <input type="text" className="w-full border-b border-gray-200" aria-label="อำเภอ/เขต" />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">จังหวัด:</label>
          <input type="text" className="w-full border-b border-gray-200" aria-label="จังหวัด" />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">รหัสไปรษณีย์:</label>
          <input
            type="text"
            className="w-full border-b border-gray-200"
            aria-label="รหัสไปรษณีย์"
          />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">โทรศัพท์:</label>
          <input type="text" className="w-full border-b border-gray-200" aria-label="โทรศัพท์" />
        </div>
        <div className="col-span-2">
          <label className="font-semibold text-[10px]">อีเมล:</label>
          <input type="text" className="w-full border-b border-gray-200" aria-label="อีเมล" />
        </div>
        <div className="col-span-4">
          <label className="font-semibold text-[10px]">ประวัติการเข้ารับบริการ</label>
          <div className="flex w-full items-center gap-2">
            <label className="flex items-center gap-1 mr-2">
              <input type="checkbox" /> เคย
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" /> ไม่เคย
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
