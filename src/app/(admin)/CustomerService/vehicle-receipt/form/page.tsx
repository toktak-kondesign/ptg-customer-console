'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useReactToPrint } from "react-to-print";
import Image from 'next/image';
import Swal from 'sweetalert2';
import Select2 from "@/components/ui/select/Select2ApiPMCar";
import callApi, { API_BASE_URL } from "@/services/api";
import DateThaiPicker from '@/components/form/input/DateThaiPicker';
import TimeOnlyPicker from '@/components/form/input/TimeOnlyPicker';
import { useAuth } from '@/context/auth/AuthContext';

interface VehicleDetail {
    equipType_code: string;
    id: number;
    equipments_id: string;
    EquipID: string;
    repair_list_id: string;
    by_distance: number;
    by_timePeriodDays: number;
    latest_mileage?: number;
    latest_serviceDate?: string;

}

export default function VehicleReceiptPage() {
    const { user } = useAuth();
    const [scale, setScale] = useState(1.3);
    const [keysearch, setKeysearch] = useState<string>('');
    const [receiptDate, setReceiptDate] = useState<string>('');
    const [customerBirthDate, setCustomerBirthDate] = useState<string>('');
    const [receiptTime, setReceiptTime] = useState<string>('');
    const [fuelLevel, setFuelLevel] = useState<number>(0);
    const printRef = useRef<HTMLDivElement>(null);
    const [logoUrl, setLogoUrl] = useState<string>('/images/logo/logo.png');
    const handleZoomIn = () => {
        setScale(prev => Math.min(prev + 0.1, 2));
    };

    useEffect(() => {
        setLogoUrl(user?.logo || '/images/logo/logo.png');
    }, [user]);

    const handleZoomOut = () => {
        setScale(prev => Math.max(prev - 0.1, 0.5));
    };

    const handleReset = () => {
        setScale(1);
    };

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: "ใบรับรถเข้าซ่อม",
        pageStyle: `
            @page {
                size: A4;
                margin: 3mm;
            }
            @media print {
                body {
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
            }
        `,
    });

    const handleSearchVehicleSelect = (value: string) => {
        setKeysearch(value);
    };
    const fetchEquipmentOptions = React.useCallback(async (query: string) => {
        try {
            const url = `${API_BASE_URL}/v1/select/equipTypePM`;
            const response = await callApi<Array<{
                id: string;
                code: string;
                text: string;
                repair_type: string;
                repair_list: Array<{
                    running_no: number;
                    repair_list_id: string;
                    repair_list_name: string;
                }>;
            }>>(
                url,
                'POST',
                {
                    pmType: 1, //1 คือ ยานพาหนะ
                    search: query || '',
                    length: ''
                },
                {
                    'Content-Type': 'application/json'
                }
            );

            setEquipmentListData(response);

            return response.map(item => ({
                value: item.id,
                label: `${item.code} - ${item.text}`
            }));
        } catch (error) {
            console.error('Error fetching equipment types:', error);
            setEquipmentListData([]);
            return [];
        }
    }, []);

    const fetchSearchCarOptions = React.useCallback(async (query: string) => {
        try {
            const url = `${API_BASE_URL}/v1/select/equipmentsPMCar`;
            const response = await callApi<Array<{
                id: string;
                EquipID: string;
                equipType_code: string;
                Description: string;
                text: string;
            }>>(
                url,
                'POST',
                {
                    search: query || '',
                    length: ''
                },
                {
                    'Content-Type': 'application/json'
                }
            );

            const uniqueByEquipId = Array.from(
                new Map(response.map(item => [item.EquipID, item])).values()
            );

            setSearchCarListData(uniqueByEquipId);

            return uniqueByEquipId.map(item => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`
            }));
        } catch (error) {
            console.error('Error fetching search equipment options:', error);
            setSearchCarListData([]);
            return [];
        }
    }, []);
    // Helper function to allow only numbers and decimal point
    const handleNumericInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
        const allowedKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
        const key = e.key;

        // Allow special keys
        if (allowedKeys.includes(key)) return;

        // Allow Ctrl/Cmd + A, C, V, X
        if ((e.ctrlKey || e.metaKey) && ['a', 'c', 'v', 'x'].includes(key.toLowerCase())) return;

        // Allow numbers
        if (/^[0-9]$/.test(key)) return;

        // Allow decimal point only once
        if (key === '.' && !(e.currentTarget as HTMLInputElement).value.includes('.')) return;

        // Prevent all other keys
        e.preventDefault();
    };

    const [carListData, setCarListData] = useState<Array<{
        id: string;
        EquipID: string;
        equipType_code: string;
        Description: string;
        text: string;
        repair_list: Array<{
            running_no: number;
            repair_list_id: string;
            repair_list_name: string;
        }>;
    }>>([]);
    const [searchCarListData, setSearchCarListData] = useState<Array<{
        id: string;
        EquipID: string;
        equipType_code: string;
        Description: string;
        text: string;
    }>>([]);

    const carListOptions = React.useMemo(
        () =>
            carListData.map((item) => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`,
            })),
        [carListData]
    );

    const searchCarListOptions = React.useMemo(
        () =>
            searchCarListData.map((item) => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`,
            })),
        [searchCarListData]
    );

    return (
        <div className="min-h-screen bg-gray-100 py-8">
            {/* Zoom Controls */}

            <div className="fixed top-20 right-4 z-50 flex gap-2 bg-white p-2 rounded-lg shadow-lg">
                <button
                    onClick={handlePrint}
                    className="px-3 py-2 bg-gray-200 mr-2 hover:bg-green-700 rounded-md text-sm font-medium flex items-center gap-2 whitespace-nowrap"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M160 144C151.2 144 144 151.2 144 160L144 480C144 488.8 151.2 496 160 496L480 496C488.8 496 496 488.8 496 480L496 237.3C496 233.1 494.3 229 491.3 226L416 150.6L416 240C416 257.7 401.7 272 384 272L224 272C206.3 272 192 257.7 192 240L192 144L160 144zM240 144L240 224L368 224L368 144L240 144zM96 160C96 124.7 124.7 96 160 96L402.7 96C419.7 96 436 102.7 448 114.7L525.3 192C537.3 204 544 220.3 544 237.3L544 480C544 515.3 515.3 544 480 544L160 544C124.7 544 96 515.3 96 480L96 160zM256 384C256 348.7 284.7 320 320 320C355.3 320 384 348.7 384 384C384 419.3 355.3 448 320 448C284.7 448 256 419.3 256 384z" /></svg>
                    บันทึกร่าง
                </button>

                <button
                    onClick={handlePrint}
                    className="px-3 py-2 bg-green-600 mr-[100px] hover:bg-green-700 text-white rounded-md text-sm font-medium flex items-center gap-2 whitespace-nowrap"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M160 144C151.2 144 144 151.2 144 160L144 480C144 488.8 151.2 496 160 496L480 496C488.8 496 496 488.8 496 480L496 237.3C496 233.1 494.3 229 491.3 226L416 150.6L416 240C416 257.7 401.7 272 384 272L224 272C206.3 272 192 257.7 192 240L192 144L160 144zM240 144L240 224L368 224L368 144L240 144zM96 160C96 124.7 124.7 96 160 96L402.7 96C419.7 96 436 102.7 448 114.7L525.3 192C537.3 204 544 220.3 544 237.3L544 480C544 515.3 515.3 544 480 544L160 544C124.7 544 96 515.3 96 480L96 160zM256 384C256 348.7 284.7 320 320 320C355.3 320 384 348.7 384 384C384 419.3 355.3 448 320 448C284.7 448 256 419.3 256 384z" /></svg>
                    บันทึก
                </button>

                <button
                    onClick={handleZoomOut}
                    className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-md text-sm font-medium"
                >
                    ซูมออก -
                </button>
                <button
                    onClick={handleReset}
                    className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md text-sm font-medium"
                >
                    รีเซ็ต {Math.round(scale * 100)}%
                </button>
                <button
                    onClick={handleZoomIn}
                    className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-md text-sm font-medium"
                >
                    ซูมเข้า +
                </button>

                {/* <button
                    onClick={handlePrint}
                    className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium flex items-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className='w-5 h-5' style={{ filter: 'invert(1)' }} viewBox="0 0 640 640"><path d="M128 128C128 92.7 156.7 64 192 64L405.5 64C422.5 64 438.8 70.7 450.8 82.7L493.3 125.2C505.3 137.2 512 153.5 512 170.5L512 208L128 208L128 128zM64 320C64 284.7 92.7 256 128 256L512 256C547.3 256 576 284.7 576 320L576 416C576 433.7 561.7 448 544 448L512 448L512 512C512 547.3 483.3 576 448 576L192 576C156.7 576 128 547.3 128 512L128 448L96 448C78.3 448 64 433.7 64 416L64 320zM192 480L192 512L448 512L448 416L192 416L192 480zM520 336C520 322.7 509.3 312 496 312C482.7 312 472 322.7 472 336C472 349.3 482.7 360 496 360C509.3 360 520 349.3 520 336z" /></svg>
                    พิมพ์
                </button> */}
            </div>

            {/* A4 Form Container */}
            <div className="flex justify-center items-start overflow-auto p-4">
                <div
                    style={{
                        transform: `scale(${scale})`,
                        transformOrigin: 'top center',
                        transition: 'transform 0.3s ease',
                    }}
                    className="bg-white shadow-2xl"
                >
                    {/* A4 Paper Size: 210mm x 297mm = 794px x 1123px at 96 DPI */}
                    <div ref={printRef} className="w-[794px] min-h-[1123px] p-2 relative">
                        {/* Header */}
                        <div className="pdfPMHeader"></div>
                        <div className="flex items-start justify-between grid-cols-4 mb-4">
                            <div className="flex items-center gap-2 w-[150px] col-span-1">
                                <span className="text-white p-4">
                                    {/* <Image
                                        className="dark:hidden"
                                        src={logoUrl}
                                        // src="/images/logo/logo.svg"
                                        alt="Logo"
                                        width={150}
                                        height={40}
                                        priority
                                        style={{ height: 'auto' }}
                                    /> */}
                                </span>
                            </div>
                            <div className="text-center col-span-2 flex-grow">
                                <h1 className="text-2xl font-bold mt-2 text-white">ใบรับรถ/ใบส่งซ่อมชั่วคราว</h1>
                            </div>
                            <div className="flex flex-col justify-end justify-items-center mt-1 items-center col-span-1">
                                <div className="flex items-center">
                                    <div className="text-xs text-gray-600">Ref. No.</div>
                                    <div className="text-4xl font-medium flex items-center">
                                        {/* 281112 */}
                                        <span className='!text-[10px] !text-orange-500 !font-thin !font-italic ml-4 !-mt-1'>*ระบบออกเลขอัตโนมัติ*</span>
                                    </div>
                                </div>
                                <div className="flex gap-1 mt-1 text-[10px] justify-items-end ml-auto">
                                    <div className="flex items-center whitespace-nowrap justify-center">
                                        <label>วันที่</label>
                                        <DateThaiPicker
                                            selectedDate={receiptDate}
                                            onDateChange={setReceiptDate}
                                            placeholderText="เลือกวันที่"
                                            defaultToCurrentDate={true}
                                            customClass={"!border-0 !border-b !p-1 rounded-none !w-[70px]"} />
                                    </div>
                                    <div className="flex items-center justify-center">
                                        <label>เวลา</label>
                                        <TimeOnlyPicker
                                            selectedTime={receiptTime}
                                            onTimeChange={setReceiptTime}
                                            placeholderText="เลือกเวลา"
                                            defaultToCurrentTime={true}
                                            customClass={"!border-0 !border-b !p-1 rounded-none !w-[45px]"}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pdfPMHeader"></div>
                        </div>

                        {/* Service Type */}

                        <div className="grid grid-cols-12 gap-2 mb-2 pt-2 -mt-2 print:pt-0 print:-mt-2">
                            <div className="col-span-12 flex items-center gap-2">
                                <div className="flex col-span-8 w-[30ch]">
                                    <label className="bg-green-600 text-white px-2 py-1 rounded text-[12px] font-bold whitespace-nowrap">
                                        ทะเบียนรถ
                                    </label>
                                    <div className="flex items-center gap-1 text-[12px] w-full">
                                        <Select2
                                            value={keysearch}
                                            onChange={handleSearchVehicleSelect}
                                            options={searchCarListOptions}
                                            fetchOptions={fetchSearchCarOptions}
                                            isSearchable={true}
                                            placeholder="ค้นหาทะเบียนรถ/เบอร์รถ"
                                            required={false}
                                            className="!h-8 !py-0 !text-[11px] !border-b w-full"
                                            classNameSelect="!h-8 !py-1 !text-[12px] !border-b"
                                            boxDecorationClass="!h-8 !py-1 !text-[12px] !border-0 !pb-0"
                                        />
                                    </div>
                                </div>
                                <div className="flex flex-grow gap-1 text-[12px] col-span-4">
                                    <div className="flex w-[50%] whitespace-nowrap">
                                        ยี่ห้อรถ
                                        <input type="text" className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]" />
                                    </div>
                                    <div className="flex w-[35%]">
                                        รุ่น
                                        <input type="text" className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]" />
                                    </div>
                                    <div className="flex w-[20%]">
                                        สี
                                        <input type="text" className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]" />
                                    </div>
                                </div>
                            </div>


                        </div>
                        <div className="grid grid-cols-12 gap-2 mb-2">
                            <div className="col-span-6 flex items-center gap-2">

                                <label className="flex items-center gap-1 text-[12px]">
                                    ระบบรถ
                                    <input type="checkbox" /> เบนซิน
                                    <input type="checkbox" /> ดีเซล
                                    <input type="checkbox" /> ไฮบริด
                                    <input type="checkbox" /> ไฟฟ้า (EV)
                                </label>
                            </div>
                            <div className="col-span-6 flex items-center gap-2">

                                <label className="flex items-center gap-1 text-[12px]">
                                    ประเภทรถ
                                    <input type="checkbox" /> รถเก๋ง
                                    <input type="checkbox" /> รถกระบะ/รถตู้
                                    <input type="checkbox" /> รถเอสยูวี
                                </label>
                            </div>


                        </div>

                        {/* Customer Info */}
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
                                                customClass={"!border-0 !border-b !p-0 rounded-none ml-2"} />
                                        </div>

                                    </div>
                                </div>

                                <div className="col-span-3">
                                    <label className="font-semibold text-[10px]">หมู่/บ้านเลขที่:</label>
                                    <input type="text" className="w-full border-b border-gray-200" />
                                </div>
                                <div className="col-span-4">
                                    <label className="font-semibold text-[10px]">ตรอก/ซอย:</label>
                                    <input type="text" className="w-full border-b border-gray-200" />
                                </div>
                                <div className="col-span-3">
                                    <label className="font-semibold text-[10px]">ถนน/ตำบล:</label>
                                    <input type="text" className="w-full border-b border-gray-200" />
                                </div>
                                <div className="col-span-2">
                                    <label className="font-semibold text-[10px]">อำเภอ/เขต:</label>
                                    <input type="text" className="w-full border-b border-gray-200" />
                                </div>
                                <div className="col-span-2">
                                    <label className="font-semibold text-[10px]">จังหวัด:</label>
                                    <input type="text" className="w-full border-b border-gray-200" />
                                </div>
                                <div className="col-span-2">
                                    <label className="font-semibold text-[10px]">รหัสไปรษณีย์:</label>
                                    <input type="text" className="w-full border-b border-gray-200" />
                                </div>
                                <div className="col-span-2">
                                    <label className="font-semibold text-[10px]">โทรศัพท์:</label>
                                    <input type="text" className="w-full border-b border-gray-200" />
                                </div>
                                <div className="col-span-2">
                                    <label className="font-semibold text-[10px]">อีเมล:</label>
                                    <input type="text" className="w-full border-b border-gray-200" />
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

                        {/* Vehicle Details */}
                        <div className="grid grid-cols-12 gap-1">
                            {/* Left Column - Vehicle Diagram */}
                            <div className="col-span-7 space-y-2">
                                <div className="col-span-4 border border-gray-400 p-1">

                                    <div className="mb-2 grid grid-cols-3 gap-1 text-[10px]">
                                        <div className='flex-col'>
                                            <div className="bg-green-600 text-white text-center text-[12px] font-bold py-1 -m-1 mb-1">
                                                ตรวจสอบสภาพรถ
                                            </div>
                                            <div className="font-semibold -mb-4">ลมยาง</div>
                                            <div className="flex gap-2 mb-1 items-center justify-center h-[80px]">
                                                <div className="flex-col gap-4 w-6/12">
                                                    <input id="frLeftTyre" type="text" className="w-full border-b border-gray-200 -mt-2 mt-2 text-center" />
                                                    <input id="frRightTyre" type="text" className="w-full border-b border-gray-200 text-center" />
                                                </div>
                                                <div className="flex flex-col items-center gap-0 justify-content-center -mb-4">
                                                    <Image
                                                        src="/images/carCheckTyre.svg"
                                                        alt="Vehicle Receipt"
                                                        width={32}
                                                        height={32}
                                                    />
                                                    <input id="bkLeftTyre" type="text" className="w-full border-b border-gray-200 text-center" />
                                                </div>
                                                <div className="flex-col gap-4 w-6/12">
                                                    <input id="bkRightTyre" type="text" className="w-full border-b border-gray-200 -mt-2 mt-2 text-center" />
                                                    <input id="equipTyre" type="text" className="w-full border-b border-gray-200 text-center" />
                                                </div>
                                            </div>
                                        </div>
                                        {/* block2 */}
                                        <div className='flex-col text-[10px] ml-2'>
                                            <div className="font-semibold mb-1 mt-1">สภาพรถ</div>
                                            <div className="flex gap-2">
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ปกติ
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ไม่ปกติ
                                                </label>
                                            </div>
                                            <div className="font-semibold mb-1 mt-1">ฝาครอบล้อ</div>
                                            <div className="flex gap-2">
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ปกติ
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ไม่ปกติ
                                                </label>
                                            </div>
                                            <div className="font-semibold mb-1 mt-1">ยางอะไหล่</div>
                                            <div className="flex gap-2">
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ปกติ
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ไม่ปกติ
                                                </label>
                                            </div>
                                        </div>
                                        {/* block3 */}
                                        <div>
                                            <div className="font-medium mb-1 mt-1">เลขไมล์ปัจจุบัน</div>
                                            <div className="flex gap-1">
                                                <input type="text" className="w-full border-b border-gray-200 bg-gray-100" />
                                                <span className="text-[10px] whitespace-nowrap">กม.</span>
                                            </div>
                                            <div className="font-medium mb-1 mt-1">เลขไมล์ครั้งถัดไป</div>
                                            <div className="flex gap-1">
                                                <input type="text" className="w-full border-b border-gray-200 bg-gray-100" />
                                                <span className="text-[10px] whitespace-nowrap">กม.</span>
                                            </div>
                                            <div className="font-medium mb-1 mt-1">ระดับเชื้อเพลิง</div>

                                            <div className="flex gap-1 items-end">
                                                <div
                                                    onClick={() => setFuelLevel(1)}
                                                    className={`w-32 h-1 scale-y-30 origin-bottom cursor-pointer transition-colors ${fuelLevel >= 1 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                                                        }`}
                                                />
                                                <div
                                                    onClick={() => setFuelLevel(2)}
                                                    className={`w-32 h-2 scale-y-75 origin-bottom cursor-pointer transition-colors ${fuelLevel >= 2 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                                                        }`}
                                                />
                                                <div
                                                    onClick={() => setFuelLevel(3)}
                                                    className={`w-32 h-3 scale-y-100 origin-bottom cursor-pointer transition-colors ${fuelLevel >= 3 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                                                        }`}
                                                />
                                                <div
                                                    onClick={() => setFuelLevel(4)}
                                                    className={`w-32 h-4 scale-y-100 origin-bottom cursor-pointer transition-colors ${fuelLevel >= 4 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                                                        }`}
                                                />
                                                <div
                                                    onClick={() => setFuelLevel(5)}
                                                    className={`w-32 h-5 scale-y-100 origin-bottom cursor-pointer transition-colors ${fuelLevel >= 5 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                                                        }`}
                                                />
                                            </div>




                                        </div>
                                    </div>

                                    <div className="text-[10px] grid grid-cols-3">
                                        <div className="font-semibold mb-1 me-2">ขนาดยางเก่าติดรถ</div>
                                        <div className="flex gap-2 me-2">
                                            <label className="flex items-center gap-1">
                                                หน้า  <input type="text" className="w-full border-b border-gray-200 bg-gray-100" />
                                            </label>
                                        </div>
                                        <div className="flex gap-2">
                                            <label className="flex items-center gap-1">
                                                หลัง  <input type="text" className="w-full border-b border-gray-200 bg-gray-100" />
                                            </label>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 text-[12px] mb-0">
                                    <input type="checkbox" /> ยินยอมให้ตรวจเช็กห้องโดยสารและห้องเครื่องยนต์ (ข้อ 1-25)
                                </div>
                                <div className="flex items-center gap-1 text-[12px] mt-0">
                                    <input type="checkbox" /> ไม่ทำ Safety Check (เฉพาะข้อ 1-9)
                                </div>
                                {/* Middle Column - Service List */}
                                <div className="col-span-4 border border-gray-400 p-2">
                                    <div className="flex grid-cols-2 gap-0 -m-2">
                                        <div className='flex'>
                                            <div className="bg-green-600 text-center text-[11px] font-bold  py-1 mb-2 text-white w-[26ch]">
                                                รายการตรวจเช็กเบื้องต้น
                                            </div>
                                            <div className="bg-green-500 text-center text-[11px] font-bold py-1 mb-2 text-white w-[4ch]">ปกติ</div>
                                        </div>
                                        <div className="bg-yellow-400 text-center text-[11px] flex-grow font-bold py-1 mb-2">
                                            รายละเอียด / ความผิดปกติ
                                        </div>
                                    </div>
                                    <div className="w-full relative">
                                        <div className='absolute top-0 bottom-0 w-[226px] left-[15px] text-center right-0 bottom-10 h-6 bg-green-500 text-white text-[11px] font-medium  px-1 rotate-90 origin-[0_0]'>
                                            <span className="-rotate-180 block pb-1 font-medium text-xs">ตรวจทุกคันเมื่อเข้าซ่อม</span>
                                        </div>
                                        <div id="checklist01" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 p-1 w-[3ch]'>1.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ระบบไฟฟ้ารอบคัน</div>
                                            <div className='border-b border-r border-gray-200  p-1 w-[5ch]'><input type="checkbox" /> </div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ไฟ  <input type="text" className="w-[100px] border-b border-gray-200 " /> ไม่ติด
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist02" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>2.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ระบบไฟฟ้าหน้าปัด</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ไฟ  <input type="text" className="w-[100px] border-b border-gray-200 " />ติดค้าง
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist03" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>3.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ทดสอบปัดน้ำฝน</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ปัดไม่สะอาด
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist04" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>4.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>สภาพยางรถยนต์ คู่หน้า</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> แตกลายงา
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> สึกไม่เรียบ
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> บาดดำ
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist05" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>5.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>สภาพยางรถยนต์ คู่หลัง</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> แตกลายงา
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> สึกไม่เรียบ
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> บาดดำ
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist06" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>6.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ผ้าเบรก คู่หน้า</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ร้าว
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ลึกเอียง
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> บางกว่ามาตรฐาน
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist07" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>7.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ผ้าเบรก คู่หลัง</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ร้าว
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ลึกเอียง
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> บางกว่ามาตรฐาน
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist08" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>8.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>จานเบรก คู่หน้า</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ร้าว
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ผิวไม่เรียบ
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> บางกว่ามาตรฐาน
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist09" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>9.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>จานเบรก คู่หลัง</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ร้าว
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ผิวไม่เรียบ
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> บางกว่ามาตรฐาน
                                                </label>
                                            </div>
                                        </div>

                                    </div>
                                    {/* ห้องเครื่องยนต์ */}
                                    <div className="w-full relative border-t border-gray-400">
                                        <div className='absolute top-0 bottom-0 w-[232px] left-[15px] text-center right-0 bottom-10 h-6 bg-blue-600 text-white text-[11px] font-medium  px-1 rotate-90 origin-[0_0]'>
                                            <span className="-rotate-180 block pb-1 font-medium text-xs">กรองแอร์</span>
                                        </div>

                                        <div id="checklist10" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>10.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ระบบไฟฟ้ารอบคัน</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ควรเปลี่ยนเนื่องจาก
                                                </label>
                                                (
                                                <label className="flex items-center gap-1">
                                                    <input type="radio" /> อุดตัน/ดำ
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="radio" /> เสียรูป
                                                </label>
                                                )
                                            </div>
                                        </div>
                                        <div id="checklist11" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>11.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>แบตเตอรี่</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> เติมน้ำกลั่น
                                                </label>

                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> บวม
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> CCA ต่ำ
                                                </label>

                                            </div>
                                        </div>
                                        <div id="checklist12" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>12.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>น้ำมันเบรก/คลัตซ์ (ถ้ามี)</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> พร่องควรเช็กระบบ
                                                </label>

                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ดำ ควรเปลี่ยน
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist13" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>13.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>กรองอากาศ</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /> </div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> สกปรก (ทำความสะอาดเรียบร้อย)
                                                </label>

                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> อุดตันควรเปลี่ยน
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist14" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>14.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>น้ำหล่อเย็น</div>
                                            <div className='border-b border-r border-gray-200 flex items-center px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex gap-1">
                                                    <input type="checkbox" /> ควรเปลี่ยน (ทำความสะอาดเรียบร้อย)
                                                </label>
                                                <div className='flex-col'>
                                                    <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                                                        <input type="radio" />สีเปลี่ยน
                                                    </label>
                                                    <label className="flex items-center gap-1 whitespace-nowrap">
                                                        <input type="radio" />ควรตรวจสอบรอยรั่วซึม
                                                    </label>
                                                </div>
                                            </div>
                                        </div>
                                        <div id="checklist15" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>15.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>น้ำมันเครื่อง</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex gap-1 items-center">
                                                    <input type="checkbox" /> รั่วซึม
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="checkbox" />ขาด/เกิน ควรตรวจสอบระบบ
                                                </label>

                                            </div>
                                        </div>
                                        <div id="checklist16" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>16.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>น้ำมันพวงมาลัยพาวเวอร์</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex gap-1 items-center">
                                                    <input type="checkbox" /> รั่วซึม
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="checkbox" />ควรเปลี่ยน
                                                </label>
                                                (
                                                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                                                    <input type="radio" />สีเปลี่ยน
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />ขาดควรตรวจ
                                                </label>
                                                )
                                            </div>
                                        </div>
                                        <div id="checklist17" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>17.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>น้ำมันเกียร์อัตโนมัติ (ถ้ามี)</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex gap-1 items-center">
                                                    <input type="checkbox" /> รั่วซึม
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="checkbox" />ควรเปลี่ยน
                                                </label>
                                                (
                                                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                                                    <input type="radio" />สีเปลี่ยน
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />ขาดควรตรวจ
                                                </label>
                                                )
                                            </div>
                                        </div>
                                        <div id="checklist18" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>18.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>สายพานหน้าเครื่อง/ลูกรอก</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex gap-1 items-center">
                                                    <input type="checkbox" /> ควรเปลี่ยน
                                                </label>
                                                (
                                                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                                                    <input type="radio" />แตกลายงา/ขาด
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />จมร่อง
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />เสียงดัง
                                                </label>
                                                )
                                            </div>
                                        </div>
                                    </div>

                                    {/* ช่วงล่าง */}
                                    <div className="w-full relative border-t border-gray-400">
                                        <div className='absolute top-0 bottom-0 w-[205px] left-[15px] text-center right-0 bottom-10 h-6 bg-gray-400 text-white text-[11px] font-medium  px-1 rotate-90 origin-[0_0]'>
                                            <span className="-rotate-180 block pb-1 font-medium text-xs">ช่วงล่าง</span>
                                        </div>

                                        <div id="checklist19" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>19.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ลูกปืนล้อ</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> คู่หน้า
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> คู่หลัง
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ควรเปลี่ยน
                                                </label>
                                            </div>
                                        </div>
                                        <div id="checklist20" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>20.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>โช๊คอัพ</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> คู่หน้า
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> คู่หลัง
                                                </label>
                                                <label className="flex items-center gap-1">
                                                    <input type="checkbox" /> ควรเปลี่ยน
                                                </label>
                                                (
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />รั่วซึม
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />อื่นๆ
                                                </label>
                                                )
                                            </div>
                                        </div>
                                        <div id="checklist21" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>21.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ลูกหมากปีกนก</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <div className='flex-col'>
                                                    <div className='flex gap-1'>
                                                        <label className="flex items-center gap-1 mb-1">
                                                            <input type="checkbox" /> บนซ้าย
                                                        </label>
                                                        <label className="flex items-center gap-1">
                                                            <input type="checkbox" /> บนขวา
                                                        </label>
                                                    </div>
                                                    <div className='flex gap-1'>
                                                        <label className="flex items-center gap-1 mb-1">
                                                            <input type="checkbox" /> บนซ้าย
                                                        </label>
                                                        <label className="flex items-center gap-1">
                                                            <input type="checkbox" /> บนขวา
                                                        </label>
                                                    </div>
                                                </div>
                                                <label className="flex items-center gap-1 mx-1">
                                                    <input type="checkbox" /> ควรเปลี่ยน
                                                </label>
                                                <div className="flex-col">
                                                    <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                                                        <input type="radio" />หลวม
                                                    </label>
                                                    <label className="flex items-center gap-1 whitespace-nowrap">
                                                        <input type="radio" />ยางกันหุ้มขาด
                                                    </label>
                                                </div>
                                            </div>
                                        </div>
                                        <div id="checklist22" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>22.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>ลูกหมากบังคับเลี้ยว</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>
                                                <div className='flex-col'>
                                                    <div className='flex gap-1'>
                                                        <label className="flex items-center gap-1 mb-1">
                                                            <input type="checkbox" /> บนซ้าย
                                                        </label>
                                                        <label className="flex items-center gap-1">
                                                            <input type="checkbox" /> บนขวา
                                                        </label>
                                                    </div>
                                                    <div className='flex gap-1'>
                                                        <label className="flex items-center gap-1 mb-1">
                                                            <input type="checkbox" /> บนซ้าย
                                                        </label>
                                                        <label className="flex items-center gap-1">
                                                            <input type="checkbox" /> บนขวา
                                                        </label>
                                                    </div>
                                                </div>
                                                <label className="flex items-center gap-1 mx-1">
                                                    <input type="checkbox" /> ควรเปลี่ยน
                                                </label>
                                                <div className="flex-col">
                                                    <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                                                        <input type="radio" />หลวม
                                                    </label>
                                                    <label className="flex items-center gap-1 whitespace-nowrap">
                                                        <input type="radio" />ยางกันหุ้มขาด
                                                    </label>
                                                </div>
                                            </div>
                                        </div>
                                        <div id="checklist23" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>23.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>เพลาขับ/หน้า/หลัง(ถ้ามี)</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>

                                                <label className="flex items-center gap-1 mx-1">
                                                    <input type="checkbox" /> ควรเปลี่ยน ยางกันฝุ่นขาด
                                                </label>
                                                <label className="flex items-center gap-1 mx-1">
                                                    <input type="checkbox" /> ควรซ่อม เนื่องจากเสียงดัง
                                                </label>

                                            </div>
                                        </div>
                                        <div id="checklist24" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>24.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>กากบาทเพลากลาง/ลูกปืน</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>

                                                <label className="flex items-center gap-1 mx-1">
                                                    <input type="checkbox" /> ควรเปลี่ยน
                                                </label>
                                                (
                                                <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                                                    <input type="radio" />หลวม
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />เสียรูป
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />ดัง
                                                </label>
                                                )

                                            </div>
                                        </div>
                                        <div id="checklist25" className="flex text-[10px] ml-4">
                                            <div className='bg-green-50 px-1 py-0.75 w-[3ch]'>25.</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis'>บูชต่างๆ</div>
                                            <div className='border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]'><input type="checkbox" /></div>
                                            <div className='border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]'>

                                                <label className="flex items-center gap-1 mx-1">
                                                    <input type="checkbox" /> ควรเปลี่ยน
                                                </label>
                                                (
                                                <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                                                    <input type="radio" />หลวม
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />เสียรูป
                                                </label>
                                                <label className="flex items-center gap-1 whitespace-nowrap">
                                                    <input type="radio" />ดัง
                                                </label>
                                                )

                                            </div>
                                        </div>
                                    </div>
                                </div>
                                {/* Note */}
                                <div className="-mt-2 bg-green-600 text-white p-2 text-[10px]">
                                    <div className="flex items-start gap-2">
                                        <label className="flex items-center gap-1 mx-1">
                                            <input type="checkbox" /> ยินยอมให้ใช้ข้อมูลส่วนบุคคลของท่านเพื่อประโยชน์
                                            ต่อการรับประกันการบริการและสิทธิประโยชน์ทางการตลาด
                                        </label>
                                        <label className="flex items-center gap-1 mx-1 whitespace-nowrap">
                                            <input type="checkbox" /> ไม่ยินยอม
                                        </label>
                                    </div>
                                </div>

                            </div>
                            {/* Right Column - Service Sections with Price Columns */}
                            <div className="col-span-5 space-y-2">
                                <div className="grid grid-cols-12 gap-0">
                                    {/* Service Items Column */}
                                    <div className="col-span-12 space-y-0">
                                        {/* TYRE Section */}
                                        <div className="border border-gray-400 p-0">
                                            <div className='flex'>
                                                <div className="bg-green-600 text-white text-center text-[12px] px-1 py-3.5 flex flex-grow">
                                                    ข้อมูลการสั่งซื้อ / สั่งซ่อม
                                                </div>
                                                <div className="text-[8px] py-1 text-white text-center bg-green-500 w-[6ch]">จำนวน</div>
                                                <div className="text-[8px] p-1 text-white bg-gray-600 text-center">ราคา/หน่วย</div>
                                                <div className="text-[8px] p-1 text-white bg-orange-600 w-[45px] text-center">ราคารวม</div>
                                            </div>
                                            {/* ยาง tyre */}
                                            <div>
                                                <div className="topicSection flex">
                                                </div>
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
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" /> ยาง
                                                        </label>
                                                        <div className='grid grid-cols-2 gap-0.5 text-[6px]'>
                                                            <div className="flex flex-col gap-0.5">
                                                                <div className="flex border border-gray-200 p-1 border-gray-200">หน้า : <input type="text" className="w-[55px] text-center" placeholder='ขนาด/ยี่ห้อ/รุ่น' /></div>
                                                                <div className="flex border border-gray-200 p-1 border-gray-200">หลัง : <input type="text" className="w-[55px] text-center" placeholder='ขนาด/ยี่ห้อ/รุ่น' /></div>
                                                            </div>
                                                            <div className="flex flex-col gap-0.5 relative">
                                                                <div className="flex gap-0.5">
                                                                    <div className="flex border border-gray-200 p-1 border-gray-200"><input type="text" className="w-full text-start" placeholder='หน้าซ้าย' /></div>
                                                                    <div className="flex border border-gray-200 p-1 border-gray-200"><input type="text" className="w-full text-end" placeholder='หน้าขวา' /></div>
                                                                </div>
                                                                <span className="text-[6px] bg-black px-1 py-0 z-9 top-[50%] left-[50%] -translate-x-[50%] -translate-y-[50%]  text-white absolute">DOT</span>
                                                                <div className="flex gap-0.5">
                                                                    <div className="flex border border-gray-200 p-1 border-gray-200"><input type="text" className="w-full text-start" placeholder='หลังซ้าย' /></div>
                                                                    <div className="flex border border-gray-200 p-1 border-gray-200"><input type="text" className="w-full text-end" placeholder='หลังขวา' /></div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>

                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />สลับยาง/ถ่วงล้อ
                                                        </label>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />แม๊ก
                                                        </label>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />กระทะ
                                                        </label>
                                                        <label className="flex items-center gap-1 text-[6px]">
                                                            <input type="radio" /> 2 ล้อ
                                                            <input type="radio" /> 4 ล้อ
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ตั้งศูนย์
                                                        </label>

                                                        <label className="flex items-center gap-1 text-[6px]">
                                                            <input type="radio" /> 2 ล้อ
                                                            <input type="radio" /> 4 ล้อ
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ถอดใส่ยาง
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ปะยาง
                                                        </label>
                                                        <label className="flex items-center gap-1 text-[6px]">
                                                            <input type="radio" />ดอกเห็ด PRP
                                                            <input type="radio" /> แผ่นปะ
                                                            <input type="radio" />ใยไหม
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />จุ๊บ
                                                        </label>
                                                        <label className="flex items-center gap-1 text-[6px]">
                                                            <input type="radio" />เหล็ก
                                                            <input type="radio" />ยาง
                                                            <input type="radio" />เซนเซอร์
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ยางเก่า
                                                        </label>
                                                        <label className="flex items-center gap-1 text-[6px]">
                                                            <input type="radio" />นำกลับ
                                                            <input type="radio" />ทิ้งไว้ที่ร้าน
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />เติมลม
                                                        </label>
                                                        <label className="flex items-center gap-1 text-[6px]">
                                                            <input type="radio" />ธรรมดา
                                                            <input type="radio" />ไนโตรเจน
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ขันปอนด์ล้อ
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                            </div>

                                            {/* บำรุงรักษา */}
                                            <div>
                                                <div className="topicSection flex">
                                                </div>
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
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />น้ำมันเครื่อง
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ/รุ่น/เบอร์' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ไส้กรองน้ำมันเครื่อง
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ไส้กรองอากาศ
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ไส้กรองแอร์
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />น้ำมันเกียร์
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />น้ำมันเฟืองท้าย
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                            </div>

                                            {/* ระบบเบรก */}
                                            <div>
                                                <div className="topicSection flex">
                                                </div>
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
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ผ้าเบรกหน้า
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ/รุ่น' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ผ้าเบรกหลัง
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ/รุ่น' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ตรวจเช็กทำความสะอาดเบรก
                                                        </label>
                                                        <label className="flex items-center gap-1 text-[6px]">
                                                            <input type="radio" />น้ำยาล้างเบรก
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <div className="grid grids-col-2 gap-2">
                                                            <div className="flex">
                                                                <label className="flex items-center gap-1 mr-2">
                                                                    <input type="checkbox" />เจียจาน
                                                                </label>
                                                                <label className="flex items-center gap-1 text-[6px] mr-2">
                                                                    <input type="radio" />หน้า
                                                                </label>
                                                                <label className="flex items-center gap-1 text-[6px]">
                                                                    <input type="radio" />หลัง
                                                                </label>
                                                            </div>
                                                            <div className="flex">
                                                                <label className="flex items-center gap-1 mr-2">
                                                                    <input type="checkbox" />เปลี่ยนจาน
                                                                </label>
                                                                <label className="flex items-center gap-1 text-[6px] mr-2">
                                                                    <input type="radio" />หน้า
                                                                </label>
                                                                <label className="flex items-center gap-1 text-[6px]">
                                                                    <input type="radio" />หลัง
                                                                </label>
                                                            </div>
                                                        </div>


                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />น้ำมันเบรก DOT
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                            </div>

                                            {/* ระบบไฟฟ้า */}
                                            <div>
                                                <div className="topicSection flex">
                                                </div>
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
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />แบตเตอรี่
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />น้ำกลั่น
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />หลอดไฟ
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />ใบปัดน้ำฝน
                                                        </label>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                            </div>

                                            {/* ช่วงล่าง */}
                                            <div>
                                                <div className="topicSection flex">
                                                </div>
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
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />โช๊คอัพหน้า
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ/รุ่น' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                                <div className="flex w-full text-[8px] ">
                                                    <div className='flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75'>
                                                        <label className="flex items-center gap-1 mr-2">
                                                            <input type="checkbox" />โช๊คอัพหลัง
                                                        </label>
                                                        <div className=" p-0.75 flex flex-grow"> <input type="text" className="w-full text-center border-b border-gray-200" placeholder='ยี่ห้อ/รุ่น' /></div>
                                                    </div>
                                                    <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-center border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                    <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75"><input type="text" className="w-full text-end border-b border-gray-200" placeholder='' /></div>
                                                </div>
                                            </div>


                                        </div>

                                        {/* Total */}
                                        <div className="flex w-full justify-end items-end bg-yellow-400 text-center text-xs font-bold px-3 py-0.5">
                                            <span className="whitespace-nowrap">  จำนวนเงินรวมทั้งสิ้น (บาท)</span>
                                            <span className="whitespace-nowrap"> <input type="text" className="w-full text-end border-b text-3xl border-yellow-500" placeholder='0.00' /> </span>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>

                        {/* Footer - Signatures */}
                        <div className="grid grid-cols-2 text-[10px]">
                            <div className="flex w-full justify-center items-center p-2">
                                <div className="grid grid-cols-2 gap-0 w-full">
                                    <div>
                                        <div className="w-full border border-gray-200 flex flex-col px-0.75 py-2 justify-center items-center">
                                            <input type="text" className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2" placeholder='' />
                                            ลงชื่อลูกค้า /เจ้าของรถ
                                            <div className='flex whitespace-nowrap'>
                                                เวลา
                                                <input type="text" className="w-[90%] text-center border-b border-gray-200" placeholder='' />
                                                น.
                                            </div>
                                        </div>
                                        <div className="w-full border border-gray-200 flex flex-col px-0.75 py-2 justify-center items-center">
                                            <input type="text" className="w-[90%] text-center border-b border-gray-200 mb-1 mt-2" placeholder='' />
                                            ลงชื่อผู้ออกใบรับรถ
                                            <div className='flex whitespace-nowrap'>
                                                เวลา
                                                <input type="text" className="w-[90%] text-end border-b border-gray-200" placeholder='' />
                                                น.
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <div className="w-full border border-gray-200 flex flex-col p-0.75 py-2 justify-center items-center">
                                            <input type="text" className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2" placeholder='' />
                                            ลงชื่อลูกค้าผู้รับรถ
                                            <div className='flex whitespace-nowrap'>
                                                เวลา
                                                <input type="text" className="w-[90%] text-center border-b border-gray-200" placeholder='' />
                                                น.
                                            </div>
                                        </div>
                                        <div className="w-full border border-gray-200 flex flex-col p-0.75 justify-center items-center">
                                            <div className="flex justify-center">
                                                <div className="w-full flex flex-col p-0.75 justify-center items-center">
                                                    <input type="text" className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2" placeholder='' />
                                                    ผู้ปฏิบัติงาน
                                                    <div className='flex whitespace-nowrap'>
                                                        เวลา
                                                        <input type="text" className="w-[90%] text-center border-b border-gray-200" placeholder='' />
                                                        น.
                                                    </div>
                                                </div>
                                                <div className="w-full flex flex-col p-0.75 justify-center items-center">
                                                    <input type="text" className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2" placeholder='' />
                                                    ผู้ตรวจสอบงาน
                                                    <div className='flex whitespace-nowrap'>
                                                        เวลา
                                                        <input type="text" className="w-[90%] text-center border-b border-gray-200" placeholder='' />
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
                                    <div className="flex justify-end text-white pr-2">
                                        เอกสารสำหรับช่าง
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer - Signatures */}

                    </div>
                </div>
            </div>
        </div>
    );
}
