import React from 'react'
import Image from 'next/image';
export default function ServiceSections() {
    return (
        <>
            <div className="col-span-5 space-y-2">
                <div className="grid grid-cols-12 gap-0">
                    {/* Service Items Column */}
                    <div className="col-span-12 space-y-0">
                        {/* TYRE Section */}
                        <div className="border border-gray-400 p-0">
                            <div className="flex">
                                <div className="bg-green-600 text-white text-center text-[12px] px-1 py-3.5 flex flex-grow">
                                    ข้อมูลการสั่งซื้อ / สั่งซ่อม
                                </div>
                                <div className="text-[8px] py-1 text-white text-center bg-green-500 w-[6ch]">
                                    จำนวน
                                </div>
                                <div className="text-[8px] p-1 text-white bg-gray-600 text-center">
                                    ราคา/หน่วย
                                </div>
                                <div className="text-[8px] p-1 text-white bg-orange-600 w-[45px] text-center">
                                    ราคารวม
                                </div>
                            </div>
                            {/* ยาง tyre */}
                            <div>
                                <div className="topicSection flex"></div>
                                <div className="flex px-3 py-1 text-white text-sm">
                                    <Image
                                        src="/images/tyre_object.svg"
                                        alt="Vehicle Receipt"
                                        width={22}
                                        height={22}
                                        className="mr-2"
                                    />
                                    TYRE/ยาง
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" /> ยาง
                                        </label>
                                        <div className="grid grid-cols-2 gap-0.5 text-[6px]">
                                            <div className="flex flex-col gap-0.5">
                                                <div className="flex border border-gray-200 p-1 border-gray-200">
                                                    หน้า :{' '}
                                                    <input
                                                        type="text"
                                                        className="w-[55px] text-center"
                                                        placeholder="ขนาด/ยี่ห้อ/รุ่น"
                                                    />
                                                </div>
                                                <div className="flex border border-gray-200 p-1 border-gray-200">
                                                    หลัง :{' '}
                                                    <input
                                                        type="text"
                                                        className="w-[55px] text-center"
                                                        placeholder="ขนาด/ยี่ห้อ/รุ่น"
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-0.5 relative">
                                                <div className="flex gap-0.5">
                                                    <div className="flex border border-gray-200 p-1 border-gray-200">
                                                        <input
                                                            type="text"
                                                            className="w-full text-start"
                                                            placeholder="หน้าซ้าย"
                                                        />
                                                    </div>
                                                    <div className="flex border border-gray-200 p-1 border-gray-200">
                                                        <input
                                                            type="text"
                                                            className="w-full text-end"
                                                            placeholder="หน้าขวา"
                                                        />
                                                    </div>
                                                </div>
                                                <span className="text-[6px] bg-black px-1 py-0 z-9 top-[50%] left-[50%] -translate-x-[50%] -translate-y-[50%]  text-white absolute">
                                                    DOT
                                                </span>
                                                <div className="flex gap-0.5">
                                                    <div className="flex border border-gray-200 p-1 border-gray-200">
                                                        <input
                                                            type="text"
                                                            className="w-full text-start"
                                                            placeholder="หลังซ้าย"
                                                        />
                                                    </div>
                                                    <div className="flex border border-gray-200 p-1 border-gray-200">
                                                        <input
                                                            type="text"
                                                            className="w-full text-end"
                                                            placeholder="หลังขวา"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>

                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            สลับยาง/ถ่วงล้อ
                                        </label>
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            แม๊ก
                                        </label>
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            กระทะ
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" /> 2 ล้อ
                                            <input type="radio" /> 4 ล้อ
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ตั้งศูนย์
                                        </label>

                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" /> 2 ล้อ
                                            <input type="radio" /> 4 ล้อ
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ถอดใส่ยาง
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ปะยาง
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" />
                                            ดอกเห็ด PRP
                                            <input type="radio" /> แผ่นปะ
                                            <input type="radio" />
                                            ใยไหม
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            จุ๊บ
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" />
                                            เหล็ก
                                            <input type="radio" />
                                            ยาง
                                            <input type="radio" />
                                            เซนเซอร์
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ยางเก่า
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" />
                                            นำกลับ
                                            <input type="radio" />
                                            ทิ้งไว้ที่ร้าน
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            เติมลม
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" />
                                            ธรรมดา
                                            <input type="radio" />
                                            ไนโตรเจน
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ขันปอนด์ล้อ
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* บำรุงรักษา */}
                            <div>
                                <div className="topicSection flex"></div>
                                <div className="flex px-3 py-1 text-white text-sm">
                                    <Image
                                        src="/images/maintenanceIcon.svg"
                                        alt="Vehicle Receipt"
                                        width={22}
                                        height={22}
                                        className="mr-2"
                                    />
                                    MAINTENANCE/บำรุงรักษา
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            น้ำมันเครื่อง
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ/รุ่น/เบอร์"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ไส้กรองน้ำมันเครื่อง
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ไส้กรองอากาศ
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ไส้กรองแอร์
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            น้ำมันเกียร์
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            น้ำมันเฟืองท้าย
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* ระบบเบรก */}
                            <div>
                                <div className="topicSection flex"></div>
                                <div className="flex px-3 py-1 text-white text-sm">
                                    <Image
                                        src="/images/brakesIcon.svg"
                                        alt="Vehicle Receipt"
                                        width={22}
                                        height={22}
                                        className="mr-2"
                                    />
                                    BRAKES/ระบบเบรก
                                </div>
                                <div className="flex  w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ผ้าเบรกหน้า
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ/รุ่น"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ผ้าเบรกหลัง
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ/รุ่น"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ตรวจเช็กทำความสะอาดเบรก
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" />
                                            น้ำยาล้างเบรก
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <div className="grid grids-col-2 gap-2">
                                            <div className="flex">
                                                <label className="flex items-center gap-1 mr-2">
                                                    <input type="checkbox" />
                                                    เจียจาน
                                                </label>
                                                <label className="flex items-center gap-1 text-[6px] mr-2">
                                                    <input type="radio" />
                                                    หน้า
                                                </label>
                                                <label className="flex items-center gap-1 text-[6px]">
                                                    <input type="radio" />
                                                    หลัง
                                                </label>
                                            </div>
                                            <div className="flex">
                                                <label className="flex items-center gap-1 mr-2">
                                                    <input type="checkbox" />
                                                    เปลี่ยนจาน
                                                </label>
                                                <label className="flex items-center gap-1 text-[6px] mr-2">
                                                    <input type="radio" />
                                                    หน้า
                                                </label>
                                                <label className="flex items-center gap-1 text-[6px]">
                                                    <input type="radio" />
                                                    หลัง
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            น้ำมันเบรก DOT
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* ระบบไฟฟ้า */}
                            <div>
                                <div className="topicSection flex"></div>
                                <div className="flex px-3 py-1 text-white text-sm">
                                    <Image
                                        src="/images/electrictIcon.svg"
                                        alt="Vehicle Receipt"
                                        width={22}
                                        height={22}
                                        className="mr-2"
                                    />
                                    ELECTRICITY/ไฟฟ้า
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            แบตเตอรี่
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            น้ำกลั่น
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            หลอดไฟ
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            ใบปัดน้ำฝน
                                        </label>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* ช่วงล่าง */}
                            <div>
                                <div className="topicSection flex"></div>
                                <div className="flex px-3 py-1 text-white text-sm">
                                    <Image
                                        src="/images/susspensionIcon.svg"
                                        alt="Vehicle Receipt"
                                        width={22}
                                        height={22}
                                        className="mr-2"
                                    />
                                    SUSPENSION/ช่วงล่าง
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            โช๊คอัพหน้า
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ/รุ่น"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" />
                                            โช๊คอัพหลัง
                                        </label>
                                        <div className=" p-0.75 flex flex-grow">
                                            {' '}
                                            <input
                                                type="text"
                                                className="w-full text-center border-b border-gray-200"
                                                placeholder="ยี่ห้อ/รุ่น"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-center border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                                        <input
                                            type="text"
                                            className="w-full text-end border-b border-gray-200"
                                            placeholder=""
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Total */}
                        <div className="flex w-full justify-end items-end bg-yellow-400 text-center text-xs font-bold px-3 py-0.5">
                            <span className="whitespace-nowrap"> จำนวนเงินรวมทั้งสิ้น (บาท)</span>
                            <span className="whitespace-nowrap">
                                {' '}
                                <input
                                    type="text"
                                    className="w-full text-end border-b text-3xl border-yellow-500"
                                    placeholder="0.00"
                                />{' '}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}
