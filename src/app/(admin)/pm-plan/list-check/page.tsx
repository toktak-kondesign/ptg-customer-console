'use client';
import * as React from "react";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from 'react-dom';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import { useRouter } from 'next/navigation';
import Select2 from "@/components/ui/select/Select2";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
// import DataTable, { Column, RowData } from '@/components/ui/table/DataTable';
import DataTable, { Column, RowData } from '@/components/ui/table/DataTableApi';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import thLocale from '@fullcalendar/core/locales/th';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi from "@/services/api";
import Swal from "sweetalert2";
import { Select, Input } from "antd";
const { TextArea } = Input;

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface CheckListData extends RowData {
    id: number | string;
    workOrderNo: string;
    scheduledDate: string;
    equipmentCode: string;
    equipmentName: string;
    equipmentType: string;
    location: string;
    checksheetName: string;
    frequency: string;
    status: 'completed' | 'pending' | 'not_performed';
    performedBy?: string;
    performedDate?: string;
    planId?: string;
    assignee_name?: string | null;
    assignee_emp_code?: string | null;
    assign_status?: number;
    pmNo?: string;
    part_name?: string | null;
    department_name?: string | null;
    isLoadingMore?: boolean;
}

// API Response Interface
interface CalendarPlanEquipmentItem {
    plan_id: string;
    pm_no: string;
    plan_date: string;
    EquipID: string;
    EquipDescription: string;
    equipType_id: string;
    equipType_code: string;
    equipType_name: string;
    locName: string | null;
    checksheet_id: string;
    checksheet_name: string;
    frequency_id: number;
    frequency_name?: string;
    pm_status_id: number;
    assignee_name?: string | null;
    assignee_emp_code?: string | null;
    assignee_empCode?: string | null;
    empCode?: string | null;
    assign_status?: number;
}

interface CalendarPlanEquipmentData {
    [date: string]: CalendarPlanEquipmentItem[];
}

interface CalendarPlanEquipmentApiResponse {
    status: boolean;
    message: string;
    data: CalendarPlanEquipmentData;
}

// List Plan Equipments API Response Interface
interface ListPlanEquipmentItem {
    plan_id: string;
    pm_no: string;
    plan_date: string;
    EquipID: string;
    EquipDescription: string;
    equipType_id: string;
    equipType_code: string;
    equipType_name: string;
    locName: string | null;
    checksheet_id: string;
    checksheet_name: string;
    frequency_id: number;
    frequency_name: string;
    pm_status_id: number;
    recorder: string | null;
    checkup_date: string | null;
    status_label: string;
    assignee_name?: string | null;
    assign_status?: number;
}

interface ListPlanEquipmentsApiResponse {
    total: number;
    perPage: number;
    page: number;
    lastPage: number;
    data: ListPlanEquipmentItem[];
}

export default function ListCheckPage() {
    const router = useRouter();
    const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
    const [searchParams, setSearchParams] = useState({
        searchTerm: '',
        assigneeId: '',
        equipmentType: '',
        startDate: '',
        endDate: '',
        status: '',
        company: '',
        department: '',
        division: ''
    });
    const [startCalendarOpen, setStartCalendarOpen] = useState(false);
    const [endCalendarOpen, setEndCalendarOpen] = useState(false);
    const startCalendarRef = useRef<HTMLDivElement>(null);
    const endCalendarRef = useRef<HTMLDivElement>(null);
    const startDateInputRef = useRef<HTMLInputElement>(null);
    const endDateInputRef = useRef<HTMLInputElement>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<CheckListData | null>(null);
    const [showSearchForm, setShowSearchForm] = useState(false);

    // Assign work modal state
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [selectedTaskForAssign, setSelectedTaskForAssign] = useState<CheckListData | null>(null);
    const [selectedAssignee, setSelectedAssignee] = useState<string | number>('');

    // Return work modal state (เหมือนหน้า checkup-today)
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [selectedTaskForReturn, setSelectedTaskForReturn] = useState<CheckListData | null>(null);
    const [returnReason, setReturnReason] = useState<string>('');

    // Assignees data from API
    const [assignees, setAssignees] = useState<Array<{ id: string; name: string; running_no: number, emp_code?: string }>>([]);
    const [isLoadingAssignees, setIsLoadingAssignees] = useState(false);
    const [checkListData, setCheckListData] = useState<CheckListData[]>([]);
    const [isLoadingCalendar, setIsLoadingCalendar] = useState(false);
    const calendarApiCalledRef = useRef(false);
    const lastCalendarViewTypeRef = useRef<string | null>(null);

    // Pagination state per date for calendar view
    const [datePagination, setDatePagination] = useState<Record<string, {
        page: number;
        lastPage: number;
        loading: boolean;
        hasMore: boolean;
    }>>({});
    // Use ref to avoid stale closures in event listeners
    const datePaginationRef = useRef(datePagination);
    useEffect(() => {
        datePaginationRef.current = datePagination;
    }, [datePagination]);

    // List view states
    const [listData, setListData] = useState<CheckListData[]>([]);
    const [isLoadingList, setIsLoadingList] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [pageSizeOptions] = useState([10, 25, 50, 100]);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);

    // Equipment type options
    const [equipmentTypeOptions, setEquipmentTypeOptions] = useState<{ value: string; label: string }[]>([]);

    // Company, Part (ฝ่าย), Department (แผนก) options
    const [companyOptions, setCompanyOptions] = useState<{ value: string; label: string }[]>([]);
    const [partOptions, setPartOptions] = useState<{ value: string; label: string }[]>([]);
    const [departmentOptions, setDepartmentOptions] = useState<{ value: string; label: string }[]>([]);

    // Calendar date range state
    const [calendarDateRange, setCalendarDateRange] = useState<{ startDate: string; endDate: string } | null>(null);
    // เก็บช่วงวันที่เริ่มต้นจาก FullCalendar เพื่อใช้ตอน reset
    const [initialCalendarRange, setInitialCalendarRange] = useState<{ startDate: string; endDate: string } | null>(null);

    // Handle search
    const handleSearch = () => {
        console.log('Search params:', searchParams);

        // แปลงวันที่จาก searchParams เป็น ISO format และอัพเดท calendarDateRange
        let startDateISO: string | null = null;
        let endDateISO: string | null = null;

        if (searchParams.startDate) {
            startDateISO = convertBuddhistToISO(searchParams.startDate);
        }
        if (searchParams.endDate) {
            endDateISO = convertBuddhistToISO(searchParams.endDate);
        }

        // อัพเดท calendarDateRange ถ้ามีวันที่
        if (startDateISO && endDateISO) {
            setCalendarDateRange({ startDate: startDateISO, endDate: endDateISO });
        }

        if (viewMode === 'list') {
            setCurrentPage(1); // Reset to first page when searching
            // เรียก fetchListData ด้วย searchParams ที่ผู้ใช้เลือก
            fetchListData({ page: 1, pageSize: pageSize, dataSearch: searchParams });
        } else {
            // For calendar view, use the dates from searchParams
            if (startDateISO && endDateISO) {
                fetchCalendarData(startDateISO, endDateISO, searchParams);
            } else if (calendarDateRange) {
                fetchCalendarData(calendarDateRange.startDate, calendarDateRange.endDate, searchParams);
            }
        }
    };

    // Handle reset
    const handleReset = () => {
        // ใช้ช่วงวันที่เริ่มต้นจาก FullCalendar ถ้ามี (เพื่อให้ตรงกับที่แสดงจริง)
        // ไม่งั้นคำนวณใหม่
        let startDateISO: string;
        let endDateISO: string;
        let calendarStart: dayjs.Dayjs;
        let calendarEnd: dayjs.Dayjs;

        if (initialCalendarRange) {
            // ใช้ช่วงวันที่เริ่มต้นจาก FullCalendar
            startDateISO = initialCalendarRange.startDate;
            endDateISO = initialCalendarRange.endDate;
            calendarStart = dayjs(startDateISO);
            // endDateISO จาก FullCalendar เป็น exclusive แล้ว (ลบ 1 วันแล้ว) ดังนั้นใช้ตรงๆ
            calendarEnd = dayjs(endDateISO);
        } else {
            // คำนวณใหม่ถ้ายังไม่มี initialCalendarRange
            const today = dayjs();
            const startOfMonth = today.startOf('month');
            const endOfMonth = today.endOf('month');

            const firstDayOfWeek = startOfMonth.day();
            calendarStart = startOfMonth.subtract(firstDayOfWeek, 'day');

            const lastDayOfWeek = endOfMonth.day();
            const daysToAdd = lastDayOfWeek === 0 ? 0 : 7 - lastDayOfWeek;
            calendarEnd = endOfMonth.add(daysToAdd, 'day');

            startDateISO = calendarStart.format('YYYY-MM-DD');
            // FullCalendar end date is exclusive ดังนั้นต้องลบ 1 วัน
            endDateISO = calendarEnd.subtract(1, 'day').format('YYYY-MM-DD');
        }

        const startDateBuddhist = formatToBuddhistDate(calendarStart);
        const endDateBuddhist = formatToBuddhistDate(calendarEnd);

        // Update calendar date range ก่อน
        setCalendarDateRange({ startDate: startDateISO, endDate: endDateISO });

        // สร้าง searchParams ใหม่ที่ reset แล้ว
        const resetSearchParams = {
            searchTerm: '',
            assigneeId: '',
            equipmentType: '',
            startDate: startDateBuddhist,
            endDate: endDateBuddhist,
            status: '',
            company: '',
            department: '',
            division: ''
        };

        // อัพเดท searchParams ทันที (ไม่ต้องรอ calendarDateRange)
        setSearchParams(resetSearchParams);

        // Refresh data after reset - เรียก API ทันทีด้วย searchParams ที่ reset แล้ว
        if (viewMode === 'list') {
            setCurrentPage(1);
            // เรียก fetchListData ทันทีด้วย searchParams ที่ reset แล้ว
            setTimeout(() => {
                fetchListData({ page: 1, pageSize: pageSize, dataSearch: searchParams });
            }, 0);
        } else {
            // เรียก fetchCalendarData ด้วย searchParams ที่ reset แล้ว (เพื่อลบ pm_status_id)
            fetchCalendarData(startDateISO, endDateISO, resetSearchParams);
        }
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

                    // Create dayjs object with explicit format string to avoid timezone issues
                    const dateStr = `${christianYear}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
                    const dateObj = dayjs(dateStr, 'YYYY-MM-DD', true).startOf('day');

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

    // Helper function to parse date and check if it's in the future or today
    const parseDateAndCheckFuture = (dateStr: string): { date: dayjs.Dayjs; isFuture: boolean; isToday: boolean } => {
        if (!dateStr) {
            return { date: dayjs(), isFuture: false, isToday: false };
        }

        // ถ้ามี space ให้แยกเฉพาะส่วนวันที่
        const datePart = dateStr.includes(' ') ? dateStr.split(' ')[0] : dateStr;

        let parsedDate: dayjs.Dayjs | null = null;

        // ลอง parse หลาย format
        // 1. Format DD/MM/BBBB (Buddhist Era)
        const dateParts = datePart.split('/');
        if (dateParts.length === 3) {
            const day = parseInt(dateParts[0]);
            const month = parseInt(dateParts[1]);
            const yearBE = parseInt(dateParts[2]);

            if (!isNaN(day) && !isNaN(month) && !isNaN(yearBE)) {
                // ถ้า yearBE มากกว่า 2500 แสดงว่าเป็น Buddhist Era
                if (yearBE > 2500) {
                    const yearAD = yearBE - 543;
                    parsedDate = dayjs(`${yearAD}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`);
                } else {
                    // ถ้า yearBE น้อยกว่า 2500 แสดงว่าเป็น AD แล้ว
                    parsedDate = dayjs(`${yearBE}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`);
                }
            }
        }

        // 2. Format YYYY-MM-DD (ISO format)
        if (!parsedDate || !parsedDate.isValid()) {
            parsedDate = dayjs(datePart, 'YYYY-MM-DD', true);
        }

        // 3. Format DD/MM/YYYY
        if (!parsedDate || !parsedDate.isValid()) {
            parsedDate = dayjs(datePart, 'DD/MM/YYYY', true);
        }

        // 4. Format DD/MM/BBBB (ใช้ dayjs โดยตรง)
        if (!parsedDate || !parsedDate.isValid()) {
            parsedDate = dayjs(datePart, 'DD/MM/BBBB', true);
        }

        // 5. ลอง parse โดยอัตโนมัติ
        if (!parsedDate || !parsedDate.isValid()) {
            parsedDate = dayjs(datePart);
        }

        // ถ้ายัง parse ไม่ได้ ให้ใช้วันนี้
        if (!parsedDate || !parsedDate.isValid()) {
            parsedDate = dayjs();
        }

        const today = dayjs().startOf('day');
        const parsedDateStart = parsedDate.startOf('day');
        const isToday = parsedDateStart.isSame(today, 'day');
        const isFuture = parsedDateStart.isAfter(today);

        return { date: parsedDate, isFuture, isToday };
    };

    // Build query string from search params
    const buildQueryString = (baseParams: Record<string, string> = {}, customSearchParams?: typeof searchParams) => {
        const params = new URLSearchParams();
        const paramsToUse = customSearchParams || searchParams;

        // Add base params
        Object.entries(baseParams).forEach(([key, value]) => {
            if (value) params.append(key, value);
        });

        // Add filter params
        if (paramsToUse.searchTerm) {
            params.append('search', paramsToUse.searchTerm);
        }
        if (paramsToUse.assigneeId) {
            // ส่งเป็น assignee โดย value ยังเป็น id (running_no) เหมือนเดิม
            params.append('assignee', paramsToUse.assigneeId);
        }
        if (paramsToUse.equipmentType) {
            params.append('equipType_id', paramsToUse.equipmentType);
        }
        // เพิ่ม start_date และ end_date จาก searchParams เฉพาะเมื่อไม่มีใน baseParams
        if (!baseParams.start_date && paramsToUse.startDate) {
            const startDateISO = convertBuddhistToISO(paramsToUse.startDate);
            if (startDateISO) params.append('start_date', startDateISO);
        }
        if (!baseParams.end_date && paramsToUse.endDate) {
            const endDateISO = convertBuddhistToISO(paramsToUse.endDate);
            if (endDateISO) params.append('end_date', endDateISO);
        }
        if (paramsToUse.status) {
            params.append('pm_status_id', paramsToUse.status);
        }
        if (paramsToUse.company) {
            params.append('company_id', paramsToUse.company);
        }
        if (paramsToUse.department) {
            params.append('part_id', paramsToUse.department); // ฝ่าย = part_id
        }
        if (paramsToUse.division) {
            params.append('department_id', paramsToUse.division); // แผนก = department_id
        }

        return params.toString();
    };

    // Fetch calendar data from API
    const fetchCalendarData = async (startDate: string, endDate: string, customSearchParams?: typeof searchParams): Promise<CheckListData[]> => {
        setIsLoadingCalendar(true);
        try {
            const queryString = buildQueryString({
                start_date: startDate,
                end_date: endDate
            }, customSearchParams);

            const response = await callApi<CalendarPlanEquipmentApiResponse>(
                `/v1/maintenance-plan/calendar-plan-equipments?${queryString}`,
                'GET'
            );

            if (response && response.status && response.data) {
                // Convert data object (keyed by date) to flat array
                const mappedData: CheckListData[] = [];
                let idCounter = 1;

                // Iterate through each date in the data object
                Object.keys(response.data).forEach((date) => {
                    const items = response.data[date];
                    if (Array.isArray(items)) {
                        items.forEach((item) => {
                            const planDate = item.plan_date || date;

                            // กำหนดสถานะตาม pm_status_id
                            // pm_status_id = 1 → รอดำเนินการตามแผน (pending - สีเทา)
                            // pm_status_id = 2 → ดำเนินการเรียบร้อย (completed - สีเขียว)
                            // pm_status_id = 3 → ไม่ได้ดำเนินการ (not_performed - สีแดง)
                            let status: 'completed' | 'pending' | 'not_performed' = 'pending';

                            if (item.pm_status_id === 2) {
                                status = 'completed'; // ดำเนินการเรียบร้อย
                            } else if (item.pm_status_id === 3) {
                                status = 'not_performed'; // ไม่ได้ดำเนินการ
                            } else {
                                status = 'pending'; // รอดำเนินการตามแผน (pm_status_id = 1 หรือค่าอื่นๆ)
                            }

                            mappedData.push({
                                id: idCounter++,
                                // ใช้ชื่ออุปกรณ์เป็นหลักในปฏิทิน ถ้าไม่มีให้ใช้ชื่อเช็คชีทแทน
                                workOrderNo: item.EquipDescription || item.checksheet_name || '',
                                scheduledDate: planDate,
                                equipmentCode: item.EquipID || '',
                                equipmentName: item.EquipDescription || '',
                                equipmentType: (() => {
                                    const code = item.equipType_code;
                                    const name = item.equipType_name;
                                    // ถ้าไม่มีทั้ง code และ name (null, undefined, empty string) ให้แสดง "-"
                                    if ((!code || code === 'null' || code === 'undefined') &&
                                        (!name || name === 'null' || name === 'undefined')) {
                                        return '-';
                                    }
                                    // กรองค่าที่เป็น falsy หรือ "null" หรือ "undefined" ออก
                                    const parts = [code, name]
                                        .filter(val => val && val !== 'null' && val !== 'undefined');
                                    return parts.length > 0 ? parts.join(' - ') : '-';
                                })(),
                                location: item.locName || '',
                                checksheetName: item.checksheet_name || '',
                                frequency: item.frequency_name || '',
                                status: status,
                                planId: item.plan_id || '',
                                assignee_name: item.assignee_name || null,
                                assignee_emp_code: item.assignee_emp_code || item.assignee_empCode || item.empCode || null,
                                assign_status: item.assign_status || 0,
                                pmNo: item.pm_no || ''
                            });
                        });
                    }
                });

                setCheckListData(mappedData);

                // Initialize pagination state for each date that has data
                const initialPagination: Record<string, any> = {};
                Object.keys(response.data).forEach(date => {
                    // Start at page 1 for initial data. 
                    // Note: We don't have lastPage info here, so we'll assume there's more 
                    // and let the loadMore API tell us the real lastPage.
                    initialPagination[date] = {
                        page: 1,
                        lastPage: 999, // Placeholder until first loadMore call
                        loading: false,
                        hasMore: true
                    };
                });
                setDatePagination(initialPagination);

                return mappedData;
            } else {
                setCheckListData([]);
                return [];
            }
        } catch (error) {
            console.error('Error fetching calendar data:', error);
            setCheckListData([]);
            return [];
        } finally {
            setIsLoadingCalendar(false);
        }
    };

    const loadMoreForDate = async (date: string) => {
        // Use ref to get the latest pagination state
        const currentPagination = datePaginationRef.current[date] || { page: 1, lastPage: 1, loading: false, hasMore: true };

        // Prevent multiple simultaneous loads or loading beyond last page
        if (currentPagination.loading || (!currentPagination.hasMore && currentPagination.page !== 1)) {
            return;
        }

        const nextPage = currentPagination.page + 1;

        // Update state to loading
        setDatePagination(prev => ({
            ...prev,
            [date]: { ...currentPagination, loading: true }
        }));

        // Add a temporary loading item
        const loadingId = `loading-${date}-${Date.now()}`;
        const loadingItem: CheckListData = {
            id: loadingId,
            workOrderNo: 'กำลังโหลด...',
            scheduledDate: date,
            equipmentCode: '',
            equipmentName: '',
            equipmentType: '',
            location: '',
            checksheetName: '',
            frequency: '',
            status: 'pending',
            isLoadingMore: true
        };
        setCheckListData(prev => [...prev, loadingItem]);

        try {
            const response = await callApi<any>(
                `/v1/maintenance-plan/calendar-plan-equipments-for-load-more?date=${date}&page=${nextPage}&per_page=10`,
                'GET'
            );

            // Remove loading item
            setCheckListData(prev => prev.filter(item => item.id !== loadingId));

            if (response && response.status && Array.isArray(response.data)) {
                // Map new items to CheckListData format
                const newItems: CheckListData[] = response.data.map((item: any) => {
                    let status: 'completed' | 'pending' | 'not_performed' = 'pending';
                    if (item.pm_status_id === 2) status = 'completed';
                    else if (item.pm_status_id === 3) status = 'not_performed';

                    return {
                        id: item.plan_id || `${date}-${Math.random()}`,
                        workOrderNo: item.EquipDescription || item.checksheet_name || '',
                        scheduledDate: item.plan_date || date,
                        equipmentCode: item.EquipID || '',
                        equipmentName: item.EquipDescription || '',
                        equipmentType: item.equipType_name || '-',
                        location: item.locName || '',
                        checksheetName: item.checksheet_name || '',
                        frequency: item.frequency_name || '',
                        status: status,
                        planId: item.plan_id || '',
                        assignee_name: item.assignee_name || null,
                        assignee_emp_code: item.assignee_emp_code || item.assignee_empCode || item.empCode || null,
                        assign_status: item.assign_status || 0,
                        pmNo: item.pm_no || ''
                    };
                });

                // Append new items
                setCheckListData(prev => [...prev, ...newItems]);

                // Update pagination state
                setDatePagination(prev => ({
                    ...prev,
                    [date]: {
                        page: Number(response.page),
                        lastPage: Number(response.lastPage),
                        loading: false,
                        hasMore: Number(response.page) < Number(response.lastPage)
                    }
                }));
            } else {
                setDatePagination(prev => ({
                    ...prev,
                    [date]: { ...currentPagination, loading: false, hasMore: false }
                }));
            }
        } catch (error) {
            console.error(`Error loading more data for ${date}:`, error);
            setCheckListData(prev => prev.filter(item => item.id !== loadingId));
            setDatePagination(prev => ({
                ...prev,
                [date]: { ...currentPagination, loading: false }
            }));
        }
    };

    // Fetch list data from API
    // const fetchListData = async (page: number = 1, perPageSize: number = pageSize, customSearchParams?: typeof searchParams): Promise<CheckListData[]> => {
    //     setIsLoadingList(true);
    //     try {
    //         // สร้าง baseParams โดยเพิ่ม start_date และ end_date
    //         const baseParams: Record<string, string> = {
    //             page: String(page),
    //             per_page: String(perPageSize)
    //         };

    //         const paramsToUse = customSearchParams || searchParams;

    //         // ใช้ searchParams ที่ผู้ใช้เลือกก่อน (ถ้ามี) ไม่งั้นใช้ calendarDateRange
    //         if (paramsToUse.startDate && paramsToUse.endDate) {
    //             const startDateISO = convertBuddhistToISO(paramsToUse.startDate);
    //             const endDateISO = convertBuddhistToISO(paramsToUse.endDate);
    //             if (startDateISO) baseParams.start_date = startDateISO;
    //             if (endDateISO) baseParams.end_date = endDateISO;
    //         } else if (calendarDateRange && calendarDateRange.startDate && calendarDateRange.endDate) {
    //             // Fallback: ใช้ calendarDateRange ถ้าไม่มี searchParams
    //             baseParams.start_date = calendarDateRange.startDate;
    //             baseParams.end_date = calendarDateRange.endDate;
    //         }

    //         const queryString = buildQueryString(baseParams, paramsToUse);

    //         const response = await callApi<ListPlanEquipmentsApiResponse>(
    //             `/v1/maintenance-plan/list-plan-equipments?${queryString}`,
    //             'GET'
    //         );

    //         if (response && response.data && Array.isArray(response.data)) {
    //             // Map API response to CheckListData format
    //             const mappedData: CheckListData[] = response.data.map((item: any, index: number) => {
    //                 const planDate = item.plan_date || '';

    //                 // กำหนดสถานะตาม pm_status_id
    //                 // pm_status_id = 1 → รอดำเนินการตามแผน (pending - สีเทา)
    //                 // pm_status_id = 2 → ดำเนินการเรียบร้อย (completed - สีเขียว)
    //                 // pm_status_id = 3 → ไม่ได้ดำเนินการ (not_performed - สีแดง)
    //                 let status: 'completed' | 'pending' | 'not_performed' = 'pending';

    //                 if (item.pm_status_id === 2) {
    //                     status = 'completed'; // ดำเนินการเรียบร้อย
    //                 } else if (item.pm_status_id === 3) {
    //                     status = 'not_performed'; // ไม่ได้ดำเนินการ
    //                 } else {
    //                     status = 'pending'; // รอดำเนินการตามแผน (pm_status_id = 1 หรือค่าอื่นๆ)
    //                 }

    //                 // Format checkup_date if available (keep original format with time if present)
    //                 let formattedCheckupDate = '';
    //                 if (item.checkup_date) {
    //                     // Keep original format (e.g., "01/10/2568 08:30" or "01/10/2568")
    //                     formattedCheckupDate = item.checkup_date;
    //                 }

    //                 return {
    //                     id: (page - 1) * perPageSize + index + 1,
    //                     workOrderNo: item.pm_no || '',
    //                     scheduledDate: planDate,
    //                     equipmentCode: item.EquipID || '',
    //                     equipmentName: item.EquipDescription || '',
    //                     equipmentType: (() => {
    //                         const code = item.equipType_code;
    //                         const name = item.equipType_name;
    //                         // ถ้าไม่มีทั้ง code และ name (null, undefined, empty string) ให้แสดง "-"
    //                         if ((!code || code === 'null' || code === 'undefined') &&
    //                             (!name || name === 'null' || name === 'undefined')) {
    //                             return '-';
    //                         }
    //                         // กรองค่าที่เป็น falsy หรือ "null" หรือ "undefined" ออก
    //                         const parts = [code, name]
    //                             .filter(val => val && val !== 'null' && val !== 'undefined');
    //                         return parts.length > 0 ? parts.join(' - ') : '-';
    //                     })(),
    //                     location: item.locName || '',
    //                     checksheetName: item.checksheet_name || '',
    //                     frequency: item.frequency_name || '',
    //                     status: status,
    //                     performedBy: item.recorder || undefined,
    //                     performedDate: formattedCheckupDate || undefined,
    //                     planId: item.plan_id || '',
    //                     assignee_name: item.assignee_name || null,
    //                     pmNo: item.pm_no || '',
    //                     part_name: item?.part_name || null,
    //                     department_name: item?.department_name || null,
    //                 };
    //             });

    //             setListData(mappedData);
    //             setCurrentPage(response.page || page);
    //             setTotalPages(response.lastPage || 1);
    //             setTotalItems(response.total || 0);
    //             return mappedData;
    //         } else {
    //             setListData([]);
    //             setTotalPages(1);
    //             setTotalItems(0);
    //             return [];
    //         }
    //     } catch (error) {
    //         console.error('Error fetching list data:', error);
    //         setListData([]);
    //         setTotalPages(1);
    //         setTotalItems(0);
    //         return [];
    //     } finally {
    //         setIsLoadingList(false);
    //     }
    // };

    const fetchListData = useCallback(
        async ({
            page,
            pageSize,
            sortColumn,
            sortDirection,
            dataSearch = null
        }: {
            page: number;
            pageSize: number;
            sortColumn?: string | null;
            sortDirection?: "asc" | "desc";
            dataSearch?: any;
        }) => {
            setIsLoadingList(true);
            try {
                // สร้าง baseParams โดยเพิ่ม start_date และ end_date
                setCurrentPage(page);
                const baseParams: Record<string, string> = {
                    page: String(page),
                    per_page: String(pageSize)
                };

                const paramsToUse = dataSearch || searchParams;

                // ใช้ searchParams ที่ผู้ใช้เลือกก่อน (ถ้ามี) ไม่งั้นใช้ calendarDateRange
                if (paramsToUse.startDate && paramsToUse.endDate) {
                    const startDateISO = convertBuddhistToISO(paramsToUse.startDate);
                    const endDateISO = convertBuddhistToISO(paramsToUse.endDate);
                    if (startDateISO) baseParams.start_date = startDateISO;
                    if (endDateISO) baseParams.end_date = endDateISO;
                } else if (calendarDateRange && calendarDateRange.startDate && calendarDateRange.endDate) {
                    // Fallback: ใช้ calendarDateRange ถ้าไม่มี searchParams
                    baseParams.start_date = calendarDateRange.startDate;
                    baseParams.end_date = calendarDateRange.endDate;
                }

                const queryString = buildQueryString(baseParams, paramsToUse);

                const response = await callApi<ListPlanEquipmentsApiResponse>(
                    `/v1/maintenance-plan/list-plan-equipments?${queryString}`,
                    'GET'
                );

                if (response && response.data && Array.isArray(response.data)) {
                    // Map API response to CheckListData format
                    const mappedData: CheckListData[] = response.data.map((item: any, index: number) => {
                        const planDate = item.plan_date || '';

                        // กำหนดสถานะตาม pm_status_id
                        // pm_status_id = 1 → รอดำเนินการตามแผน (pending - สีเทา)
                        // pm_status_id = 2 → ดำเนินการเรียบร้อย (completed - สีเขียว)
                        // pm_status_id = 3 → ไม่ได้ดำเนินการ (not_performed - สีแดง)
                        let status: 'completed' | 'pending' | 'not_performed' = 'pending';

                        if (item.pm_status_id === 2) {
                            status = 'completed'; // ดำเนินการเรียบร้อย
                        } else if (item.pm_status_id === 3) {
                            status = 'not_performed'; // ไม่ได้ดำเนินการ
                        } else {
                            status = 'pending'; // รอดำเนินการตามแผน (pm_status_id = 1 หรือค่าอื่นๆ)
                        }

                        // Format checkup_date if available (keep original format with time if present)
                        let formattedCheckupDate = '';
                        if (item.checkup_date) {
                            // Keep original format (e.g., "01/10/2568 08:30" or "01/10/2568")
                            formattedCheckupDate = item.checkup_date;
                        }

                        return {
                            id: (page - 1) * pageSize + index + 1,
                            workOrderNo: item.pm_no || '',
                            scheduledDate: planDate,
                            equipmentCode: item.EquipID || '',
                            equipmentName: item.EquipDescription || '',

                            equipmentType: (() => {
                                const code = item.equipType_code;
                                const name = item.equipType_name;
                                // ถ้าไม่มีทั้ง code และ name (null, undefined, empty string) ให้แสดง "-"
                                if ((!code || code === 'null' || code === 'undefined') &&
                                    (!name || name === 'null' || name === 'undefined')) {
                                    return '-';
                                }
                                // กรองค่าที่เป็น falsy หรือ "null" หรือ "undefined" ออก
                                const parts = [code, name]
                                    .filter(val => val && val !== 'null' && val !== 'undefined');
                                return parts.length > 0 ? parts.join(' - ') : '-';
                            })(),
                            location: item.locName || '',
                            checksheetName: item.checksheet_name || '',
                            frequency: item.frequency_name || '',
                            status: status,
                            performedBy: item.recorder || undefined,
                            performedDate: formattedCheckupDate || undefined,
                            planId: item.plan_id || '',
                            assignee_name: item.assignee_name || null,
                            assignee_emp_code: item.assignee_emp_code || null,
                            assign_status: item.assign_status || 0,
                            pmNo: item.pm_no || '',
                            part_name: item?.part_name || null,
                            department_name: item?.department_name || null,
                            company_name: item?.company_name || null,
                        };
                    });

                    setListData(mappedData);
                    setCurrentPage(response.page || page);
                    setTotalPages(response.lastPage || 1);
                    setTotalItems(response.total || 0);
                    return mappedData;
                } else {
                    setListData([]);
                    setTotalPages(1);
                    setTotalItems(0);
                    return [];
                }
            } catch (error) {
                console.error('Error fetching list data:', error);
                setListData([]);
                setTotalPages(1);
                setTotalItems(0);
                return [];
            } finally {
                setIsLoadingList(false);
            }
        }, []);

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

    // Fetch company options
    const fetchSelectCompany = async () => {
        try {
            const response = await callApi<any>('/v1/select/companysByLogin', 'POST');
            if (response && Array.isArray(response) && response.length > 0) {
                const options = response.map((item: any) => ({
                    value: item.id,
                    label: item.text
                }));
                setCompanyOptions(options);
            } else {
                setCompanyOptions([]);
            }
        } catch (error: any) {
            if (error?.response?.status === 404) {
                console.error('Company data not found (404).');
            } else {
                console.error('Failed to fetch companies:', error);
            }
            setCompanyOptions([]);
        }
    };

    // Fetch part (ฝ่าย) options by company
    const fetchSelectPart = async (companyId: string) => {
        try {
            const response = await callApi<any>(`/v1/select/partsBycompany/${companyId}`, 'POST');
            if (response && Array.isArray(response) && response.length > 0) {
                const options = response.map((item: any) => ({
                    value: item.id,
                    label: item.text
                }));
                setPartOptions(options);
            } else {
                setPartOptions([]);
            }
        } catch (error: any) {
            if (error?.response?.status === 404) {
                console.error('Part data not found (404).');
            } else {
                console.error('Failed to fetch parts:', error);
            }
            setPartOptions([]);
        }
    };

    // Fetch department (แผนก) options by part
    const fetchSelectDepartment = async (partId: string) => {
        try {
            const response = await callApi<any>(`/v1/select/departmentsBypart/${partId}`, 'POST');
            if (response && Array.isArray(response) && response.length > 0) {
                const options = response.map((item: any) => ({
                    value: item.id,
                    label: item.text
                }));
                setDepartmentOptions(options);
            } else {
                setDepartmentOptions([]);
            }
        } catch (error: any) {
            if (error?.response?.status === 404) {
                console.error('Department data not found (404).');
            } else {
                console.error('Failed to fetch departments:', error);
            }
            setDepartmentOptions([]);
        }
    };

    // Helper function to check if "มอบหมายงาน" button should be shown
    const shouldShowAssignButton = (): boolean => {
        if (typeof window === 'undefined') return false;
        try {
            const userStr = localStorage.getItem('user');
            if (!userStr) return false;

            const user = JSON.parse(userStr);
            const groupLevel = user?.group_level;

            // Check if group_level is 2, 5, or 7 (เหมือนกับหน้า checkup-today)
            return groupLevel === 2 || groupLevel === 5 || groupLevel === 7;
        } catch (error) {
            console.error('Error checking assign button condition:', error);
            return false;
        }
    };

    // Fetch assignees from API
    const fetchAssignees = async () => {
        try {
            // Get part_id from localStorage
            if (typeof window === 'undefined') return;

            const userStr = localStorage.getItem('user');
            if (!userStr) {
                console.error('User data not found in localStorage');
                return;
            }

            const user = JSON.parse(userStr);
            const partId = user?.part_id;

            if (!partId) {
                console.error('part_id not found in user data');
                return;
            }

            setIsLoadingAssignees(true);
            const response = await callApi<Array<{
                id?: string;
                text?: string;
                running_no?: number;
                user_id?: string;
                user_name?: string;
                name?: string;
                [key: string]: any;
            }> | {
                data?: Array<{
                    id?: string;
                    text?: string;
                    running_no?: number;
                    user_id?: string;
                    user_name?: string;
                    name?: string;
                    [key: string]: any;
                }>;
            }>(`/v1/users/user-in-company-and-parent?company_id=${user?.company_id}`, 'GET');
            // }>(`/v1/select/userCompanyLoginByPartId?part_id=${partId}`, 'GET');

            // Handle both array response and object with data property
            let dataArray: Array<any> = [];
            if (Array.isArray(response)) {
                dataArray = response;
            } else if (response && response.data && Array.isArray(response.data)) {
                dataArray = response.data;
            }

            if (dataArray.length > 0) {
                const transformedAssignees = dataArray.map((item) => ({
                    id: item.running_no || item.running_no || '',
                    name: `${item.firstName_th} ${item.lastName_th}`,
                    running_no: item.running_no || 0,
                    emp_code: item.empCode || 0
                })).filter(item => item.id && item.name.trim() !== '' && item.running_no > 0); // Filter out items without id, empty name, or invalid running_no

                setAssignees(transformedAssignees);
            } else {
                console.error('API response error: Invalid data structure or empty response');
                setAssignees([]);
            }
        } catch (error: any) {
            console.error('Error fetching assignees:', error);
            setAssignees([]);
        } finally {
            setIsLoadingAssignees(false);
        }
    };

    const handleAssignWork = (task: CheckListData) => {
        setSelectedTaskForAssign(task);
        setSelectedAssignee('');
        setIsAssignModalOpen(true);
        // Fetch assignees if not already loaded
        if (assignees.length === 0) {
            fetchAssignees();
        }
    };

    const handleCloseAssignModal = () => {
        setIsAssignModalOpen(false);
        setSelectedTaskForAssign(null);
        setSelectedAssignee('');
    };

    const handleConfirmAssign = async () => {
        if (!selectedAssignee) {
            Swal.fire({
                title: 'กรุณาเลือกผู้รับผิดชอบ',
                text: 'โปรดเลือกผู้รับผิดชอบก่อนบันทึก',
                icon: 'warning',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        if (!selectedTaskForAssign?.planId) {
            Swal.fire({
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่พบข้อมูล plan_id',
                icon: 'error',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        try {
            // Call API to assign work
            await callApi('/v1/maintenance-plan/assign-task-today', 'POST', {
                plan_id: selectedTaskForAssign.planId,
                assignee: selectedAssignee // running_no
            });

            // Close assign modal first to prevent overlapping
            handleCloseAssignModal();

            // Refresh the data and wait for it to complete
            let updatedData: CheckListData[] = [];
            if (viewMode === 'calendar') {
                if (calendarDateRange) {
                    updatedData = await fetchCalendarData(calendarDateRange.startDate, calendarDateRange.endDate, searchParams);
                }
            } else {
                updatedData = await fetchListData({ page: currentPage, pageSize: pageSize, dataSearch: searchParams });
            }

            // Update selectedEvent with fresh data if modal is still open
            if (modalOpen && selectedEvent && selectedTaskForAssign.planId) {
                const updatedEvent = updatedData.find(item => item.planId === selectedTaskForAssign.planId);
                if (updatedEvent) {
                    setSelectedEvent(updatedEvent);
                }
            }

            // Show success message after modal is closed
            Swal.fire(
                'มอบหมายงานสำเร็จ!',
                'งานถูกมอบหมายเรียบร้อยแล้ว',
                'success'
            );
        } catch (error: any) {
            console.error('Error assigning task:', error);
            Swal.fire({
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่สามารถมอบหมายงานได้',
                icon: 'error',
                confirmButtonText: 'ตกลง'
            });
        }
    };

    const handleReturnWork = (task: CheckListData) => {
        setSelectedTaskForReturn(task);
        setReturnReason('');
        setIsReturnModalOpen(true);
    };

    const handleCloseReturnModal = () => {
        setIsReturnModalOpen(false);
        setSelectedTaskForReturn(null);
        setReturnReason('');
    };

    const handleConfirmReturn = async () => {
        if (!returnReason.trim()) {
            Swal.fire({
                title: 'กรุณากรอกเหตุผล',
                text: 'โปรดกรอกเหตุผลในการคืนงานก่อนบันทึก',
                icon: 'warning',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        if (!selectedTaskForReturn?.planId) {
            Swal.fire({
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่พบข้อมูล plan_id',
                icon: 'error',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        try {
            await callApi('/v1/maintenance-plan/return-task-today', 'POST', {
                plan_id: selectedTaskForReturn.planId,
                remark: returnReason
            });

            // Close return modal first
            handleCloseReturnModal();

            // Refresh the data and wait for it to complete
            let updatedData: CheckListData[] = [];
            if (viewMode === 'calendar') {
                if (calendarDateRange) {
                    updatedData = await fetchCalendarData(calendarDateRange.startDate, calendarDateRange.endDate, searchParams);
                }
            } else {
                updatedData = await fetchListData({ page: currentPage, pageSize: pageSize, dataSearch: searchParams });
            }

            // Update selectedEvent with fresh data if modal is still open
            if (modalOpen && selectedEvent && selectedTaskForReturn.planId) {
                const updatedEvent = updatedData.find(item => item.planId === selectedTaskForReturn.planId);
                if (updatedEvent) {
                    setSelectedEvent(updatedEvent);
                }
            }

            Swal.fire('คืนงานสำเร็จ!', 'งานถูกคืนเรียบร้อยแล้ว', 'success');
        } catch (error: any) {
            console.error('Error returning task:', error);
            Swal.fire({
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่สามารถคืนงานได้',
                icon: 'error',
                confirmButtonText: 'ตกลง'
            });
        }
    };

    // Fetch equipment types and company on component mount
    useEffect(() => {
        fetchSelectEquipType();
        fetchSelectCompany();
        fetchAssignees();
    }, []);

    // Fetch part (ฝ่าย) when company is selected
    useEffect(() => {
        if (searchParams.company) {
            fetchSelectPart(searchParams.company);
            // Reset part and department when company changes
            setSearchParams(prev => ({ ...prev, department: '', division: '' }));
            setPartOptions([]);
            setDepartmentOptions([]);
        } else {
            setPartOptions([]);
            setDepartmentOptions([]);
        }
    }, [searchParams.company]);

    // Fetch department (แผนก) when part is selected
    useEffect(() => {
        if (searchParams.department) {
            fetchSelectDepartment(searchParams.department);
            // Reset division when part changes
            setSearchParams(prev => ({ ...prev, division: '' }));
            setDepartmentOptions([]);
        } else {
            setDepartmentOptions([]);
        }
    }, [searchParams.department]);

    // Inject CSS for calendar event scrolling
    useEffect(() => {
        const styleId = 'calendar-event-scroll-styles';
        if (document.getElementById(styleId)) {
            return; // Style already injected
        }

        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            /* จำกัดความสูงของ event container ให้แสดงแค่ 5 รายการ และทำให้ scroll ได้ */
            .fc-daygrid-day-events {
                max-height: calc(2.25rem * 5) !important; /* ความสูงของ 5 event (แต่ละ event ≈ 2.25rem) */
                overflow-y: auto !important;
                overflow-x: hidden !important;
                scroll-behavior: smooth;
            }

            /* แสดง Loading spinner ในช่องวันที่เมื่อมีการโหลดข้อมูลเพิ่ม */
            .day-loading-spinner {
                display: flex;
                justify-content: center;
                padding: 4px;
            }
            .day-loading-spinner::after {
                content: "";
                width: 12px;
                height: 12px;
                border: 2px solid #ffffff;
                border-top-color: transparent;
                border-radius: 50%;
                animation: day-spinner 0.6s linear infinite;
            }
            @keyframes day-spinner {
                to {transform: rotate(360deg);}
            }
            
            /* ปรับ scrollbar ให้ดูดีขึ้น */
            .fc-daygrid-day-events::-webkit-scrollbar {
                width: 4px;
            }
            
            .fc-daygrid-day-events::-webkit-scrollbar-track {
                background: transparent;
            }
            
            .fc-daygrid-day-events::-webkit-scrollbar-thumb {
                background: #cbd5e1;
                border-radius: 2px;
            }
            
            .fc-daygrid-day-events::-webkit-scrollbar-thumb:hover {
                background: #94a3b8;
            }
            
            /* Dark mode scrollbar */
            .dark .fc-daygrid-day-events::-webkit-scrollbar-thumb {
                background: #475569;
            }
            
            .dark .fc-daygrid-day-events::-webkit-scrollbar-thumb:hover {
                background: #64748b;
            }
            
            /* ปรับ event height ให้สม่ำเสมอ */
            .fc-daygrid-event {
                margin-bottom: 0.25rem;
            }
        `;
        document.head.appendChild(style);

        return () => {
            const existingStyle = document.getElementById(styleId);
            if (existingStyle) {
                existingStyle.remove();
            }
        };
    }, []);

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

    // Reset calendar API called flag when view mode changes
    useEffect(() => {
        calendarApiCalledRef.current = false;
    }, [viewMode]);

    // Initialize calendar date range and search params on component mount
    useEffect(() => {
        // ตั้งค่าเริ่มต้นของ calendarDateRange เป็นช่วงวันที่ที่แสดงจริงในปฏิทิน
        // FullCalendar จะแสดงวันที่จากเดือนก่อนหน้าและถัดไปด้วย
        const today = dayjs();
        const startOfMonth = today.startOf('month');
        const endOfMonth = today.endOf('month');

        // คำนวณวันที่แรกที่แสดงในปฏิทิน (วันแรกของสัปดาห์ที่เดือนเริ่ม)
        const firstDayOfWeek = startOfMonth.day(); // 0 = Sunday, 1 = Monday, etc.
        const calendarStart = startOfMonth.subtract(firstDayOfWeek, 'day');

        // คำนวณวันสุดท้ายที่แสดงในปฏิทิน (วันสุดท้ายของสัปดาห์ที่เดือนสิ้นสุด)
        const lastDayOfWeek = endOfMonth.day();
        const daysToAdd = 6 - lastDayOfWeek; // จำนวนวันที่ต้องเพิ่มเพื่อให้ครบสัปดาห์
        const calendarEnd = endOfMonth.add(daysToAdd, 'day');

        const startDate = calendarStart.format('YYYY-MM-DD');
        const endDate = calendarEnd.format('YYYY-MM-DD');

        setCalendarDateRange({ startDate, endDate });

        // ตั้งค่าเริ่มต้นของวันที่ใน searchParams
        const startDateBuddhist = formatToBuddhistDate(calendarStart);
        const endDateBuddhist = formatToBuddhistDate(calendarEnd);

        setSearchParams(prev => ({
            ...prev,
            startDate: startDateBuddhist,
            endDate: endDateBuddhist
        }));
    }, []);

    // Fetch calendar data when view mode is 'calendar'
    useEffect(() => {
        if (viewMode === 'calendar') {
            // ใช้ช่วงวันที่ที่แสดงจริงในปฏิทิน (full calendar week) เหมือนตอนเริ่มต้น
            const today = dayjs();
            const startOfMonth = today.startOf('month');
            const endOfMonth = today.endOf('month');

            // คำนวณวันที่แรกที่แสดงในปฏิทิน (วันแรกของสัปดาห์ที่เดือนเริ่ม)
            const firstDayOfWeek = startOfMonth.day(); // 0 = Sunday, 1 = Monday, etc.
            const calendarStart = startOfMonth.subtract(firstDayOfWeek, 'day');

            // คำนวณวันสุดท้ายที่แสดงในปฏิทิน (วันสุดท้ายของสัปดาห์ที่เดือนสิ้นสุด)
            const lastDayOfWeek = endOfMonth.day();
            const daysToAdd = 6 - lastDayOfWeek; // จำนวนวันที่ต้องเพิ่มเพื่อให้ครบสัปดาห์
            const calendarEnd = endOfMonth.add(daysToAdd, 'day');

            const startDate = calendarStart.format('YYYY-MM-DD');
            const endDate = calendarEnd.format('YYYY-MM-DD');

            // เก็บช่วงวันที่เริ่มต้น
            setCalendarDateRange({ startDate, endDate });

            fetchCalendarData(startDate, endDate);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewMode]);

    // Set default date range from calendar when switching to list view
    useEffect(() => {
        if (viewMode === 'list' && calendarDateRange) {
            // แปลงจาก ISO format (YYYY-MM-DD) เป็น Buddhist format (DD MMMM BBBB)
            const startDateISO = calendarDateRange.startDate;
            const endDateISO = calendarDateRange.endDate;

            if (startDateISO && endDateISO) {
                const startDateBuddhist = formatToBuddhistDate(dayjs(startDateISO));
                const endDateBuddhist = formatToBuddhistDate(dayjs(endDateISO));

                // ตั้งค่าตามช่วงวันที่ของปฏิทินเสมอเมื่อเปลี่ยนเป็น list view
                // แต่เช็คว่า searchParams ยังไม่ตรงกับ calendarDateRange ก่อนอัพเดท
                setSearchParams(prev => {
                    const prevStartISO = convertBuddhistToISO(prev.startDate);
                    const prevEndISO = convertBuddhistToISO(prev.endDate);

                    // ถ้าค่าเดิมตรงกับ calendarDateRange แล้ว ไม่ต้องอัพเดท
                    if (prevStartISO === startDateISO && prevEndISO === endDateISO) {
                        return prev;
                    }

                    return {
                        ...prev,
                        startDate: startDateBuddhist,
                        endDate: endDateBuddhist
                    };
                });
            }
        }
    }, [viewMode, calendarDateRange]);

    // Fetch list data when view mode is 'list' or page changes
    useEffect(() => {
        if (viewMode === 'list') {
            fetchListData({ page: currentPage, pageSize: pageSize, dataSearch: searchParams });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewMode, currentPage, pageSize]);

    // Convert data to calendar events with useMemo to ensure recalculation when data changes
    const calendarEvents = useMemo(() => {
        return checkListData.map(item => ({
            id: String(item.id),
            title: item.workOrderNo,
            start: item.scheduledDate,
            backgroundColor:
                item.status === 'completed' ? '#10b981' :
                    item.status === 'pending' ? '#6b7280' :
                        '#ef4444',
            borderColor:
                item.status === 'completed' ? '#10b981' :
                    item.status === 'pending' ? '#6b7280' :
                        '#ef4444',
            extendedProps: {
                ...item
            }
        }));
    }, [checkListData]);

    // Define columns for DataTable
    const columns: Column[] = [
        {
            id: 'index',
            label: 'ลำดับ',
            align: 'center',
            width: '80px',
            // verticalAlign: 'top',
            renderCell: (value, row) => {
                const index = listData.findIndex(item => item.id === row.id);
                const globalIndex = (currentPage - 1) * pageSize + index + 1;
                return <div className="whitespace-nowrap">{globalIndex}</div>;
            }
        },
        {
            id: 'company_name',
            label: 'ชื่อบริษัท',
            align: 'center',
            // verticalAlign: 'top',
            sortable: true,
            nowrap: true,
            renderCell: (value, row) => {
                return (
                    <>{row.company_name}</>
                );
            }
        },
        {
            id: 'workOrderNo',
            label: 'เลขที่ใบงาน PM',
            align: 'center',
            // verticalAlign: 'top',
            sortable: true,
            nowrap: true,
            renderCell: (value, row) => {
                const planIdParam = row.planId ? `?part_id=${row.planId}` : '';
                return (
                    <a
                        href={`/pm-plan/checkup-history/view/${row.id}${planIdParam}`}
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
            id: 'scheduledDate',
            label: 'วันที่กำหนดตรวจเช็ค',
            align: 'center',
            // verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => {
                const dateStr = value as string;
                // ถ้า dateStr เป็น format "DD/MM/BBBB HH:mm" ให้แยกเฉพาะส่วนวันที่
                if (dateStr && dateStr.includes(' ')) {
                    const datePart = dateStr.split(' ')[0];
                    return (
                        <div className="whitespace-nowrap">
                            {datePart}
                        </div>
                    );
                }
                // ถ้าเป็น format อื่น ให้ format ด้วย dayjs
                return (
                    <div className="whitespace-nowrap">
                        {dayjs(dateStr).format('DD/MM/BBBB')}
                    </div>
                );
            }
        },
        {
            id: 'equipment',
            label: 'อุปกรณ์',
            align: 'left',
            // verticalAlign: 'top',
            // minWidth: '150px',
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
            // verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'location',
            label: 'ตำแหน่งที่ตั้ง',
            align: 'center',
            // verticalAlign: 'top',
            sortable: true,
            nowrap: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'checksheetName',
            label: 'ชื่อเช็คชีท',
            align: 'left',
            // verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="max-w-xs truncate" title={value as string}>
                    {value}
                </div>
            )
        },
        {
            id: 'frequency',
            label: 'ความถี่',
            align: 'center',
            // verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'department_name',
            label: 'หน่วยงานที่รับผิดชอบ',
            align: 'center',
            // verticalAlign: 'top',
            sortable: true,
            renderCell: (value, row) => (
                <div className="whitespace-nowrap">
                    {row.part_name ? `${row.part_name} ` : ''}
                    {row.department_name ? ` / ${row.department_name}` : ''}
                </div>
            )
        },
        {
            id: 'status',
            label: 'สถานะ',
            align: 'center',
            // verticalAlign: 'top',
            renderCell: (value, row) => {
                const status = value as string;
                const statusConfig = {
                    completed: { label: 'ดำเนินการเรียบร้อย', className: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
                    pending: { label: 'รอดำเนินการตามแผน', className: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200' },
                    not_performed: { label: 'ไม่ได้ดำเนินการ', className: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' }
                };
                const config = statusConfig[status as keyof typeof statusConfig];

                if (status === 'completed') {
                    return (
                        <div className="flex flex-col gap-1">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${config.className}`}>
                                {config.label}
                            </span>
                            <div className="text-xs text-cyan-500 dark:text-gray-400">
                                <div>โดย: {row.performedBy || '-'}</div>
                                <div>วันที่: {row.performedDate || '-'}</div>
                            </div>
                        </div>
                    );
                }

                // สำหรับ 'pending' และ 'not_performed' แสดง badge + ผู้รับผิดชอบ
                return (
                    <div className="flex flex-col gap-1">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${config.className}`}>
                            {config.label}
                        </span>
                        <div className="text-xs text-cyan-500 dark:text-gray-400">
                            <div>ผู้รับผิดชอบ: [{row?.assignee_emp_code}] {row.assignee_name?.trim() || '-'}</div>
                        </div>
                    </div>
                );
            }
        }
    ];

    return (
        <>
            <div className="w-full p-4">
                <PageBreadCrumb
                    pageTitle="ตรวจสอบรายการตามแผน"
                    pageName={[
                        "วางแผนการบำรุงรักษา",
                        "ตรวจสอบรายการตามแผน"
                    ]}
                    paths={[
                        '',
                        '/pm-plan',
                        '/pm-plan/list-check'
                    ]}
                />
            </div>
            <div className="w-full p-4 -mt-4">
                {/* Filter Toggle Button */}
                <div className="flex justify-end mb-4 items-end">
                    <Button
                        variant="outline"
                        onClick={() => setShowSearchForm(!showSearchForm)}
                        className="flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                        </svg>
                        {showSearchForm ? 'ซ่อนตัวกรอง' : 'กรองข้อมูลค้นหา'}
                    </Button>
                </div>

                {/* Search Form */}
                {showSearchForm && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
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
                                    placeholder="เลขที่ใบงาน PM, เลขอุปกรณ์, เช็คชีท"
                                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                                />
                            </div>

                            {/* ผู้รับผิดชอบ */}
                            <div>
                                <Label className="block text-sm font-medium mb-2">
                                    ผู้รับผิดชอบ
                                </Label>
                                <Select2
                                    options={[
                                        { value: '', label: 'ทั้งหมด' },
                                        ...assignees.map(a => ({
                                            value: String(a.running_no),
                                            label: `[${a.emp_code}] - ${a.name}`
                                        }))
                                    ]}
                                    value={searchParams.assigneeId}
                                    onChange={(value) => setSearchParams(prev => ({ ...prev, assigneeId: value }))}
                                    placeholder={isLoadingAssignees ? 'กำลังโหลด...' : 'เลือกผู้รับผิดชอบ'}
                                    isSearchable={true}
                                    disabled={isLoadingAssignees}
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
                            {/* บริษัท */}
                            <div>
                                <Label className="block text-sm font-medium mb-2">
                                    บริษัท
                                </Label>
                                <Select2
                                    options={[
                                        { value: '', label: 'ทั้งหมด' },
                                        ...companyOptions
                                    ]}
                                    value={searchParams.company}
                                    onChange={(value) => setSearchParams(prev => ({ ...prev, company: value, department: '', division: '' }))}
                                    placeholder="เลือกบริษัท"
                                    isSearchable={true}
                                />
                            </div>

                            {/* ฝ่าย */}
                            <div>
                                <Label className="block text-sm font-medium mb-2">
                                    ฝ่าย
                                </Label>
                                <Select2
                                    options={[
                                        { value: '', label: 'ทั้งหมด' },
                                        ...partOptions
                                    ]}
                                    value={searchParams.department}
                                    onChange={(value) => setSearchParams(prev => ({ ...prev, department: value, division: '' }))}
                                    placeholder="เลือกฝ่าย"
                                    isSearchable={true}
                                    disabled={!searchParams.company}
                                />
                            </div>

                            {/* แผนก */}
                            <div>
                                <Label className="block text-sm font-medium mb-2">
                                    แผนก
                                </Label>
                                <Select2
                                    options={[
                                        { value: '', label: 'ทั้งหมด' },
                                        ...departmentOptions
                                    ]}
                                    value={searchParams.division}
                                    onChange={(value) => setSearchParams(prev => ({ ...prev, division: value }))}
                                    placeholder="เลือกแผนก"
                                    isSearchable={true}
                                    disabled={!searchParams.department}
                                />
                            </div>
                            {viewMode === 'list' ? (
                                // วันที่ตรวจเช็ค (เริ่มต้น)
                                <>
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
                                </>

                            ) : (
                                <>
                                    <div className="flex items-end gap-3 mb-2">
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
                                    <div></div>
                                </>
                            )}

                            {/* แถวปุ่มสำหรับ List view (เมื่อมีวันที่เริ่ม-สิ้นสุดอยู่แล้ว) */}
                            {viewMode === 'list' && (
                                <>
                                    <div></div>
                                    <div className="flex items-end gap-3">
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
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* View Toggle Buttons */}
                <div className="flex justify-end gap-2 mb-6">
                    <button
                        onClick={() => setViewMode('calendar')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${viewMode === 'calendar'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        มุมมองปฏิทิน
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${viewMode === 'list'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                        </svg>
                        มุมมองลิสต์รายการ
                    </button>
                </div>

                {/* Calendar View */}
                {viewMode === 'calendar' && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-2 text-xs relative">
                        {isLoadingCalendar && (
                            <div className="absolute inset-0 bg-white/80 dark:bg-gray-800/80 flex items-center justify-center z-50 rounded-lg">
                                <div className="flex flex-col items-center gap-3">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                                    <p className="text-sm text-gray-600 dark:text-gray-300">กำลังโหลดข้อมูล...</p>
                                </div>
                            </div>
                        )}
                        <FullCalendar
                            // NOTE:
                            // อย่าใช้ key แบบ dynamic จาก checkListData
                            // เพราะจะทำให้ FullCalendar ถูก unmount/mount ใหม่ทุกครั้งที่โหลดข้อมูล
                            // ส่งผลให้ไม่สามารถเปลี่ยนเดือนหรือสลับแท็บ "สัปดาห์" ได้ (มันจะเด้งกลับมาที่เดือนปัจจุบันตลอด)
                            plugins={[dayGridPlugin, interactionPlugin]}
                            initialView="dayGridMonth"
                            locale={thLocale}
                            events={calendarEvents}
                            headerToolbar={{
                                left: 'prev,next today',
                                center: 'title',
                                right: 'dayGridMonth,dayGridWeek'
                            }}
                            buttonText={{
                                today: 'วันนี้',
                                month: 'เดือน',
                                week: 'สัปดาห์'
                            }}
                            height="auto"
                            editable={true}
                            dayMaxEvents={false}
                            datesSet={(dateInfo) => {
                                // ถ้าสลับ view ระหว่าง เดือน / สัปดาห์ ให้เด้งกลับมาที่ "วันนี้" เสมอ
                                const currentViewType = dateInfo.view.type;
                                const prevViewType = lastCalendarViewTypeRef.current;

                                if (prevViewType && prevViewType !== currentViewType) {
                                    // เปลี่ยนจาก month <-> week → รีเซ็ตเป็นวันนี้
                                    const calendarApi = dateInfo.view.calendar;
                                    calendarApi.today();
                                    lastCalendarViewTypeRef.current = currentViewType;
                                    // datesSet จะถูกเรียกซ้ำอีกครั้งหลังจาก today() แล้วค่อยเซ็ต range + เรียก API
                                    return;
                                }

                                lastCalendarViewTypeRef.current = currentViewType;

                                // Log และเรียก API เมื่อช่วงวันที่ของ view ปัจจุบันเปลี่ยน
                                if (dateInfo.start && dateInfo.end) {
                                    const viewTypeLabel = currentViewType === 'dayGridMonth' ? 'เดือน' : 'สัปดาห์';
                                    const title = dateInfo.view.title; // เช่น "พฤศจิกายน 2568"
                                    const startDate = dayjs(dateInfo.start).format('YYYY-MM-DD');
                                    const endDate = dayjs(dateInfo.end).subtract(1, 'day').format('YYYY-MM-DD'); // FullCalendar end date is exclusive

                                    console.log(`${viewTypeLabel} ${title}`);
                                    console.log(`start_date : ${startDate}`);
                                    console.log(`end_date : ${endDate}`);

                                    // เก็บช่วงวันที่ของปฏิทิน
                                    setCalendarDateRange({ startDate, endDate });

                                    // เก็บช่วงวันที่เริ่มต้นจาก FullCalendar ครั้งแรก (ถ้ายังไม่มี)
                                    setInitialCalendarRange(prev => prev || { startDate, endDate });

                                    // เรียก API เพื่อดึงข้อมูล
                                    fetchCalendarData(startDate, endDate);
                                }
                            }}
                            eventClick={(info) => {
                                const eventData = info.event.extendedProps as CheckListData;
                                console.log("--------------------- eventData -------------------")
                                console.log(eventData)
                                setSelectedEvent(eventData);
                                setModalOpen(true);
                            }}
                            eventDrop={(info) => {
                                // Handle event drop - update the date
                                const eventId = Number(info.event.id);
                                const newDate = dayjs(info.event.start).format('YYYY-MM-DD');
                                console.log(`Event ${eventId} moved to ${newDate}`);
                                // TODO: Call API to update the date
                                alert(`ย้ายงาน ${info.event.title} ไปวันที่ ${dayjs(newDate).format('DD/MM/BBBB')}`);
                            }}
                            eventContent={(arg) => {
                                const isLoadMore = arg.event.extendedProps.isLoadingMore;
                                if (isLoadMore) {
                                    return (
                                        <div className="p-1 text-xs flex items-center justify-center gap-2 text-white font-medium">
                                            <div className="day-loading-spinner"></div>
                                            <div className="truncate">{arg.event.title}</div>
                                        </div>
                                    );
                                }
                                return (
                                    <div className="p-1 text-xs">
                                        <div className="font-semibold truncate">{arg.event.title}</div>
                                    </div>
                                );
                            }}
                            dayCellDidMount={(arg) => {
                                // Find the events container in this day cell
                                const dateStr = dayjs(arg.date).format('YYYY-MM-DD');
                                const eventsContainer = arg.el.querySelector('.fc-daygrid-day-events');

                                if (eventsContainer) {
                                    eventsContainer.addEventListener('scroll', (e) => {
                                        const target = e.target as HTMLElement;
                                        // Check if scrolled to bottom (with 10px threshold)
                                        if (target.scrollHeight - target.scrollTop <= target.clientHeight + 10) {
                                            loadMoreForDate(dateStr);
                                        }
                                    });
                                }
                            }}
                        />
                        {/* Legend */}
                        <div className="flex flex-col items-start gap-3 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#6b7280' }}></div>
                                <span className="text-sm text-gray-700 dark:text-gray-300">รอดำเนินการตามแผน</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#10b981' }}></div>
                                <span className="text-sm text-gray-700 dark:text-gray-300">ดำเนินการเรียบร้อย</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#ef4444' }}></div>
                                <span className="text-sm text-gray-700 dark:text-gray-300">ไม่ได้ดำเนินการ</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* List View */}
                {viewMode === 'list' && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-2 text-sm relative">
                        {isLoadingList && (
                            <div className="absolute inset-0 bg-white/80 dark:bg-gray-800/80 flex items-center justify-center z-50 rounded-lg">
                                <div className="flex flex-col items-center gap-3">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                                    <p className="text-sm text-gray-600 dark:text-gray-300">กำลังโหลดข้อมูล...</p>
                                </div>
                            </div>
                        )}

                        <DataTable
                            columns={columns}
                            data={listData}
                            initialPageSize={10}
                            // hasPagination={true}
                            isLoading={isLoadingList}
                            onFetchData={fetchListData}
                            totalCount={totalItems}
                            stateSave={true}
                            stateDuration={0}
                        />
                        {/* Custom Pagination */}
                        {!isLoadingList && (
                            <div className="flex flex-col md:flex-row justify-between items-center mt-4 gap-4 px-4 py-3 border-t border-gray-200 dark:border-gray-700">
                                <div className="flex items-center space-x-2">
                                    <label
                                        htmlFor="list-check-page-size"
                                        className="text-sm text-gray-600 dark:text-gray-400"
                                    >
                                        แสดง
                                    </label>
                                    <select
                                        id="list-check-page-size"
                                        className="border rounded px-2 py-1 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                        value={pageSize}
                                        onChange={(e) => {
                                            setPageSize(Number(e.target.value));
                                            setCurrentPage(1);
                                        }}
                                    >
                                        {pageSizeOptions.map((size) => (
                                            <option key={size} value={size}>
                                                {size}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="text-sm text-gray-600 dark:text-gray-400">รายการต่อหน้า</span>
                                </div>

                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                    แสดง {listData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} ถึง{" "}
                                    {Math.min(currentPage * pageSize, totalItems)}{" "}
                                    จากทั้งหมด {totalItems} รายการ
                                </div>

                                <div className="flex items-center space-x-1">
                                    <button
                                        className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-800"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage(1)}
                                    >
                                        «
                                    </button>
                                    <button
                                        className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-800"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                                    >
                                        ‹
                                    </button>

                                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                        let pageNum;
                                        if (totalPages <= 5) {
                                            pageNum = i + 1;
                                        } else if (currentPage <= 3) {
                                            pageNum = i + 1;
                                        } else if (currentPage >= totalPages - 2) {
                                            pageNum = totalPages - 4 + i;
                                        } else {
                                            pageNum = currentPage - 2 + i;
                                        }

                                        return (
                                            <button
                                                key={pageNum}
                                                className={`px-3 py-1 rounded border ${currentPage === pageNum
                                                    ? "bg-blue-500 text-white border-blue-500"
                                                    : "border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-800"
                                                    }`}
                                                onClick={() => setCurrentPage(pageNum)}
                                            >
                                                {pageNum}
                                            </button>
                                        );
                                    })}

                                    <button
                                        className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-800"
                                        disabled={currentPage === totalPages}
                                        onClick={() =>
                                            setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                                        }
                                    >
                                        ›
                                    </button>
                                    <button
                                        className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-800"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage(totalPages)}
                                    >
                                        »
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Event Detail Modal */}
            {modalOpen && selectedEvent && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1060] p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                รายละเอียดงานตรวจเช็ค
                            </h2>
                            <button
                                onClick={() => setModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-4">
                            {/* เลขที่ใบงาน PM */}
                            <div className="grid grid-cols-3 gap-4 items-center">
                                <div className="font-medium text-gray-700 dark:text-gray-300">เลขที่ใบงาน PM:</div>
                                <div className="col-span-2 flex items-center justify-between">
                                    <span className="text-gray-900 dark:text-white font-semibold">
                                        <a
                                            href={`/pm-plan/checkup-history/view/${selectedEvent.id}${selectedEvent.planId ? `?part_id=${selectedEvent.planId}` : ''}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 dark:text-blue-400 hover:underline"
                                        >
                                            {selectedEvent.pmNo || '-'}
                                        </a>
                                    </span>
                                    {/* ปุ่มมอบหมายงาน / รอมอบหมายงานใหม่ (ตำแหน่งเดียวกัน) */}
                                    {selectedEvent.status === 'pending' &&
                                        shouldShowAssignButton() &&
                                        parseDateAndCheckFuture(selectedEvent.scheduledDate).isFuture &&
                                        Number(selectedEvent.assign_status || 0) === 1 && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => handleAssignWork(selectedEvent)}
                                                className="!bg-red-600 !text-white hover:!bg-red-700 !border-red-600 px-4 py-2"
                                            >
                                                รอมอบหมายงานใหม่
                                            </Button>
                                        )}
                                    {selectedEvent.status === 'pending' &&
                                        shouldShowAssignButton() &&
                                        !selectedEvent.assignee_name &&
                                        (Number(selectedEvent.assign_status || 0) !== 1) && (
                                            <Button
                                                type="button"
                                                variant="primary"
                                                onClick={() => handleAssignWork(selectedEvent)}
                                                className="primary-root text-white px-4 py-2"
                                            >
                                                มอบหมายงาน
                                            </Button>
                                        )}
                                </div>
                            </div>

                            {/* วันที่กำหนดตรวจเช็ค */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">วันที่กำหนดตรวจเช็ค:</div>
                                <div className="col-span-2 text-gray-900 dark:text-white">
                                    {selectedEvent.scheduledDate
                                        ? (selectedEvent.scheduledDate.includes(' ')
                                            ? selectedEvent.scheduledDate.split(' ')[0]
                                            : dayjs(selectedEvent.scheduledDate).format('DD/MM/BBBB'))
                                        : '-'
                                    }
                                </div>
                            </div>

                            {/* ผู้รับผิดชอบ - แสดงตามสถานะ */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">ผู้รับผิดชอบ:</div>
                                <div className="col-span-2 text-gray-900 dark:text-white">
                                    {selectedEvent.assignee_name ?
                                        (

                                            <div className="flex items-center gap-2">
                                                <span>{selectedEvent.assignee_emp_code ? `[${selectedEvent.assignee_emp_code}] ` : ''}{selectedEvent.assignee_name}</span>
                                                {parseDateAndCheckFuture(selectedEvent.scheduledDate).isFuture &&
                                                    Number(selectedEvent.assign_status || 0) === 1 &&
                                                    shouldShowAssignButton() && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleAssignWork(selectedEvent)}
                                                            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                                                            title="มอบหมายงานใหม่"
                                                        >
                                                            <svg
                                                                className="w-4 h-4"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                    strokeWidth={2}
                                                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                                                />
                                                            </svg>
                                                        </button>
                                                    )}
                                            </div>
                                        ) : selectedEvent.status === 'pending' ? (
                                            'รอมอบหมายงาน'
                                        ) : selectedEvent.status === 'completed' ? (
                                            selectedEvent.performedBy || '-'
                                        ) : (
                                            '-'
                                        )}
                                </div>
                            </div>

                            {/* รหัสอุปกรณ์ */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">รหัสอุปกรณ์:</div>
                                <div className="col-span-2 text-gray-900 dark:text-white">
                                    {selectedEvent.equipmentCode || '-'}
                                </div>
                            </div>

                            {/* ชื่ออุปกรณ์ */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">ชื่ออุปกรณ์:</div>
                                <div className="col-span-2 text-gray-900 dark:text-white">
                                    {selectedEvent.equipmentName || '-'}
                                </div>
                            </div>

                            {/* ประเภทอุปกรณ์ */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">ประเภทอุปกรณ์:</div>
                                <div className="col-span-2 text-gray-900 dark:text-white">
                                    {selectedEvent.equipmentType || '-'}
                                </div>
                            </div>

                            {/* ตำแหน่งที่ตั้ง */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">ตำแหน่งที่ตั้ง:</div>
                                <div className="col-span-2 text-gray-900 dark:text-white">
                                    {selectedEvent.location || '-'}
                                </div>
                            </div>

                            {/* ชื่อเช็คชีท */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">ชื่อเช็คชีท:</div>
                                <div className="col-span-2 text-gray-900 dark:text-white">
                                    {selectedEvent.checksheetName || '-'}
                                </div>
                            </div>

                            {/* ความถี่ */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">ความถี่:</div>
                                <div className="col-span-2 text-gray-900 dark:text-white">
                                    {selectedEvent.frequency || '-'}
                                </div>
                            </div>

                            {/* สถานะ */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="font-medium text-gray-700 dark:text-gray-300">สถานะ:</div>
                                <div className="col-span-2">
                                    {selectedEvent.status === 'completed' && (
                                        <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                            ดำเนินการเรียบร้อย
                                        </span>
                                    )}
                                    {selectedEvent.status === 'pending' && (
                                        <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200">
                                            รอดำเนินการตามแผน
                                        </span>
                                    )}
                                    {selectedEvent.status === 'not_performed' && (
                                        <span className="px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                                            ไม่ได้ดำเนินการ
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setModalOpen(false)}
                                className="px-6 py-2.5"
                            >
                                ปิด
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                onClick={() => {
                                    const planIdParam = selectedEvent.planId ? `?part_id=${selectedEvent.planId}` : '';
                                    window.open(`/pm-plan/checkup-history/view/${selectedEvent.id}${planIdParam}`, '_blank');
                                }}
                                className="primary-root text-white px-6 py-2.5"
                            >
                                ดูรายละเอียดเพิ่มเติม
                            </Button>
                            {selectedEvent.status === 'pending' &&
                                selectedEvent.assignee_name &&
                                parseDateAndCheckFuture(selectedEvent.scheduledDate).isFuture &&
                                Number(selectedEvent.assign_status || 0) !== 1 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => handleReturnWork(selectedEvent)}
                                        className="flex items-center gap-2 !border-orange-500 !text-orange-600 hover:!bg-orange-50 dark:hover:!bg-orange-900/20 px-6 py-2.5"
                                    >
                                        <svg
                                            className="w-4 h-4"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                            />
                                        </svg>
                                        คืนงาน
                                    </Button>
                                )}
                        </div>
                    </div>
                </div>
            )}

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

            {/* Assign Work Modal */}
            {isAssignModalOpen && selectedTaskForAssign && (
                <div
                    className="fixed inset-0 z-[1060] flex items-center justify-center overflow-y-auto p-4"
                    style={{ backgroundColor: 'color-mix(in oklab, var(--color-gray-800) 50%, transparent)' }}
                >
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-center">
                                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                                    มอบหมายงาน
                                </h2>
                                <button
                                    onClick={handleCloseAssignModal}
                                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6">
                            {/* Task Information */}
                            <div className="mb-6">
                                <h3 className="text-lg font-bold text-blue-600 dark:text-blue-400 mb-2">
                                    {selectedTaskForAssign.checksheetName}
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                                    <span className="font-medium">เลขที่ใบงาน PM:</span> {selectedTaskForAssign.workOrderNo}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    <span className="font-medium">อุปกรณ์:</span> {selectedTaskForAssign.equipmentCode} - {selectedTaskForAssign.equipmentName.replace('อุปกรณ์ : ', '')}
                                </p>
                            </div>

                            {/* Assignee Dropdown */}
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    เลือกผู้รับผิดชอบ <span className="text-red-500">*</span>
                                </label>
                                <Select
                                    value={selectedAssignee || undefined}
                                    onChange={(value) => setSelectedAssignee(value)}
                                    placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                    className="w-full"
                                    size="large"
                                    showSearch
                                    loading={isLoadingAssignees}
                                    disabled={isLoadingAssignees}
                                    getPopupContainer={(trigger) => {
                                        // Find the modal container
                                        const modal = trigger.closest('[class*="fixed"]');
                                        return modal || document.body;
                                    }}
                                    dropdownStyle={{ zIndex: 1070 }}
                                    filterOption={(input, option) =>
                                        (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                    }
                                    options={assignees.map(assignee => ({
                                        value: assignee.running_no,
                                        label: assignee.name
                                    }))}
                                />
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                            <Button
                                variant="outline"
                                onClick={handleCloseAssignModal}
                            >
                                ยกเลิก
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleConfirmAssign}
                                className="primary-root text-white"
                                disabled={!selectedAssignee}
                            >
                                บันทึก
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Return Work Modal */}
            {isReturnModalOpen && selectedTaskForReturn && (
                <div
                    className="fixed inset-0 z-[1060] flex items-center justify-center overflow-y-auto p-4"
                    style={{ backgroundColor: 'color-mix(in oklab, var(--color-gray-800) 50%, transparent)' }}
                >
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-center">
                                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">คืนงาน</h2>
                                <button
                                    onClick={handleCloseReturnModal}
                                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6">
                            {/* Task Information */}
                            <div className="mb-6">
                                <h3 className="text-lg font-bold text-blue-600 dark:text-blue-400 mb-2">
                                    {selectedTaskForReturn.checksheetName}
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                                    <span className="font-medium">เลขที่ใบงาน PM:</span> {selectedTaskForReturn.pmNo || '-'}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    <span className="font-medium">อุปกรณ์:</span> {selectedTaskForReturn.equipmentCode} - {selectedTaskForReturn.equipmentName}
                                </p>
                            </div>

                            {/* Return Reason TextArea */}
                            <div className="mb-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    เหตุผลในการคืนงาน <span className="text-red-500">*</span>
                                </label>
                                <TextArea
                                    value={returnReason}
                                    onChange={(e) => setReturnReason(e.target.value)}
                                    placeholder="กรุณากรอกเหตุผลในการคืนงาน..."
                                    rows={4}
                                    className="w-full"
                                />
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                            <Button variant="outline" onClick={handleCloseReturnModal}>
                                ยกเลิก
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleConfirmReturn}
                                className="primary-root text-white"
                                disabled={!returnReason.trim()}
                            >
                                บันทึก
                            </Button>
                        </div>
                    </div>
                </div>
            )}

        </>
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
                        flex items-center justify-center h-8 w-8 rounded-full cursor-pointer
                        ${isToday ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300' : ''}
                        ${isSelected ? 'bg-blue-500 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}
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