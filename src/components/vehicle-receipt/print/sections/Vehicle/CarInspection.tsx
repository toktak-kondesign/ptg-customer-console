import React from 'react'
import Image from 'next/image';
import { CarInspectionType } from '@/types/vehicle-receipt-print';

const THAI_MONTHS = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

/** แปลง "YYYY-MM-DD" (ปี พ.ศ. หรือ ค.ศ.) → "01 กรกฎาคม 2569" */
function formatThaiDate(dateStr?: string): string {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr; // fallback ถ้ารูปแบบไม่ตรง

    const [yearStr, monthStr, dayStr] = parts;
    const day = dayStr.padStart(2, '0');
    const monthIndex = parseInt(monthStr, 10) - 1;
    let year = parseInt(yearStr, 10);

    // ถ้าเป็นปี ค.ศ. → แปลงเป็น พ.ศ.
    if (year < 2500) year += 543;

    const monthName = THAI_MONTHS[monthIndex] ?? monthStr;
    return `${day} ${monthName} ${year}`;
}

type Props = {
    CarInspectionData: CarInspectionType
}
export default function CarInspection({ CarInspectionData }: Props) {
    return (
        <>
            <div className="col-span-4 border border-gray-400 p-1">
                <div className=" grid grid-cols-3 gap-1 text-[10px]">
                    <div className="flex-col">
                        <div className="bg-green-600 text-white text-center text-[12px] font-bold">
                            ตรวจสอบสภาพรถ
                        </div>
                        <div className="font-semibold -">ลมยาง</div>
                        <div className="flex gap-2  items-center justify-center h-[80px]">
                            <div className="flex-col gap-4 w-6/12">
                                <p className="!text-[11px] !border-b w-full px-2">{CarInspectionData?.tirepressure.frontLeft}</p>
                                <p className="!text-[11px] !border-b w-full px-2">{CarInspectionData?.tirepressure.rearLeft}</p>

                            </div>
                            <div className="flex flex-col items-center gap-0 justify-content-center ">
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
                        <div className="flex items-center gap-2">
                            <span className="font-semibold  rounded text-[10px] whitespace-nowrap">
                                ขนาดยางเก่าติดรถ
                            </span>

                            <div className="flex items-center gap-1 whitespace-nowrap">
                                <span className="text-gray-500 text-[10px]">หน้า</span>
                                <span className="border-b border-gray-400 px-2 min-w-[65px] text-[10px] text-center">
                                    {CarInspectionData?.Oldtiresize.front}
                                </span>
                            </div>

                            <div className="flex items-center gap-1 whitespace-nowrap">
                                <span className="text-gray-500 text-[10px]">หลัง</span>
                                <span className="border-b border-gray-400 px-2 min-w-[65px] text-[10px] text-center">
                                    {CarInspectionData?.Oldtiresize.rear}
                                </span>
                            </div>
                        </div>
                    </div>
                    {/* block2 */}
                    <div className="flex-col text-[10px] ml-2">
                        <div className="font-semibold">สภาพรถ</div>
                        <div className="flex gap-2">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Vehiclecondition == '1'} /> ปกติ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Vehiclecondition != '1'} /> ไม่ปกติ
                            </label>
                        </div>
                        <div className="font-semibold">ฝาครอบล้อ</div>
                        <div className="flex gap-2">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Wheelcover == '1'} /> ปกติ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={CarInspectionData?.Wheelcover != '1'} /> ไม่ปกติ
                            </label>
                        </div>
                        <div className="font-semibold">ยางอะไหล่</div>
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
                    <div className="flex-col text-[10px] ml-2">
                        <div className="font-semibold">เลขไมล์ปัจจุบัน</div>
                        <div className="flex gap-1">
                            <span className="text-[10px] w-full ">{CarInspectionData?.Currentmileage}</span>
                            <span className="text-[10px] whitespace-nowrap">กม.</span>
                        </div>
                        <div className="font-semibold">เลขไมล์ครั้งถัดไป</div>
                        <div className="flex gap-1">
                            <span className="text-[10px] w-full ">{CarInspectionData?.Nextmileagere}</span>
                            <span className="text-[10px] whitespace-nowrap">กม.</span>
                        </div>
                        <div className="font-semibold">วันที่เข้ารับบริการครั้งถัดไป</div>
                        <div className="flex gap-1 items-center">
                            <span className="text-[10px] w-full ">{formatThaiDate(CarInspectionData?.nextservicedate)}</span>
                        </div>
                        <div className="font-semibold">ระดับเชื้อเพลิง</div>

                        <div className="flex gap-1 items-end ">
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
            </div>
        </>
    )
}
