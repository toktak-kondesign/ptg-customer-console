'use client';
import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { createPortal } from 'react-dom';
import Image from "next/image";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
import Label from "@/components/form/Label";
import Select2 from "@/components/ui/select/Select2";
import Select, { MultiValue } from 'react-select';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi from "@/services/api";


// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface CheckupHistoryApiResponse {
    total: number;
    perPage: number | null;
    page: number | null;
    data: CheckupHistoryApiItem[];
}

interface CheckupHistoryApiItem {
    plan_id: string;
    pm_no: string;
    checkup_date: string;
    EquipID: string;
    EquipDescription: string;
    equipType_id: string;
    equipType_code: string;
    checksheet_id: string;
    qty_normal: number;
    qty_abnormal: number;
    qty_na: number;
    qty_all: number;
    pm_status_id: number;
    remark: string;
    recorder: string | null;
    operator: string | null;
    plan_date: string;
    equipType_name: string;
    locName: string | null;
    checksheet_name: string;
    recorder_name: string | null;
    operator_name: string | null;
    pass_status: string;
}

interface CheckupHistoryData extends RowData {
    id: number;
    planId: string;
    workOrderNo: string;
    checkupDate: string;
    equipmentCode: string;
    equipmentName: string;
    equipmentType: string;
    location: string;
    checksheetName: string;
    passedItems: number;
    totalItems: number;
    status: string;
    performedBy: string;
}

export default function PMPCheckupHistory() {
    // State for search form
    const [searchParams, setSearchParams] = useState({
        searchTerm: '',
        equipmentType: '',
        startDate: '',
        endDate: '',
        status: ''
    });

    const [startCalendarOpen, setStartCalendarOpen] = useState(false);
    const [endCalendarOpen, setEndCalendarOpen] = useState(false);
    const startCalendarRef = useRef<HTMLDivElement>(null);
    const endCalendarRef = useRef<HTMLDivElement>(null);
    const startDateInputRef = useRef<HTMLInputElement>(null);
    const endDateInputRef = useRef<HTMLInputElement>(null);

    // State for checkup history data
    const [checkupHistory, setCheckupHistory] = useState<CheckupHistoryData[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Equipment type options
    const [equipmentTypeOptions, setEquipmentTypeOptions] = useState<{ value: string; label: string }[]>([]);

    // Map API response to CheckupHistoryData
    const mapDataToCheckupHistory = (apiItems: CheckupHistoryApiItem[]): CheckupHistoryData[] => {
        return apiItems.map((item, index) => ({
            id: index + 1,
            planId: item.plan_id || '',
            workOrderNo: item.pm_no || '',
            checkupDate: item.checkup_date || '',
            equipmentCode: item.EquipID || '',
            equipmentName: item.EquipDescription || '',
            equipmentType: `${item.equipType_code || ''} - ${item.equipType_name || ''}`.trim(),
            location: item.locName || '-',
            checksheetName: item.checksheet_name || '',
            passedItems: (item.qty_normal || 0) + (item.qty_na || 0),
            totalItems: item.qty_all || 0,
            status: String(item.pm_status_id || 1), // 1=รอดำเนินการตามแผน, 2=ดำเนินการเรียบร้อย, 3=ไม่ได้ดำเนินการ
            performedBy: item.recorder_name || item.operator_name || '-'
        }));
    };

    // Fetch checkup history data
    const fetchCheckupHistory = async () => {
        setIsLoading(true);
        try {
            const response = await callApi<CheckupHistoryApiResponse>(
                '/v1/maintenance-plan/history-check-sheet',
                'GET'
            );

            if (response && response.data && Array.isArray(response.data)) {
                const mappedData = mapDataToCheckupHistory(response.data);
                setCheckupHistory(mappedData);
            } else {
                setCheckupHistory([]);
            }
        } catch (error) {
            console.error('Error fetching checkup history:', error);
            setCheckupHistory([]);
        } finally {
            setIsLoading(false);
        }
    };

    // Fetch equipment type options
    const fetchSelectEquipType = async () => {
        try {
            const response = await callApi<any>('/v1/select/equipType', 'POST');
            if (response && response.length > 0) {
                const optionsEquipType = response.map((item: any) => ({
                    value: item.id,
                    label: `${item.code}-${item.text}`
                }));
                setEquipmentTypeOptions(optionsEquipType);
            }
        } catch (error) {
            console.error('Error fetching equipment types:', error);
        }
    };

    // Fetch data on component mount
    useEffect(() => {
        fetchCheckupHistory();
        fetchSelectEquipType();
    }, []);

    // Handle search
    const handleSearch = async () => {
        setIsLoading(true);
        try {
            // Build query parameters
            const queryParams = new URLSearchParams();
            if (searchParams.searchTerm) {
                queryParams.append('search', searchParams.searchTerm);
            }
            if (searchParams.equipmentType) {
                queryParams.append('equipment_type', searchParams.equipmentType);
            }
            if (searchParams.startDate) {
                // Convert Buddhist date to ISO format for API
                const isoStartDate = convertBuddhistToISO(searchParams.startDate);
                if (isoStartDate) {
                    queryParams.append('start_date', isoStartDate);
                }
            }
            if (searchParams.endDate) {
                // Convert Buddhist date to ISO format for API
                const isoEndDate = convertBuddhistToISO(searchParams.endDate);
                if (isoEndDate) {
                    queryParams.append('end_date', isoEndDate);
                }
            }
            if (searchParams.status) {
                queryParams.append('status', searchParams.status);
            }

            const queryString = queryParams.toString();
            const url = queryString
                ? `/v1/maintenance-plan/history-check-sheet?${queryString}`
                : '/v1/maintenance-plan/history-check-sheet';

            const response = await callApi<CheckupHistoryApiResponse>(url, 'GET');

            if (response && response.data && Array.isArray(response.data)) {
                const mappedData = mapDataToCheckupHistory(response.data);
                setCheckupHistory(mappedData);
            } else {
                setCheckupHistory([]);
            }
        } catch (error) {
            console.error('Error searching checkup history:', error);
            setCheckupHistory([]);
        } finally {
            setIsLoading(false);
        }
    };

    // Handle reset
    const handleReset = () => {
        setSearchParams({
            searchTerm: '',
            equipmentType: '',
            startDate: '',
            endDate: '',
            status: ''
        });
        // Fetch all data after reset
        fetchCheckupHistory();
    };

    // Format date as Buddhist Era (BE)
    const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
        if (!date) return '';
        return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
    };

    // Convert Buddhist date string to ISO date string for API
    const convertBuddhistToISO = (buddhistDateStr: string): string | null => {
        if (!buddhistDateStr || buddhistDateStr.trim() === '') return null;

        try {
            // Manual parsing for Buddhist date format: "DD MMMM BBBB"
            // Example: "03 ตุลาคม 2568" -> "2025-10-03"

            // Thai month names mapping
            const thaiMonths: { [key: string]: number } = {
                'มกราคม': 1, 'กุมภาพันธ์': 2, 'มีนาคม': 3, 'เมษายน': 4,
                'พฤษภาคม': 5, 'มิถุนายน': 6, 'กรกฎาคม': 7, 'สิงหาคม': 8,
                'กันยายน': 9, 'ตุลาคม': 10, 'พฤศจิกายน': 11, 'ธันวาคม': 12
            };

            // Parse the Buddhist date string
            const parts = buddhistDateStr.trim().split(' ');
            if (parts.length === 3) {
                const day = parseInt(parts[0]);
                const monthName = parts[1];
                const buddhistYear = parseInt(parts[2]);

                if (thaiMonths[monthName] && !isNaN(day) && !isNaN(buddhistYear)) {
                    // Convert Buddhist year to Christian year (subtract 543)
                    const christianYear = buddhistYear - 543;
                    const month = thaiMonths[monthName];

                    // Create dayjs object with Christian date
                    const dateObj = dayjs(`${christianYear}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`);

                    if (dateObj.isValid()) {
                        return dateObj.format('YYYY-MM-DD');
                    }
                }
            }

            return null;
        } catch (error) {
            return null;
        }
    };

    // Handle start date select
    const handleStartDateSelect = (date: dayjs.Dayjs) => {
        setSearchParams(prev => {
            const newStartDate = formatToBuddhistDate(date);

            // ถ้ามีวันที่สิ้นสุด และวันที่เริ่มต้นใหม่มากกว่าวันที่สิ้นสุด ให้สลับกัน
            if (prev.endDate) {
                const endDateISO = convertBuddhistToISO(prev.endDate);
                if (endDateISO) {
                    const endDateObj = dayjs(endDateISO);
                    if (date.isAfter(endDateObj)) {
                        return {
                            ...prev,
                            startDate: prev.endDate,
                            endDate: newStartDate
                        };
                    }
                }
            }

            return {
                ...prev,
                startDate: newStartDate
            };
        });
        setStartCalendarOpen(false);
    };

    // Handle end date select
    const handleEndDateSelect = (date: dayjs.Dayjs) => {
        setSearchParams(prev => {
            const newEndDate = formatToBuddhistDate(date);

            // ถ้ามีวันที่เริ่มต้น และวันที่สิ้นสุดใหม่น้อยกว่าวันที่เริ่มต้น ให้สลับกัน
            if (prev.startDate) {
                const startDateISO = convertBuddhistToISO(prev.startDate);
                if (startDateISO) {
                    const startDateObj = dayjs(startDateISO);
                    if (date.isBefore(startDateObj)) {
                        return {
                            ...prev,
                            startDate: newEndDate,
                            endDate: prev.startDate
                        };
                    }
                }
            }

            return {
                ...prev,
                endDate: newEndDate
            };
        });
        setEndCalendarOpen(false);
    };

    // Handle Escape key to close calendar
    useEffect(() => {
        if (!startCalendarOpen && !endCalendarOpen) return;

        const handleEscapeKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setStartCalendarOpen(false);
                setEndCalendarOpen(false);
            }
        };

        document.addEventListener('keydown', handleEscapeKey);

        return () => {
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [startCalendarOpen, endCalendarOpen]);

    // Close calendar when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // Check if the click was on a calendar button
            const target = event.target as HTMLElement;
            const isPrevNextBtn = target.closest('button[data-calendar-nav]');

            if (isPrevNextBtn) {
                // Don't close if clicking on prev/next/today buttons
                return;
            }

            // Check for start calendar
            if (startCalendarOpen) {
                const clickedOnCalendar = startCalendarRef.current?.contains(event.target as Node);
                const clickedOnInput = startDateInputRef.current?.contains(event.target as Node);

                if (!clickedOnCalendar && !clickedOnInput) {
                    setStartCalendarOpen(false);
                }
            }

            // Check for end calendar
            if (endCalendarOpen) {
                const clickedOnCalendar = endCalendarRef.current?.contains(event.target as Node);
                const clickedOnInput = endDateInputRef.current?.contains(event.target as Node);

                if (!clickedOnCalendar && !clickedOnInput) {
                    setEndCalendarOpen(false);
                }
            }
        };

        if (startCalendarOpen || endCalendarOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [startCalendarOpen, endCalendarOpen]);

    // Position start calendar
    useEffect(() => {
        if (!startCalendarOpen) return;

        const positionCalendar = () => {
            const calendarElement = startCalendarRef.current;
            const inputElement = startDateInputRef.current;

            if (calendarElement && inputElement) {
                const inputRect = inputElement.getBoundingClientRect();
                // Use fixed positioning relative to viewport (no need for scrollY/scrollX)
                calendarElement.style.top = `${inputRect.bottom}px`;
                calendarElement.style.left = `${inputRect.left}px`;
                calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
            }
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);
        window.addEventListener('scroll', positionCalendar, true); // Use capture phase to catch all scroll events

        return () => {
            window.removeEventListener('resize', positionCalendar);
            window.removeEventListener('scroll', positionCalendar, true);
        };
    }, [startCalendarOpen]);

    // Position end calendar
    useEffect(() => {
        if (!endCalendarOpen) return;

        const positionCalendar = () => {
            const calendarElement = endCalendarRef.current;
            const inputElement = endDateInputRef.current;

            if (calendarElement && inputElement) {
                const inputRect = inputElement.getBoundingClientRect();
                // Use fixed positioning relative to viewport (no need for scrollY/scrollX)
                calendarElement.style.top = `${inputRect.bottom}px`;
                calendarElement.style.left = `${inputRect.left}px`;
                calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
            }
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);
        window.addEventListener('scroll', positionCalendar, true); // Use capture phase to catch all scroll events

        return () => {
            window.removeEventListener('resize', positionCalendar);
            window.removeEventListener('scroll', positionCalendar, true);
        };
    }, [endCalendarOpen]);

    // Define columns for DataTable
    const columns: Column[] = [
        {
            id: 'index',
            label: 'ลำดับ',
            align: 'center',
            width: '80px',
            verticalAlign: 'top',
            renderCell: (value, row) => {
                const index = checkupHistory.findIndex(item => item.id === row.id);
                return <div className="whitespace-nowrap">{index + 1}</div>;
            }
        },
        {
            id: 'workOrderNo',
            label: 'เลขที่ใบงาน PM',
            align: 'center',
            verticalAlign: 'top',
            sortable: true,
            nowrap: true,
            renderCell: (value, row) => {
                const checkupHistoryRow = row as CheckupHistoryData;
                const url = checkupHistoryRow.planId
                    ? `/pm-plan/checkup-history/view/${row.id}?part_id=${checkupHistoryRow.planId}`
                    : `/pm-plan/checkup-history/view/${row.id}`;
                return (
                    <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="whitespace-nowrap font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline cursor-pointer"
                    >
                        {value}
                    </a>
                );
            }
        },
        {
            id: 'checkupDate',
            label: 'วันที่ตรวจเช็ค',
            align: 'center',
            verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'equipment',
            label: 'อุปกรณ์',
            align: 'left',
            verticalAlign: 'top',
            renderCell: (value, row) => (
                <div className="min-w-[200px]">
                    <div className="font-medium text-gray-900 dark:text-white">{row.equipmentCode}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{row.equipmentName}</div>
                </div>
            )
        },
        {
            id: 'equipmentType',
            label: 'ประเภทอุปกรณ์',
            align: 'left',
            verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'location',
            label: 'ตำแหน่งที่ตั้ง',
            align: 'center',
            verticalAlign: 'top',
            minWidth: '150px',
            sortable: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'checksheetName',
            label: 'ชื่อเช็คชีท',
            align: 'left',
            verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="max-w-xs truncate" title={value as string}>
                    {value}
                </div>
            )
        },
        {
            id: 'passedItems',
            label: 'จำนวนรายการที่ผ่าน',
            align: 'center',
            verticalAlign: 'top',
            nowrap: true,
            renderCell: (value, row) => (
                <div className="whitespace-nowrap">
                    <span className={`font-medium ${row.passedItems == row.totalItems ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{row.passedItems}</span>
                    <span className="text-gray-500 dark:text-gray-400"> / {row.totalItems}</span>
                </div>
            )
        },
        {
            id: 'performedBy',
            label: 'ผู้บันทึก',
            align: 'center',
            verticalAlign: 'top',
            nowrap: true,
            renderCell: (value, row) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'actions',
            label: 'ดำเนินการ',
            align: 'center',
            verticalAlign: 'top',
            nowrap: true,
            renderCell: (value, row) => (
                <div className="flex justify-center gap-2">
                    {row.passedItems == row.totalItems ? (
                        <div></div>
                    ) : (
                        <button
                            onClick={() => handleOpenRepairRequest(Number(row.id))}
                            className="px-3 py-1.5 text-xs font-medium text-white primary-root rounded-md transition-colors"
                        >
                            เปิดใบแจ้งซ่อม
                        </button>
                    )}
                </div>
            )
        }
    ];

    // Handle open repair request
    const handleOpenRepairRequest = (id: number) => {
        console.log('Open repair request for:', id);
        // TODO: Implement repair request functionality
        alert('เปิดใบแจ้งซ่อมสำหรับ ID: ' + id);
    };

    return (
        <div>
            <PageBreadCrumb
                pageTitle="ประวัติการตรวจเช็ค"
                pageName={[
                    "วางแผนการบำรุงรักษา",
                    "ประวัติการตรวจเช็ค"
                ]}
                paths={[
                    '',
                    '/pm-plan',
                    '/pm-plan/checkup-history'
                ]}
            />

            {/* Search Form */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    ค้นหาข้อมูล
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* คำค้น */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            คำค้น
                        </Label>
                        <input
                            type="text"
                            value={searchParams.searchTerm}
                            onChange={(e) => setSearchParams(prev => ({ ...prev, searchTerm: e.target.value.trim() }))}
                            placeholder="ระบุเลขที่ใบงาน PM, เลขอุปกรณ์"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                        />
                    </div>

                    {/* ประเภทอุปกรณ์ */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            ประเภทอุปกรณ์
                        </Label>
                        <Select2
                            options={[
                                { value: '', label: 'ทั้งหมด' },
                                ...equipmentTypeOptions
                            ]}
                            value={searchParams.equipmentType}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, equipmentType: value }))}
                            placeholder="เลือกประเภทอุปกรณ์"
                            isSearchable={true}
                        />
                    </div>
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            สถานะ
                        </Label>
                        <Select2
                            options={[
                                { value: '', label: 'ทั้งหมด' },
                                { value: '1', label: 'รอดำเนินการตามแผน' },
                                { value: '2', label: 'ดำเนินการเรียบร้อย' },
                                { value: '3', label: 'ไม่ได้ดำเนินการ' }
                            ]}
                            value={searchParams.status}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, status: value }))}
                            placeholder="เลือกสถานะ"
                            isSearchable={false}
                        />
                    </div>

                    {/* วันที่ตรวจเช็ค (เริ่มต้น) */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            วันที่เริ่มต้น
                        </Label>
                        <div className="relative">
                            <input
                                ref={startDateInputRef}
                                type="text"
                                value={searchParams.startDate}
                                readOnly
                                onClick={() => setStartCalendarOpen(true)}
                                placeholder="เลือกวันที่"
                                className="w-full rounded-md border border-gray-300 !bg-white px-3 py-2.5 text-sm cursor-pointer dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                            <div
                                className="calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer"
                                onClick={() => setStartCalendarOpen(true)}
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

                    {/* วันที่ตรวจเช็ค (สิ้นสุด) */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            วันที่สิ้นสุด
                        </Label>
                        <div className="relative">
                            <input
                                ref={endDateInputRef}
                                type="text"
                                value={searchParams.endDate}
                                readOnly
                                onClick={() => setEndCalendarOpen(true)}
                                placeholder="เลือกวันที่"
                                className="w-full rounded-md border border-gray-300 !bg-white px-3 py-2.5 text-sm cursor-pointer dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                            <div
                                className="calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer"
                                onClick={() => setEndCalendarOpen(true)}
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

                    {/* สถานะ */}
                    {/* Action Buttons */}
                    <div className="flex justify-end gap-3 mt-6">

                        <Button
                            type="button"
                            variant="primary"
                            onClick={handleSearch}
                            className="primary-root text-white px-6 py-2.5"
                        >
                            <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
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
            </div>

            {/* Results DataTable */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6  text-sm">
                <div className="w-full overflow-x-auto">
                    <DataTable
                        columns={columns}
                        data={checkupHistory}
                        initialPageSize={10}
                        hasPagination={true}
                        isLoading={isLoading}
                        emptyMessage="ไม่พบข้อมูลประวัติการตรวจเช็ค"
                    />
                </div>
            </div>

            {/* Start Date Calendar Popup */}
            {startCalendarOpen && typeof document !== 'undefined' && createPortal(
                <div
                    ref={startCalendarRef}
                    className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                    style={{ position: 'fixed', minWidth: '280px' }}
                >
                    <DatePickerCalendar onSelect={handleStartDateSelect} />
                </div>,
                document.body
            )}

            {/* End Date Calendar Popup */}
            {endCalendarOpen && typeof document !== 'undefined' && createPortal(
                <div
                    ref={endCalendarRef}
                    className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                    style={{ position: 'fixed', minWidth: '280px' }}
                >
                    <DatePickerCalendar onSelect={handleEndDateSelect} />
                </div>,
                document.body
            )}
        </div>
    );
}

// Date Picker Calendar Component
function DatePickerCalendar({ onSelect }: { onSelect: (date: dayjs.Dayjs) => void }) {
    const [currentMonth, setCurrentMonth] = React.useState<dayjs.Dayjs>(dayjs());
    const [selectedDate, setSelectedDate] = React.useState<dayjs.Dayjs | null>(null);

    // Ensure Thai locale is applied
    dayjs.locale('th');

    // Generate calendar days
    const generateCalendarDays = () => {
        const startOfMonth = currentMonth.startOf('month');
        const endOfMonth = currentMonth.endOf('month');
        const startDay = startOfMonth.day(); // Day of week (0-6)
        const daysInMonth = endOfMonth.date();

        const calendarDays = [];

        // Add empty cells for days before the first day of month
        for (let i = 0; i < startDay; i++) {
            calendarDays.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
        }

        // Add cells for each day in the month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = currentMonth.date(day);
            const isToday = date.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
            const isSelected =
                selectedDate && date.format('YYYY-MM-DD') === selectedDate.format('YYYY-MM-DD');

            calendarDays.push(
                <div
                    key={`day-${day}`}
                    className={`
                        flex items-center justify-center h-8 w-8 rounded-full cursor-pointer text-sm
                        ${isToday ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300' : ''}
                        ${isSelected ? 'bg-blue-500 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-300'}
                    `}
                    onClick={() => {
                        setSelectedDate(date);
                        onSelect(date);
                    }}
                >
                    {day}
                </div>
            );
        }

        return calendarDays;
    };

    // Previous month
    const prevMonth = () => {
        setCurrentMonth(currentMonth.subtract(1, 'month'));
    };

    // Next month
    const nextMonth = () => {
        setCurrentMonth(currentMonth.add(1, 'month'));
    };

    // Thai month names manually defined
    const thMonths = [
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

    // Day names
    const dayNames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

    return (
        <div className="select-none">
            <div className="flex justify-between items-center mb-4">
                <button
                    data-calendar-nav="prev"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        prevMonth();
                    }}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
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
                </button>

                <h3 className="text-lg font-medium">
                    {/* Display month name and Buddhist year */}
                    {thMonths[currentMonth.month()]} {parseInt(currentMonth.format('YYYY')) + 543}
                </h3>

                <button
                    data-calendar-nav="next"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        nextMonth();
                    }}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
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
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
                {dayNames.map((day, index) => (
                    <div
                        key={`dayname-${index}`}
                        className="text-center text-xs text-gray-500 dark:text-gray-400"
                    >
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">{generateCalendarDays()}</div>

            <div className="mt-4 text-right">
                <button
                    data-calendar-nav="today"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        const today = dayjs();
                        setSelectedDate(today);
                        onSelect(today);
                    }}
                    className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                >
                    วันนี้
                </button>
            </div>
        </div>
    );
}