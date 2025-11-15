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
            passedItems: item.qty_normal || 0,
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
                queryParams.append('start_date', searchParams.startDate);
            }
            if (searchParams.endDate) {
                queryParams.append('end_date', searchParams.endDate);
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

    // Handle start date select
    const handleStartDateSelect = (date: dayjs.Dayjs) => {
        setSearchParams(prev => {
            const newStartDate = date.format('DD/MM/YYYY');
            let newEndDate = prev.endDate;

            // ถ้ามีวันที่สิ้นสุด และวันที่เริ่มต้นใหม่มากกว่าวันที่สิ้นสุด ให้สลับกัน
            if (prev.endDate) {
                const endDateObj = dayjs(prev.endDate, 'DD/MM/YYYY');
                if (date.isAfter(endDateObj)) {
                    newEndDate = newStartDate;
                    return {
                        ...prev,
                        startDate: prev.endDate,
                        endDate: newStartDate
                    };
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
            const newEndDate = date.format('DD/MM/YYYY');

            // ถ้ามีวันที่เริ่มต้น และวันที่สิ้นสุดใหม่น้อยกว่าวันที่เริ่มต้น ให้สลับกัน
            if (prev.startDate) {
                const startDateObj = dayjs(prev.startDate, 'DD/MM/YYYY');
                if (date.isBefore(startDateObj)) {
                    return {
                        ...prev,
                        startDate: newEndDate,
                        endDate: prev.startDate
                    };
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

    // Position start calendar
    useEffect(() => {
        if (!startCalendarOpen) return;

        const positionCalendar = () => {
            if (!startCalendarRef.current) return;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const calendarWidth = startCalendarRef.current.offsetWidth;
            const calendarHeight = startCalendarRef.current.offsetHeight;

            const left = (viewportWidth - calendarWidth) / 2;
            const top = (viewportHeight - calendarHeight) / 2;

            startCalendarRef.current.style.left = `${Math.max(10, left)}px`;
            startCalendarRef.current.style.top = `${Math.max(10, top)}px`;
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
        };
    }, [startCalendarOpen]);

    // Position end calendar
    useEffect(() => {
        if (!endCalendarOpen) return;

        const positionCalendar = () => {
            if (!endCalendarRef.current) return;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const calendarWidth = endCalendarRef.current.offsetWidth;
            const calendarHeight = endCalendarRef.current.offsetHeight;

            const left = (viewportWidth - calendarWidth) / 2;
            const top = (viewportHeight - calendarHeight) / 2;

            endCalendarRef.current.style.left = `${Math.max(10, left)}px`;
            endCalendarRef.current.style.top = `${Math.max(10, top)}px`;
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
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
                <>
                    <div
                        className="fixed inset-0 bg-black/20 z-[9998]"
                        onClick={() => setStartCalendarOpen(false)}
                    />
                    <div
                        ref={startCalendarRef}
                        className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'fixed', minWidth: '280px' }}
                    >
                        <DatePickerCalendar onSelect={handleStartDateSelect} />
                    </div>
                </>,
                document.body
            )}

            {/* End Date Calendar Popup */}
            {endCalendarOpen && typeof document !== 'undefined' && createPortal(
                <>
                    <div
                        className="fixed inset-0 bg-black/20 z-[9998]"
                        onClick={() => setEndCalendarOpen(false)}
                    />
                    <div
                        ref={endCalendarRef}
                        className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'fixed', minWidth: '280px' }}
                    >
                        <DatePickerCalendar onSelect={handleEndDateSelect} />
                    </div>
                </>,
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

    return (
        <div className="w-full">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-4">
                <button
                    onClick={() => setCurrentMonth(currentMonth.subtract(1, 'month'))}
                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                    <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <div className="text-sm font-semibold text-gray-900 dark:text-white">
                    {currentMonth.format('MMMM BBBB')}
                </div>
                <button
                    onClick={() => setCurrentMonth(currentMonth.add(1, 'month'))}
                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                    <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
                {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((day) => (
                    <div key={day} className="h-8 w-8 flex items-center justify-center text-xs font-medium text-gray-600 dark:text-gray-400">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1">
                {generateCalendarDays()}
            </div>
        </div>
    );
}