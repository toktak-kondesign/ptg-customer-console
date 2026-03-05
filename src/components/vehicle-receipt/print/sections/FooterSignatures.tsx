import React from 'react'
import { FooterData } from '@/types/vehicle-receipt-print';
type Props = {
    Data: FooterData
}
export default function FooterSignatures({ Data }: Props) {
    return (
        <div>
            <div className="grid grid-cols-2 text-[10px]">
                <div className="flex w-full justify-center items-center p-2">
                    <div className="grid grid-cols-2 gap-0 w-full">
                        <div>
                            <div className="w-full border border-gray-200 flex flex-col  px-1 justify-center items-center">
                                <span className="block text-[10px] text-center border-b px-2 truncate w-[90%] min-h-[14px] leading-[14px]">{Data?.posCustomer_name}</span>
                                ลงชื่อลูกค้า /เจ้าของรถ
                                <div className="flex whitespace-nowrap">
                                    เวลา
                                    <span className="block text-[10px] border-b px-2 truncate w-[90%] min-h-[14px] leading-[14px]">{Data?.csServiceReq_time}</span>
                                    น.
                                </div>
                            </div>
                            <div className="w-full border border-gray-200 flex flex-col  px-1 justify-center items-center">
                                <span className="block text-[10px]  text-center border-b px-2 truncate w-[90%] min-h-[14px] leading-[14px]">{Data?.create_by_name}</span>
                                ลงชื่อผู้ออกใบรับรถ
                                <div className="flex whitespace-nowrap">
                                    เวลา
                                    <span className="block text-[10px] border-b px-2 truncate w-[90%] min-h-[14px] leading-[14px]">{Data?.csServiceReq_time}</span>
                                    น.
                                </div>
                            </div>
                        </div>
                        <div>
                            <div className="w-full border border-gray-200 flex flex-col px-1 justify-center items-center">
                                <span className="block text-[10px]  border-b px-2 truncate w-[90%] min-h-[14px] leading-[14px]"></span>
                                ลงชื่อลูกค้าผู้รับรถ
                                <div className="flex whitespace-nowrap">
                                    เวลา
                                    <input
                                        type="text"
                                        className="w-[90%] text-center border-b border-gray-200"
                                        placeholder=""
                                    />
                                    น.
                                </div>
                            </div>
                            <div className="w-full border border-gray-200 flex flex-col justify-center items-center">
                                <div className="flex justify-center">
                                    <div className="w-full flex flex-col justify-center items-center">
                                        <span className="block text-[10px]  border-b px-2 truncate w-[90%] min-h-[14px] leading-[14px]"></span>
                                        ผู้ปฏิบัติงาน
                                        <div className="flex whitespace-nowrap">
                                            เวลา
                                            <input
                                                type="text"
                                                className="w-[90%] text-center border-b border-gray-200"
                                                placeholder=""
                                            />
                                            น.
                                        </div>
                                    </div>
                                    <div className="w-full flex flex-col justify-center items-center">
                                        <span className="block text-[10px]  border-b px-2 truncate w-[90%] min-h-[14px] leading-[14px]"></span>
                                        ผู้ตรวจสอบงาน
                                        <div className="flex whitespace-nowrap">
                                            เวลา
                                            <input
                                                type="text"
                                                className="w-[90%] text-center border-b border-gray-200"
                                                placeholder=""
                                            />
                                            น.
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="w-full text-[12px] mt-1">
                    บันทึกเพิ่มเติม
                    <textarea className="w-full h-28 border border-gray-200 p-2" readOnly defaultValue={Data?.remark ?? ''} />
                    <div>
                        <div className="footerlabel"></div>
                        <div className="flex justify-end text-white pr-2">เอกสารสำหรับช่าง</div>
                    </div>
                </div>
            </div>
        </div>
    )
}
