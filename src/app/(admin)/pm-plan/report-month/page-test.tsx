'use client';
import * as React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from "@/components/ui/button/Button";
import Label from "@/components/form/Label";
import Select2 from '@/components/ui/select/Select2';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from "@/context/auth/AuthContext";

dayjs.extend(buddhistEra);
dayjs.locale('th');

export default function PMPlanReportMonthPage() {
    const router = useRouter();
    const { user } = useAuth();

    // State for search form - ตั้งค่าเดือนปัจจุบันเป็นค่าเริ่มต้น
    const [searchParams, setSearchParams] = useState({
        partId: '', // เลือกฝ่าย
        checksheetId: '', // เลือกเช็คชีท
        planId: '', // เลือกแผน PM
        monthYear: dayjs().format('YYYY-MM'), // เลือกเดือน/ปี - ตั้งค่าเป็นเดือนปัจจุบัน
    });

    // State for dropdown options
    const [partOptions, setPartOptions] = useState<{ value: string; label: string }[]>([]);
    const [checksheetOptions, setChecksheetOptions] = useState<{ value: string; label: string }[]>([]);
    const [pmPlanOptions, setPmPlanOptions] = useState<{ value: string; label: string }[]>([]);
    
    // Store full PM plan data for display
    const [pmPlanDataMap, setPmPlanDataMap] = useState<Map<string, any>>(new Map());

    // State for search result data
    const [searchResult, setSearchResult] = useState<{
        company: string;
        equipmentType: string;
        equipment: string;
        location: string;
        checksheetName: string;
        part: string;
        department: string;
    } | null>(null);

    // State for month/year picker
    const [monthYearPickerOpen, setMonthYearPickerOpen] = useState(false);
    const monthYearInputRef = useRef<HTMLInputElement>(null);
    const monthYearPickerRef = useRef<HTMLDivElement>(null);

    // Fetch part (ฝ่าย) options
    const fetchPartOptions = useCallback(async () => {
        try {
            // Get company ID from user or use default
            const companyId = user?.company_id || '';
            if (!companyId) {
                console.warn('No company ID available');
                return;
            }

            const response = await callApi<any>(`/v1/select/partsBycompany/${companyId}`, 'POST');
            if (response && Array.isArray(response) && response.length > 0) {
                const options = response.map((item: any) => ({
                    value: item.id,
                    label: item.text,
                }));
                setPartOptions(options);
            } else {
                setPartOptions([]);
            }
        } catch (error: any) {
            console.error('Error fetching part options:', error);
            setPartOptions([]);
        }
    }, [user?.company_id]);

    // Fetch checksheet options
    const fetchChecksheetOptions = useCallback(async () => {
        try {
            const response = await callApi<any>('/v1/select/pm-check-sheet', 'POST');
            if (response && Array.isArray(response) && response.length > 0) {
                const options = response.map((item: any) => ({
                    value: item.checksheet_id,
                    label: item.checksheet_name,
                }));
                setChecksheetOptions(options);
            } else {
                setChecksheetOptions([]);
            }
        } catch (error: any) {
            console.error('Error fetching checksheet options:', error);
            setChecksheetOptions([]);
        }
    }, []);

    // Fetch PM plan options (with plan code | equipment name)
    // ดึงข้อมูลแผน PM ตาม part_id และ checksheet_id ที่เลือก
    const fetchPmPlanOptions = useCallback(async () => {
        // ต้องมี part_id และ checksheet_id ก่อนถึงจะดึงข้อมูลได้
        if (!searchParams.partId || !searchParams.checksheetId) {
            setPmPlanOptions([]);
            return;
        }

        try {
            // ใช้ API list-plan-equipments เพื่อดึงข้อมูลแผน PM
            const params = new URLSearchParams({
                page: '1',
                per_page: '-1', // ดึงข้อมูลทั้งหมด
            });

            // เพิ่ม filter ตาม part_id และ checksheet_id ถ้ามี
            if (searchParams.partId) {
                params.append('part_id', searchParams.partId);
            }
            if (searchParams.checksheetId) {
                params.append('checksheet_id', searchParams.checksheetId);
            }

            const response = await callApi<any>(
                `/v1/maintenance-plan/list-plan-equipments?${params.toString()}`,
                'GET'
            );
            
            if (response && response.data && Array.isArray(response.data)) {
                // ใช้ Set เพื่อกรองข้อมูลที่ซ้ำกัน (กรองตาม plan_id)
                const uniquePlans = new Map();
                const planDataMap = new Map();
                response.data.forEach((item: any) => {
                    if (item.plan_id && !uniquePlans.has(item.plan_id)) {
                        uniquePlans.set(item.plan_id, {
                            value: item.plan_id,
                            label: `${item.pm_no || ''} | ${item.EquipDescription || ''}`.trim(),
                        });
                        // เก็บข้อมูลเต็มเพื่อใช้แสดงใน card
                        planDataMap.set(item.plan_id, item);
                    }
                });
                setPmPlanOptions(Array.from(uniquePlans.values()));
                setPmPlanDataMap(planDataMap);
            } else {
                setPmPlanOptions([]);
                setPmPlanDataMap(new Map());
            }
        } catch (error: any) {
            console.error('Error fetching PM plan options:', error);
            setPmPlanOptions([]);
        }
    }, [searchParams.partId, searchParams.checksheetId]);

    // Fetch options on component mount
    useEffect(() => {
        fetchPartOptions();
        fetchChecksheetOptions();
    }, [fetchPartOptions, fetchChecksheetOptions]);

    // Fetch PM plan options when part_id or checksheet_id changes
    useEffect(() => {
        fetchPmPlanOptions();
    }, [fetchPmPlanOptions]);

    // Format month/year for display
    const formatMonthYear = (date: dayjs.Dayjs | null): string => {
        if (!date) return '';
        const thMonths = [
            'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
            'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
        ];
        const month = thMonths[date.month()];
        const year = parseInt(date.format('YYYY')) + 543;
        return `${month} ${year}`;
    };

    // Handle month/year select
    const handleMonthYearSelect = (date: dayjs.Dayjs) => {
        const formatted = formatMonthYear(date);
        setSearchParams((prev) => ({
            ...prev,
            monthYear: date.format('YYYY-MM'), // Store as YYYY-MM for API
        }));
        setMonthYearPickerOpen(false);
    };

    // Handle search
    const handleSearch = () => {
        // ดึงข้อมูลจาก options และ plan data
        const selectedPart = partOptions.find(opt => opt.value === searchParams.partId);
        const selectedChecksheet = checksheetOptions.find(opt => opt.value === searchParams.checksheetId);
        const planData = pmPlanDataMap.get(searchParams.planId);
        
        // Mockup ข้อมูลที่ค้นหาได้ (สมมุติว่าเจอข้อมูล)
        setSearchResult({
            company: 'ผาทองทุ่งสง จำกัด',
            equipmentType: planData?.equipType_code && planData?.equipType_name 
                ? `${planData.equipType_code} - ${planData.equipType_name}` 
                : '...',
            equipment: planData?.EquipDescription || planData?.EquipID || '...',
            location: planData?.locName || '...',
            checksheetName: selectedChecksheet?.label || planData?.checksheet_name || '...',
            part: selectedPart?.label || planData?.part_name || '...',
            department: planData?.department_name || '...',
        });
        
        console.log('Search params:', searchParams);
    };

    // Handle reset
    const handleReset = () => {
        setSearchParams({
            partId: '',
            checksheetId: '',
            planId: '',
            monthYear: dayjs().format('YYYY-MM'), // Reset to current month
        });
        setSearchResult(null);
    };

    // Close month/year picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (monthYearPickerOpen) {
                const clickedOnPicker = monthYearPickerRef.current?.contains(event.target as Node);
                const clickedOnInput = monthYearInputRef.current?.contains(event.target as Node);

                if (!clickedOnPicker && !clickedOnInput) {
                    setMonthYearPickerOpen(false);
                }
            }
        };

        if (monthYearPickerOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [monthYearPickerOpen]);

    // Position month/year picker
    useEffect(() => {
        if (!monthYearPickerOpen) return;

        const positionPicker = () => {
            const pickerElement = monthYearPickerRef.current;
            const inputElement = monthYearInputRef.current;

            if (pickerElement && inputElement) {
                const inputRect = inputElement.getBoundingClientRect();
                pickerElement.style.top = `${inputRect.bottom}px`;
                pickerElement.style.left = `${inputRect.left}px`;
            }
        };

        positionPicker();
        window.addEventListener('resize', positionPicker);
        window.addEventListener('scroll', positionPicker, true);

        return () => {
            window.removeEventListener('resize', positionPicker);
            window.removeEventListener('scroll', positionPicker, true);
        };
    }, [monthYearPickerOpen]);

    return (
        <div>
            <PageBreadCrumb
                pageTitle="รายงานรายเดือน"
                pageName={['วางแผนการบำรุงรักษา', 'รายงานรายเดือน']}
                paths={['', '/pm-plan', '/pm-plan/report-month']}
            />

            {/* Search Form */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">ค้นหาข้อมูล</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* เลือกฝ่าย */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกฝ่าย <span className="text-red-500">*</span>
                        </Label>
                        <Select2
                            options={partOptions}
                            value={searchParams.partId}
                            onChange={(value) => {
                                setSearchParams((prev) => ({ 
                                    ...prev, 
                                    partId: value,
                                    planId: '' // Reset plan when part changes
                                }));
                            }}
                            placeholder="เลือกฝ่าย"
                            isSearchable={true}
                            required={false}
                        />
                    </div>

                    {/* เลือกเช็คชีท */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกเช็คชีท <span className="text-red-500">*</span>
                        </Label>
                        <Select2
                            options={checksheetOptions}
                            value={searchParams.checksheetId}
                            onChange={(value) => {
                                setSearchParams((prev) => ({ 
                                    ...prev, 
                                    checksheetId: value,
                                    planId: '' // Reset plan when checksheet changes
                                }));
                            }}
                            placeholder="เลือกเช็คชีท"
                            isSearchable={true}
                            required={false}
                        />
                    </div>

                    {/* เลือกแผน PM */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกแผน PM <span className="text-red-500">*</span>
                        </Label>
                        <Select2
                            options={pmPlanOptions}
                            value={searchParams.planId}
                            onChange={(value) => setSearchParams((prev) => ({ ...prev, planId: value }))}
                            placeholder={
                                !searchParams.partId || !searchParams.checksheetId
                                    ? "กรุณาเลือกฝ่ายและเช็คชีทก่อน"
                                    : "เลือกแผน PM (แสดงรหัสแผน | ชื่ออุปกรณ์)"
                            }
                            isSearchable={true}
                            required={false}
                            disabled={!searchParams.partId || !searchParams.checksheetId}
                        />
                    </div>

                    {/* เลือกเดือน/ปี */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกเดือน/ปี <span className="text-red-500">*</span>
                        </Label>
                        <div className="relative">
                            <input
                                ref={monthYearInputRef}
                                type="text"
                                value={searchParams.monthYear ? formatMonthYear(dayjs(searchParams.monthYear + '-01')) : ''}
                                readOnly
                                onClick={() => setMonthYearPickerOpen(true)}
                                placeholder="เลือกเดือน/ปี"
                                className="w-full rounded-lg border border-gray-300 !bg-white px-4 py-3 text-sm cursor-pointer dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                            <div
                                className="calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer"
                                onClick={() => setMonthYearPickerOpen(true)}
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="20"
                                    height="20"
                                    fill="currentColor"
                                    viewBox="0 0 16 16"
                                >
                                    <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-end gap-3">
                        <Button
                            type="button"
                            variant="primary"
                            onClick={handleSearch}
                            className="primary-root text-white px-6 py-2.5"
                        >
                            <svg
                                className="w-5 h-5 mr-2 inline-block"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                            ค้นหา
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleReset}
                            className="px-6 py-2.5 !bg-orange-500 !text-white"
                        >
                            ล้างข้อมูล
                        </Button>
                    </div>
                </div>

                {/* Search Result Card */}
                {searchResult && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mt-6 border border-gray-200 dark:border-gray-700">
                        <div className="flex flex-col gap-2 text-sm">
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">บริษัท :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.company}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ประเภทอุปกรณ์ :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.equipmentType}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">อุปกรณ์ :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.equipment}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ตำแหน่งที่ตั้ง :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.location}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ชื่อเช็คชีท :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.checksheetName}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ฝ่าย :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.part}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">แผนก :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.department}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Inspection Table Card */}
                {searchResult && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mt-6 border border-gray-200 dark:border-gray-700">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-700">
                                        <th className="border border-gray-300 dark:border-gray-600 px-2 py-2 text-center font-medium text-gray-900 dark:text-white sticky left-0 z-20 bg-gray-50 dark:bg-gray-700 shadow-[2px_0_4px_rgba(0,0,0,0.1)] w-[50px]">ที่</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-left font-medium text-gray-900 dark:text-white min-w-[200px] sticky left-[50px] z-20 bg-gray-50 dark:bg-gray-700 shadow-[2px_0_4px_rgba(0,0,0,0.1)]">รายการ</th>
                                        {/* 31 วัน */}
                                        {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                                            <th key={day} className="border border-gray-300 dark:border-gray-600 px-1 py-2 text-center font-medium text-gray-900 dark:text-white w-8">
                                                {day}
                                            </th>
                                        ))}
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-left font-medium text-gray-900 dark:text-white min-w-[120px]">วิธีการ</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-left font-medium text-gray-900 dark:text-white min-w-[100px]" style={{ position: 'static' }}>มาตราฐานการตรวจ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {/* Mockup data rows */}
                                    {[
                                        { item: 'สายพานลำเลียง', method: 'ดูด้วยตา', standard: 'ไม่มีรอยฉีกขาด', checkedDays: [6, 7, 15, 21, 30] },
                                        { item: 'เรือ', method: 'ดูด้วยตา', standard: 'ไม่มีรอยร้าว', checkedDays: Array.from({ length: 30 }, (_, i) => i + 1) },
                                        { item: 'มอเตอร์', method: 'ดูด้วยตา', standard: 'ไม่มีรอยรั่วซึม', checkedDays: [1, 5, 10, 15, 20, 25, 30] },
                                        { item: 'มูเล่ย์หัวคอนเวย์', method: 'ดูด้วยตา', standard: 'ไม่มีแตกชำรุด', checkedDays: [3, 8, 13, 18, 23, 28] },
                                        { item: 'สายพานร่อง', method: 'ใช้มือหมุน', standard: 'ต้องตึงไม่นึกขาด', checkedDays: [2, 9, 16, 23, 30] },
                                        { item: 'เกียร์ทด', method: 'ดูด้วยตา', standard: 'ไม่มีรอยรั่วซึม', checkedDays: [4, 11, 18, 25] },
                                        { item: 'ลูกกลิ้งกลับ', method: 'ดูด้วยตา', standard: 'ไม่มีรอยร้าว', checkedDays: [7, 14, 21, 28] },
                                        { item: 'ลูกกลิ้งลำเลียงบนคอนเวย์', method: 'ดูด้วยตา', standard: 'ไม่มีรอยฉีกขาด', checkedDays: [1, 8, 15, 22, 29] },
                                        { item: 'ขารับลูกกลิ้ง', method: 'ดูด้วยตา', standard: 'ไม่มีรอยร้าว', checkedDays: [5, 12, 19, 26] },
                                        { item: 'ลูกกลิ้งลำเลียงบนสวมยาง', method: 'ดูด้วยตา', standard: 'ไม่มีรอยฉีกขาด', checkedDays: [6, 13, 20, 27] },
                                        { item: 'มูเล่ย์ท้ายคอนเวย์', method: 'ดูด้วยตา', standard: 'ไม่มีรอยร้าว', checkedDays: [2, 9, 16, 23, 30] },
                                        { item: 'ลูกปืนตุ๊กตา', method: 'อัดจารบี', standard: 'มีจารบีหล่อลื่น', checkedDays: Array.from({ length: 30 }, (_, i) => i + 1) },
                                    ].map((row, index) => (
                                        <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                            <td className="border border-gray-300 dark:border-gray-600 px-2 py-2 text-center text-gray-900 dark:text-white sticky left-0 z-20 bg-white dark:bg-gray-800 shadow-[2px_0_4px_rgba(0,0,0,0.1)] w-[50px]">
                                                {index + 1}
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white sticky left-[50px] z-20 bg-white dark:bg-gray-800 shadow-[2px_0_4px_rgba(0,0,0,0.1)]">
                                                {row.item}
                                            </td>
                                            {/* 31 วัน */}
                                            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                                                <td key={day} className="border border-gray-300 dark:border-gray-600 px-1 py-2 text-center">
                                                    {row.checkedDays.includes(day) ? (
                                                        <div className="w-3 h-3 bg-black dark:bg-white rounded-full mx-auto"></div>
                                                    ) : (
                                                        <span className="text-gray-300 dark:text-gray-600">-</span>
                                                    )}
                                                </td>
                                            ))}
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white">
                                                {row.method}
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white" style={{ position: 'static' }}>
                                                {row.standard}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Month/Year Picker Popup */}
            {monthYearPickerOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        ref={monthYearPickerRef}
                        className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'fixed', minWidth: '260px' }}
                    >
                        <MonthPicker
                            onSelect={handleMonthYearSelect}
                            initialDate={searchParams.monthYear ? dayjs(searchParams.monthYear + '-01') : dayjs()}
                        />
                    </div>,
                    document.body,
                )}
        </div>
    );
}

// Month Picker Component
function MonthPicker({
    onSelect,
    initialDate,
}: {
    onSelect: (date: dayjs.Dayjs) => void;
    initialDate?: dayjs.Dayjs;
}) {
    const [cur, setCur] = useState(initialDate || dayjs());
    const monthsShort = [
        'ม.ค.',
        'ก.พ.',
        'มี.ค.',
        'เม.ย.',
        'พ.ค.',
        'มิ.ย.',
        'ก.ค.',
        'ส.ค.',
        'ก.ย.',
        'ต.ค.',
        'พ.ย.',
        'ธ.ค.',
    ];

    const monthsFull = [
        'มกราคม',
        'กุมภาพันธ์',
        'มีนาคม',
        'เมษายน',
        'พฤษภาคม',
        'มิถุนายน',
        'กรกฎาคม',
        'สิงหาคม',
        'กันยายน',
        'ตุลาคม',
        'พฤศจิกายน',
        'ธันวาคม',
    ];

    return (
        <div className="select-none w-[260px]">
            {/* ปี */}
            <div className="flex justify-between items-center mb-2">
                <button
                    type="button"
                    data-calendar-nav="prev"
                    onClick={() => setCur(cur.subtract(1, 'year'))}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <ChevronLeft />
                </button>
                <span className="font-medium">{parseInt(cur.format('YYYY')) + 543}</span>
                <button
                    type="button"
                    data-calendar-nav="next"
                    onClick={() => setCur(cur.add(1, 'year'))}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <ChevronRight />
                </button>
            </div>

            {/* ตารางเดือน */}
            <div className="grid grid-cols-3 gap-2">
                {monthsShort.map((label, i) => (
                    <div
                        key={i}
                        title={monthsFull[i]}
                        onClick={() => onSelect(cur.month(i))}
                        className="cursor-pointer rounded px-2 py-1 text-center hover:bg-blue-100 dark:hover:bg-blue-900"
                    >
                        {label}
                    </div>
                ))}
            </div>
        </div>
    );
}

function ChevronLeft() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
        >
            <path
                fillRule="evenodd"
                d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
            />
        </svg>
    );
}

function ChevronRight() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
        >
            <path
                fillRule="evenodd"
                d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
            />
        </svg>
    );
}