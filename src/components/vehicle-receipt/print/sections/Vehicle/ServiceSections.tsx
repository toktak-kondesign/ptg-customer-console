import { useState, useEffect } from 'react'
import Image from 'next/image';
import { Quotation } from '@/types/vehicle-receipt-print';
type ServiceSectionsProps = {
    quotation: Quotation
}
export default function ServiceSections({ quotation }: ServiceSectionsProps) {
    const [List, setList] = useState(quotation?.order_list || []);
    const [total_amount, setTotalAmount] = useState(quotation?.total_amount || 0);
    useEffect(() => {
        setList(quotation?.order_list || [])
        setTotalAmount(quotation?.total_amount || 0)
    }, [quotation])
    useEffect(() => {
        console.log('Updated quotation:', quotation);
    }, [quotation])

    const handleName = (id: number): string => {
        const data = List.find(item => item.id === id)?.value_name || '';
        return data
            .replace(/^เลือก\s*/, '') // ลบคำว่า "เลือก" ถ้าอยู่หน้าสุด
            .replace(/ยาง\s*\/\s*(หน้า|หลัง)\s*\/\s*/g, '')
    };
    const handleChecked = (id: number) => {
        const data = List.find(item => item.id === id)?.checked || false;
        return data
    };
    const handleValue = (
        id: number,
        name: string,
        codes?: string[],
        suffix?: string
    ) => {
        const item = List.find(item => item.id === id)
        const raw = item?.[name] ?? ''

        // โหมด compare
        if (codes && codes.length > 0) {
            const isCodeMatch = codes.includes(String(raw))

            if (!isCodeMatch) return false

            if (suffix) {
                return item?.value_name?.includes(suffix) ?? false
            }
            return true
        }

        // ถ้าว่าง → แสดง 0
        if (!raw) return '0'

        // format ราคา
        if (name === 'price' || name === 'total') {
            return addComma(raw)
        }

        return raw
    }
    const addComma = (num: number | string) => {
        return Number(num).toLocaleString('th-TH')
    };
    const handleAction = (id: number) => {
        return (
            <>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.5">
                    <span className="block text-[6px] text-center border-b w-full truncate">
                        {handleValue(id, 'stock')}
                    </span>
                </div>

                <div className="grid max-w-[45px] w-[45px] items-end border-r border-b border-gray-200 p-0.5">
                    <span className="block text-[6px] text-end border-b w-full truncate">
                        {handleValue(id, 'price')}
                    </span>
                </div>

                <div className="grid max-w-[36px] w-[36px] items-end border-b border-gray-200 p-0.5">
                    <span className="block text-[6px] text-end border-b w-full truncate">
                        {handleValue(id, 'total')}
                    </span>
                </div>
            </>
        )
    }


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
                                        className="mr-2 mb-1"
                                    />
                                    TYRE/ยาง
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(1)} /> ยาง
                                        </label>
                                        <div className="grid grid-cols-2 gap-0.5 text-[6px]">
                                            <div className="flex flex-col gap-0.5">
                                                <div className="flex border border-gray-200 p-1 border-gray-200">
                                                    หน้า :
                                                    <span className="!text-[6px] !border-b w-[55px]  truncate">{handleName(1)}</span>
                                                </div>
                                                <div className="flex border border-gray-200 p-1 border-gray-200">
                                                    หลัง :
                                                    <span className="!text-[6px] !border-b w-[55px]  truncate">{handleName(28)}</span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-0.5 relative">

                                                <div className="flex gap-0.5">
                                                    <div className="flex-1 min-w-0 border border-gray-200 p-1">
                                                        <span className="block text-[6px] text-center border-b w-full truncate">
                                                            {handleValue(1, 'dot_left')}
                                                        </span>
                                                    </div>

                                                    <div className="flex-1 min-w-0 border border-gray-200 p-1">
                                                        <span className="block text-[6px] text-center border-b w-full truncate">
                                                            {handleValue(1, 'dot_right')}
                                                        </span>
                                                    </div>
                                                </div>

                                                <span className="text-[6px] bg-black px-1 py-0 absolute top-1/2 left-1/2 -translate-x-1/2 text-white z-10">
                                                    DOT
                                                </span>

                                                <div className="flex gap-0.5">
                                                    <div className="flex-1 min-w-0 border border-gray-200 p-1">
                                                        <span className="block text-[6px] text-center border-b w-full truncate">
                                                            {handleValue(28, 'dot_left')}
                                                        </span>
                                                    </div>

                                                    <div className="flex-1 min-w-0 border border-gray-200 p-1">
                                                        <span className="block text-[6px] text-center border-b w-full truncate">
                                                            {handleValue(28, 'dot_right')}
                                                        </span>
                                                    </div>
                                                </div>

                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-rows-2">

                                        {/* แถวบน id = 1 */}
                                        <div className="grid grid-cols-[25px_45px_36px]">
                                            {handleAction(1)}
                                        </div>

                                        {/* แถวล่าง id = 28 */}
                                        <div className="grid grid-cols-[25px_45px_36px]">
                                            {handleAction(28)}
                                        </div>

                                    </div>
                                </div>

                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(2)} />
                                            สลับยาง/ถ่วงล้อ
                                        </label>
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleValue(2, 'sku_code', ['TR-001-0001', 'TR-001-0002'])} />
                                            แม๊ก
                                        </label>
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleValue(2, 'sku_code', ['TR-001-0003', 'TR-001-0004'])} />
                                            กระทะ
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" readOnly checked={handleValue(2, 'sku_code', ['TR-001-0001', 'TR-001-0003'])} /> 2 ล้อ
                                            <input type="radio" readOnly checked={handleValue(2, 'sku_code', ['TR-001-0002', 'TR-001-0004'])} /> 4 ล้อ
                                        </label>
                                    </div>
                                    {handleAction(2)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(3)} />
                                            ตั้งศูนย์
                                        </label>

                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" readOnly checked={handleValue(3, 'code', ['TR-003'], '2')} /> 2 ล้อ
                                            <input type="radio" readOnly checked={handleValue(3, 'code', ['TR-003'], '4')} /> 4 ล้อ
                                        </label>
                                    </div>
                                    {handleAction(3)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(4)} />
                                            ถอดใส่ยาง
                                        </label>
                                    </div>
                                    {handleAction(4)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(5)} />
                                            ปะยาง
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" readOnly checked={handleValue(5, 'sku_code', ['TR-005-0001'])} />
                                            ดอกเห็ด PRP
                                            <input type="radio" readOnly checked={handleValue(5, 'sku_code', ['TR-005-0002'])} /> แผ่นปะ
                                            <input type="radio" readOnly checked={handleValue(5, 'sku_code', ['TR-005-0003'])} />
                                            ใยไหม
                                        </label>
                                    </div>
                                    {handleAction(5)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(6)} />
                                            จุ๊บ
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" readOnly checked={handleValue(6, 'sku_code', ['TR-006-0001'])} />
                                            เหล็ก
                                            <input type="radio" readOnly checked={handleValue(6, 'sku_code', ['TR-006-0002'])} />
                                            ยาง
                                            <input type="radio" readOnly checked={handleValue(6, 'sku_code', ['TR-006-0003'])} />
                                            เซนเซอร์
                                        </label>
                                    </div>
                                    {handleAction(6)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(7)} />
                                            ยางเก่า
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" readOnly checked={handleValue(7, 'code', ['TR-007'], 'นำกลับ')} />
                                            นำกลับ
                                            <input type="radio" readOnly checked={handleValue(7, 'code', ['TR-007'], 'ทิ้งไว้ที่ร้าน')} />
                                            ทิ้งไว้ที่ร้าน
                                        </label>
                                    </div>
                                    {handleAction(7)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(8)} />
                                            เติมลม
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" readOnly checked={handleValue(8, 'sku_code', ['TR-008-0001'])} />
                                            ธรรมดา
                                            <input type="radio" readOnly checked={handleValue(8, 'sku_code', ['TR-008-0002'])} />
                                            ไนโตรเจน
                                        </label>
                                    </div>
                                    {handleAction(8)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(9)} />
                                            ขันปอนด์ล้อ
                                        </label>
                                    </div>
                                    {handleAction(9)}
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
                                        className="mr-2 mb-1"
                                    />
                                    MAINTENANCE/บำรุงรักษา
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(10)} />
                                            น้ำมันเครื่อง
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(10)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(10)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(11)} />
                                            ไส้กรองน้ำมันเครื่อง
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(11)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(11)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(12)} />
                                            ไส้กรองอากาศ
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(12)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(12)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(13)} />
                                            ไส้กรองแอร์
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(13)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(13)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(14)} />
                                            น้ำมันเกียร์
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(14)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(14)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(15)} />
                                            น้ำมันเฟืองท้าย
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(15)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(15)}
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
                                        className="mr-2 mb-1"
                                    />
                                    BRAKES/ระบบเบรก
                                </div>
                                <div className="flex  w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(16)} />
                                            ผ้าเบรกหน้า
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(16)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(16)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(17)} />
                                            ผ้าเบรกหลัง
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(17)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(17)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(18)} />
                                            ตรวจเช็กทำความสะอาดเบรก
                                        </label>
                                        <label className="flex items-center gap-1 text-[6px]">
                                            <input type="radio" readOnly checked={handleChecked(18)} />
                                            น้ำยาล้างเบรก
                                        </label>
                                    </div>
                                    {handleAction(18)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <div className="grid grids-col-2 gap-2">
                                            <div className="flex">
                                                <label className="flex items-center gap-1 mr-2">
                                                    <input type="checkbox" readOnly checked={handleChecked(19)} />
                                                    เจียจาน
                                                </label>
                                                <label className="flex items-center gap-1 text-[6px] mr-2">
                                                    <input type="radio" readOnly checked={handleValue(19, 'sku_code', ['BR-004-0001'])} />
                                                    หน้า
                                                </label>
                                                <label className="flex items-center gap-1 text-[6px]">
                                                    <input type="radio" readOnly checked={handleValue(19, 'sku_code', ['BR-004-0002'])} />
                                                    หลัง
                                                </label>
                                            </div>
                                            <div className="flex">
                                                <label className="flex items-center gap-1 mr-2">
                                                    <input type="checkbox" readOnly checked={handleChecked(20)} />
                                                    เปลี่ยนจาน
                                                </label>
                                                <label className="flex items-center gap-1 text-[6px] mr-2">
                                                    <input type="radio" readOnly checked={handleValue(20, 'sku_code', ['BR-004-0003'])} />
                                                    หน้า
                                                </label>
                                                <label className="flex items-center gap-1 text-[6px]">
                                                    <input type="radio" readOnly checked={handleValue(20, 'sku_code', ['BR-004-0004'])} />
                                                    หลัง
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid grid-rows-2">

                                        {/* แถวบน id = 19 */}
                                        <div className="grid grid-cols-[25px_45px_36px]">
                                            {handleAction(19)}
                                        </div>

                                        {/* แถวล่าง id = 20 */}
                                        <div className="grid grid-cols-[25px_45px_36px]">
                                            {handleAction(20)}
                                        </div>

                                    </div>
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(21)} />
                                            น้ำมันเบรก DOT
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(21)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(21)}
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
                                        className="mr-2 mb-1"
                                    />
                                    ELECTRICITY/ไฟฟ้า
                                </div>
                                <div className="flex w-full text-[8px] ">

                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(22)} />
                                            แบตเตอรี่
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(22)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(22)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(23)} />
                                            น้ำกลั่น
                                        </label>
                                    </div>
                                    {handleAction(23)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(24)} />
                                            หลอดไฟ
                                        </label>
                                    </div>
                                    {handleAction(24)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 px-0.75 py-0.49">
                                        <label className="flex items-center gap-1 mr-2">
                                            <input type="checkbox" readOnly checked={handleChecked(25)} />
                                            ใบปัดน้ำฝน
                                        </label>
                                    </div>
                                    {handleAction(25)}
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
                                        className="mr-2 mb-1"
                                    />
                                    SUSPENSION/ช่วงล่าง
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(26)} />
                                            โช๊คอัพหน้า
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(26)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(26)}
                                </div>
                                <div className="flex w-full text-[8px] ">
                                    <div className="flex w-[205px] border-r border-b border-gray-200 p-0.5">

                                        <label className="flex items-center gap-1 mr-2 shrink-0 whitespace-nowrap">
                                            <input type="checkbox" readOnly checked={handleChecked(26)} />
                                            โช๊คอัพหลัง
                                        </label>

                                        <div className="flex-1 min-w-0">
                                            <span className="block text-[6px] border-b px-2 truncate">
                                                {handleName(27)}
                                            </span>
                                        </div>

                                    </div>
                                    {handleAction(27)}
                                </div>
                            </div>
                        </div>

                        {/* Total */}
                        <div className="flex w-full items-end bg-yellow-400 text-xs font-bold px-3 py-0.5">

                            <span className="flex-1 text-left">
                                จำนวนเงินรวมทั้งสิ้น (บาท)
                            </span>

                            <span className="text-end min-w-[150px] border-b text-3xl border-yellow-500">
                                {addComma(total_amount)}
                            </span>

                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}
