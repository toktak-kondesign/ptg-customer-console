import React from 'react'
import { CustomerType } from '@/types/vehicle-receipt-print';
type props = {
    CustomerData: CustomerType
}
export default function CustomerInfo(Customer: props) {
    return (
        <div>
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
                                <input type="checkbox" readOnly checked={Customer.CustomerData?.sex == "male"} /> ชาย
                            </label>

                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Customer.CustomerData?.sex == "fmale"} /> หญิง
                            </label>

                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Customer.CustomerData?.sex == ""} /> ไม่ระบุ
                            </label>

                            <span>ชื่อ - นามสกุล:</span>
                            <span className="!text-[11px] !border-b min-w-[120px] px-2">{Customer.CustomerData?.name}</span>
                        </div>
                        <div className="col-span-4">
                            <div className="flex w-[50%] whitespace-nowrap items-center">
                                วันเกิด
                                <span className="!text-[11px] !border-b w-full px-2">-</span>
                            </div>
                        </div>
                    </div>

                    <div className="col-span-3">
                        <label className="font-semibold text-[10px]">หมู่/บ้านเลขที่:</label>
                        <span className="!text-[11px] !border-b w-full px-2">{Customer.CustomerData?.address}</span>
                    </div>
                    <div className="col-span-4">
                        <label className="font-semibold text-[10px]">ตรอก/ซอย:</label>
                        <span className="!text-[11px] !border-b w-full px-2">-</span>
                    </div>
                    <div className="col-span-3">
                        <label className="font-semibold text-[10px]">ถนน/ตำบล:</label>
                        <span className="!text-[11px] !border-b w-full px-2">-</span>
                    </div>
                    <div className="col-span-2">
                        <label className="font-semibold text-[10px]">อำเภอ/เขต:</label>
                        <span className="!text-[11px] !border-b w-full px-2">{Customer.CustomerData?.address}</span>
                    </div>
                    <div className="col-span-2">
                        <label className="font-semibold text-[10px]">จังหวัด:</label>
                        <span className="!text-[11px] !border-b w-full px-2">{Customer.CustomerData?.district}</span>
                    </div>
                    <div className="col-span-2">
                        <label className="font-semibold text-[10px]">รหัสไปรษณีย์:</label>
                        <span className="!text-[11px] !border-b w-full px-2">{Customer.CustomerData?.zipcode}</span>
                    </div>
                    <div className="col-span-2">
                        <label className="font-semibold text-[10px]">โทรศัพท์:</label>
                        <span className="!text-[11px] !border-b w-full px-2">{Customer.CustomerData?.phonenumber}</span>
                    </div>
                    <div className="col-span-2">
                        <label className="font-semibold text-[10px]">อีเมล:</label>
                        <span className="!text-[11px] !border-b w-full px-2">{Customer.CustomerData?.email}</span>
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
        </div>
    )
}
