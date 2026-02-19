import React from 'react'
import Image from 'next/image';
import { CarInspectionType } from '@/types/vehicle-receipt-print';
type Props = {
    CarInspectionData: CarInspectionType
}
export default function CarInspection({ CarInspectionData }: Props) {
    return (
        <>
            <div className="col-span-4 border border-gray-400 p-1">
                <div className="mb-2 grid grid-cols-3 gap-1 text-[10px]">
                    <div className="flex-col">
                        <div className="bg-green-600 text-white text-center text-[12px] font-bold py-1 -m-1 mb-1">
                            ตรวจสอบสภาพรถ
                        </div>
                        <div className="font-semibold -mb-4">ลมยาง</div>
                        <div className="flex gap-2 mb-1 items-center justify-center h-[80px]">
                            <div className="flex-col gap-4 w-6/12">
                                <p className="!text-[11px] !border-b w-full px-2">{CarInspectionData?.tirepressure.frontLeft}</p>
                                <p className="!text-[11px] !border-b w-full px-2">{CarInspectionData?.tirepressure.rearLeft}</p>

                            </div>
                            <div className="flex flex-col items-center gap-0 justify-content-center -mb-4">
                                <Image
                                    src="/images/carCheckTyre.svg"
                                    alt="Vehicle Receipt"
                                    width={32}
                                    height={32}
                                />
                                <p className="!text-[11px] !border-b w-full px-2">{CarInspectionData?.tirepressure.spare}</p>
                            </div>
                            <div className="flex-col gap-4 w-6/12">
                                <p className="!text-[11px] !border-b w-full px-2">{CarInspectionData?.tirepressure.frontRight}</p>
                                <p className="!text-[11px] !border-b w-full px-2">{CarInspectionData?.tirepressure.rearRight}</p>
                            </div>
                        </div>
                    </div>
                    {/* block2 */}
                    <div className="flex-col text-[10px] ml-2">
                        <div className="font-semibold mb-1 mt-1">สภาพรถ</div>
                        <div className="flex gap-2">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Vehiclecondition == '1'} /> ปกติ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Vehiclecondition != '1'} /> ไม่ปกติ
                            </label>
                        </div>
                        <div className="font-semibold mb-1 mt-1">ฝาครอบล้อ</div>
                        <div className="flex gap-2">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Wheelcover == '1'} /> ปกติ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Wheelcover != '1'} /> ไม่ปกติ
                            </label>
                        </div>
                        <div className="font-semibold mb-1 mt-1">ยางอะไหล่</div>
                        <div className="flex gap-2">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Sparetire == '1'} /> ปกติ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Sparetire != '1'} /> ไม่ปกติ
                            </label>
                        </div>
                    </div>
                    {/* block3 */}
                    <div>
                        <div className="font-medium mb-1 mt-1">เลขไมล์ปัจจุบัน</div>
                        <div className="flex gap-1">
                            <span className="text-[10px] w-full ">{CarInspectionData?.Currentmileage}</span>
                            <span className="text-[10px] whitespace-nowrap">กม.</span>
                        </div>
                        <div className="font-medium mb-1 mt-1">เลขไมล์ครั้งถัดไป</div>
                        <div className="flex gap-1">
                            <span className="text-[10px] w-full ">{CarInspectionData?.Nextmileagere}</span>
                            <span className="text-[10px] whitespace-nowrap">กม.</span>
                        </div>
                        <div className="font-medium mb-1 mt-1">วันที่เข้ารับบริการครั้งถัดไป</div>
                        <div className="flex gap-1 items-center">
                            <span className="text-[10px] w-full ">Date</span>
                        </div>
                        <div className="font-medium mb-1 mt-1">ระดับเชื้อเพลิง</div>

                        <div className="flex gap-1 items-end mt-1">
                            <div
                                className={`flex-1 h-3 rounded-sm transition-colors ${CarInspectionData?.FuelLevel >= 1 ? 'bg-red-500 ' : 'bg-gray-300 '
                                    }`}
                            />
                            <div
                                className={`flex-1 h-4 rounded-sm transition-colors ${CarInspectionData?.FuelLevel >= 2 ? 'bg-orange-500 ' : 'bg-gray-300 '
                                    }`}
                            />
                            <div
                                className={`flex-1 h-5 rounded-sm transition-colors ${CarInspectionData?.FuelLevel >= 3 ? 'bg-yellow-500 ' : 'bg-gray-300 '
                                    }`}
                            />
                            <div
                                className={`flex-1 h-6 rounded-sm transition-colors ${CarInspectionData?.FuelLevel >= 4 ? 'bg-lime-500 ' : 'bg-gray-300 '
                                    }`}
                            />
                            <div
                                className={`flex-1 h-7 rounded-sm transition-colors ${CarInspectionData?.FuelLevel >= 5 ? 'bg-green-500 ' : 'bg-gray-300'
                                    }`}
                            />
                        </div>
                    </div>
                </div>

                <div className="text-[10px] grid grid-cols-3">
                    <div className="font-semibold mb-1 me-2">ขนาดยางเก่าติดรถ</div>
                    <div className="flex gap-2 me-2">
                        <label className="flex items-center gap-1">
                            หน้า{' '}
                            <span className="text-[10px] w-full ">{CarInspectionData?.Oldtiresize.front}</span>
                        </label>
                    </div>
                    <div className="flex gap-2">
                        <label className="flex items-center gap-1">
                            หลัง{' '}
                            <span className="text-[10px] w-full ">{CarInspectionData?.Oldtiresize.rear}</span>
                        </label>
                    </div>
                </div>
            </div>
        </>
    )
}
