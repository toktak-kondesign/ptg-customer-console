import React from 'react'

export default function FooterSignatures() {
    return (
        <div>
            <div className="grid grid-cols-2 text-[10px]">
                <div className="flex w-full justify-center items-center p-2">
                    <div className="grid grid-cols-2 gap-0 w-full">
                        <div>
                            <div className="w-full border border-gray-200 flex flex-col px-0.75 py-2 justify-center items-center">
                                <input
                                    type="text"
                                    className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2"
                                    placeholder=""
                                />
                                ลงชื่อลูกค้า /เจ้าของรถ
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
                            <div className="w-full border border-gray-200 flex flex-col px-0.75 py-2 justify-center items-center">
                                <input
                                    type="text"
                                    className="w-[90%] text-center border-b border-gray-200 mb-1 mt-2"
                                    placeholder=""
                                />
                                ลงชื่อผู้ออกใบรับรถ
                                <div className="flex whitespace-nowrap">
                                    เวลา
                                    <input
                                        type="text"
                                        className="w-[90%] text-end border-b border-gray-200"
                                        placeholder=""
                                    />
                                    น.
                                </div>
                            </div>
                        </div>
                        <div>
                            <div className="w-full border border-gray-200 flex flex-col p-0.75 py-2 justify-center items-center">
                                <input
                                    type="text"
                                    className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2"
                                    placeholder=""
                                />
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
                            <div className="w-full border border-gray-200 flex flex-col p-0.75 justify-center items-center">
                                <div className="flex justify-center">
                                    <div className="w-full flex flex-col p-0.75 justify-center items-center">
                                        <input
                                            type="text"
                                            className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2"
                                            placeholder=""
                                        />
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
                                    <div className="w-full flex flex-col p-0.75 justify-center items-center">
                                        <input
                                            type="text"
                                            className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2"
                                            placeholder=""
                                        />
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
                <div className="w-full text-[12px] mt-2">
                    บันทึกเพิ่มเติม
                    <textarea className="w-full h-28 border border-gray-200"></textarea>
                    <div>
                        <div className="footerlabel"></div>
                        <div className="flex justify-end text-white pr-2">เอกสารสำหรับช่าง</div>
                    </div>
                </div>
            </div>
        </div>
    )
}
