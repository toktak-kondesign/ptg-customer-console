'use client';
import React, { useState, useRef, useEffect } from 'react';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import Select2 from '@/components/ui/select/Select2';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import { getServiceStatusByRunningNo } from '@/components/pj/constant';
import AsyncSelect from 'react-select/async';
import { SingleValue } from 'react-select';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
import SelectActualCost from '@/components/select/SelectActualCost';
import SelectEstimatedCost from '@/components/select/SelectEstimatedCost';
import SelectEquip from '@/components/select/SelectEquip';
import SelectCompany from '@/components/select/SelectCompany';
import SelectEngineer from '@/components/select/SelectEngineer';
import SelectForeman from '@/components/select/SelectForeman';
import SelectHeadTechnician from '@/components/select/SelectHeadTechnician';
import SelectRepairType from '@/components/select/SelectRepairType';
import SelectPMProjectStatus from '@/components/select/SelectPMProjectStatus';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface SearchFormProps {
  onSearch?: (params: any) => void;
  onExportPdf?: () => void;
  isExportPdfLoading?: boolean;
  onExportExcel?: () => void;
  isExportExcelLoading?: boolean;
}

export default function SearchForm({
  onSearch,
  onExportPdf,
  isExportPdfLoading,
  onExportExcel,
  isExportExcelLoading,
}: SearchFormProps) {
  const { user } = useAuth();
  // States for date values
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [closeStartDate, setCloseStartDate] = useState<string>('');
  const [closeEndDate, setCloseEndDate] = useState<string>('');
  const [approveStartDate, setApproveStartDate] = useState<string>('');
  const [approveEndDate, setApproveEndDate] = useState<string>('');
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | 'closeStart' | 'closeEnd' | 'approveStart' | 'approveEnd' | null>(null);
  const [serviceTypeFilter, setServiceTypeFilter] = useState<string | null | undefined>(null);
  const [statusFilter, setStatusFilter] = useState<string | null | undefined>('6');
  const [searchTerm, setSearchTerm] = useState<string | null | undefined>(null);
  // ชื่อผู้แจ้งซ่อม — เลือกจากรายชื่อผู้ใช้ แล้วกรองด้วย create_by (running_no ของผู้สร้างรายการ)
  const [selectedOptionRequester, setSelectedOptionRequester] = useState<SingleValue<ReactSelectOption>>(null);
  const [formKey, setFormKey] = useState<number>(0); // Key to force re-render
  const [priceStart, setPriceStart] = useState<string>('');
  const [priceEnd, setPriceEnd] = useState<string>('');
  const [supervisorFilter, setSupervisorFilter] = useState<string | null | undefined>(null);
  type ReactSelectOption = { value: string; label: string };
  const [selectedOptionProject, setSelectedOptionProject] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionStatus, setSelectedOptionStatus] = useState<SingleValue<ReactSelectOption>>({
    value: '6',
    label: getServiceStatusByRunningNo(6)?.serviceStatus_name ?? '',
  });
  const [selectedOptionSupervisor, setSelectedOptionSupervisor] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionEstimatedCost, setSelectedOptionEstimatedCost] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionActualCost, setSelectedOptionActualCost] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionStatusApprove, setSelectedOptionStatusApprove] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionEquip, setSelectedOptionEquip] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionCompany, setSelectedOptionCompany] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionEngineer, setSelectedOptionEngineer] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionForeman, setSelectedOptionForeman] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionHeadTechnician, setSelectedOptionHeadTechnician] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionRepairType, setSelectedOptionRepairType] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionPMProjectStatus, setSelectedOptionPMProjectStatus] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionIsBoq, setSelectedOptionIsBoq] = useState<SingleValue<ReactSelectOption>>(null);

  // Refs for calendar positioning
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const closeStartDateRef = useRef<HTMLInputElement>(null);
  const closeEndDateRef = useRef<HTMLInputElement>(null);
  const approveStartDateRef = useRef<HTMLInputElement>(null);
  const approveEndDateRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  /** react-select เรนเดอร์ aria-activedescendant ไม่ตรงระหว่าง SSR กับ client — โหลดหลัง mount เท่านั้น */
  const [asyncSelectMounted, setAsyncSelectMounted] = useState(false);
  // ยุบ/ขยายกลุ่มตัวกรองด้านล่าง (อนุมัติโดย, ชื่อผู้แจ้งซ่อม และช่วงวันที่ทั้งหมด) — เริ่มต้นยุบไว้
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);
  useEffect(() => {
    setAsyncSelectMounted(true);
  }, []);

  // ใช้บริษัทของผู้ใช้ที่ล็อกอินเป็นค่าเริ่มต้นในการกรองวิศวกร/ผู้ควบคุมงาน
  // แต่ถ้าผู้ใช้เลือกบริษัทเองจาก dropdown จะใช้ค่านั้นแทน
  const effectiveCompanyId = selectedOptionCompany?.value ?? user?.company_id ?? null;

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

  // Handle date selection
  const handleDateSelect = (date: dayjs.Dayjs) => {
    const selectedDisplay = formatToBuddhistDate(date);

    const toIsoDayjs = (display: string) => {
      const iso = convertBuddhistToISO(display);
      return iso ? dayjs(iso) : null;
    };

    if (activeCalendar === 'start') {
      // If selecting start date after existing end date, swap
      const currentEnd = toIsoDayjs(endDate);
      if (currentEnd && dayjs(convertBuddhistToISO(selectedDisplay) || '').isAfter(currentEnd)) {
        setStartDate(endDate);
        setEndDate(selectedDisplay);
      } else {
        setStartDate(selectedDisplay);
      }
    } else if (activeCalendar === 'end') {
      // If selecting end date before existing start date, swap
      const currentStart = toIsoDayjs(startDate);
      if (currentStart && dayjs(convertBuddhistToISO(selectedDisplay) || '').isBefore(currentStart)) {
        setEndDate(startDate);
        setStartDate(selectedDisplay);
      } else {
        setEndDate(selectedDisplay);
      }
    } else if (activeCalendar === 'closeStart') {
      const currentEnd = toIsoDayjs(closeEndDate);
      if (currentEnd && dayjs(convertBuddhistToISO(selectedDisplay) || '').isAfter(currentEnd)) {
        setCloseStartDate(closeEndDate);
        setCloseEndDate(selectedDisplay);
      } else {
        setCloseStartDate(selectedDisplay);
      }
    } else if (activeCalendar === 'closeEnd') {
      const currentStart = toIsoDayjs(closeStartDate);
      if (currentStart && dayjs(convertBuddhistToISO(selectedDisplay) || '').isBefore(currentStart)) {
        setCloseEndDate(closeStartDate);
        setCloseStartDate(selectedDisplay);
      } else {
        setCloseEndDate(selectedDisplay);
      }
    } else if (activeCalendar === 'approveStart') {
      const currentEnd = toIsoDayjs(approveEndDate);
      if (currentEnd && dayjs(convertBuddhistToISO(selectedDisplay) || '').isAfter(currentEnd)) {
        setApproveStartDate(approveEndDate);
        setApproveEndDate(selectedDisplay);
      } else {
        setApproveStartDate(selectedDisplay);
      }
    } else if (activeCalendar === 'approveEnd') {
      const currentStart = toIsoDayjs(approveStartDate);
      if (currentStart && dayjs(convertBuddhistToISO(selectedDisplay) || '').isBefore(currentStart)) {
        setApproveEndDate(approveStartDate);
        setApproveStartDate(selectedDisplay);
      } else {
        setApproveEndDate(selectedDisplay);
      }
    }
    setCalendarOpen(false);
  };

  // Handle search form submission
  const handleSearchSubmit = () => {
    const searchParams: any = {};

    // Always include ticket_no and project_id, even if null, so they can be cleared from searchParams
    searchParams.ticket_no = searchTerm || null;
    searchParams.project_id = selectedOptionProject?.value ?? null;

    if (selectedOptionStatus?.value) {
      if (selectedOptionStatus.value === 'all') {
        // Explicitly set to undefined to remove status filter
        searchParams.status = undefined;
      } else {
        // If it contains a comma, it's our custom "All" for directors
        searchParams.status = selectedOptionStatus.value;
      }
    }

    // Always include engineer (supervisor), even if null, so it can be cleared from searchParams
    searchParams.engineer = (selectedOptionSupervisor?.value && selectedOptionSupervisor.value !== 'all')
      ? selectedOptionSupervisor.value
      : null;

    // Handle price range swap if end price is less than start price
    let effectivePriceStart = priceStart;
    let effectivePriceEnd = priceEnd;

    if (effectivePriceStart && effectivePriceEnd) {
      const startVal = parseFloat(effectivePriceStart.replace(/,/g, ''));
      const endVal = parseFloat(effectivePriceEnd.replace(/,/g, ''));

      if (!isNaN(startVal) && !isNaN(endVal) && endVal < startVal) {
        const temp = effectivePriceStart;
        effectivePriceStart = effectivePriceEnd;
        effectivePriceEnd = temp;

        // Also swap the display values in the UI
        setPriceStart(effectivePriceStart);
        setPriceEnd(effectivePriceEnd);
      }
    }

    // Always include price range, even if null, so they can be cleared from searchParams
    searchParams.price_start = effectivePriceStart || null;
    searchParams.price_end = effectivePriceEnd || null;

    let isoStartDate: string | null = null;
    let isoEndDate: string | null = null;
    let isoCloseStartDate: string | null = null;
    let isoCloseEndDate: string | null = null;

    if (startDate) {
      // Convert Buddhist date to ISO format for API
      isoStartDate = convertBuddhistToISO(startDate);
    }

    if (endDate) {
      // Convert Buddhist date to ISO format for API
      isoEndDate = convertBuddhistToISO(endDate);
    }

    if (closeStartDate) {
      isoCloseStartDate = convertBuddhistToISO(closeStartDate);
    }

    if (closeEndDate) {
      isoCloseEndDate = convertBuddhistToISO(closeEndDate);
    }

    // Check if both dates are valid and swap if end date is before start date
    if (isoStartDate && isoEndDate) {
      const startDateObj = dayjs(isoStartDate);
      const endDateObj = dayjs(isoEndDate);

      if (endDateObj.isBefore(startDateObj)) {
        // Swap the dates
        const temp = isoStartDate;
        isoStartDate = isoEndDate;
        isoEndDate = temp;

        // Also swap the display values
        const tempDisplay = startDate;
        setStartDate(endDate);
        setEndDate(tempDisplay);
      }
    }

    if (isoCloseStartDate && isoCloseEndDate) {
      const startDateObj = dayjs(isoCloseStartDate);
      const endDateObj = dayjs(isoCloseEndDate);

      if (endDateObj.isBefore(startDateObj)) {
        const temp = isoCloseStartDate;
        isoCloseStartDate = isoCloseEndDate;
        isoCloseEndDate = temp;

        const tempDisplay = closeStartDate;
        setCloseStartDate(closeEndDate);
        setCloseEndDate(tempDisplay);
      }
    }

    let isoApproveStartDate: string | null = approveStartDate ? convertBuddhistToISO(approveStartDate) : null;
    let isoApproveEndDate: string | null = approveEndDate ? convertBuddhistToISO(approveEndDate) : null;

    if (isoApproveStartDate && isoApproveEndDate) {
      const s = dayjs(isoApproveStartDate);
      const e = dayjs(isoApproveEndDate);
      if (e.isBefore(s)) {
        const tmp = isoApproveStartDate;
        isoApproveStartDate = isoApproveEndDate;
        isoApproveEndDate = tmp;
        const tmpDisplay = approveStartDate;
        setApproveStartDate(approveEndDate);
        setApproveEndDate(tmpDisplay);
      }
    }

    // Always include dates, even if null, so they can be cleared from searchParams
    searchParams.start_date = isoStartDate ?? null;
    searchParams.end_date = isoEndDate ?? null;
    searchParams.actual_end_start_date = isoCloseStartDate ?? null;
    searchParams.actual_end_end_date = isoCloseEndDate ?? null;
    searchParams.approve_start_date = isoApproveStartDate ?? null;
    searchParams.approve_end_date = isoApproveEndDate ?? null;

    if (searchParams?.status && searchParams?.status == 12) {
      delete searchParams.status;
    }

    // Always include these fields, even if null/undefined, so they can be cleared from searchParams
    searchParams.estimated_cost = selectedOptionEstimatedCost?.value ?? null;
    searchParams.actual_cost = selectedOptionActualCost?.value ?? null;
    searchParams.status_approve = (selectedOptionStatusApprove?.value && selectedOptionStatusApprove.value !== '') ? selectedOptionStatusApprove.value : null;
    searchParams.repair_type_id = selectedOptionRepairType?.value ?? null;
    searchParams.equip_id = selectedOptionEquip?.value ?? null;
    searchParams.company_id = selectedOptionCompany?.value ?? null;
    searchParams.engineer_id = selectedOptionEngineer?.value ?? null;
    searchParams.foreman_id = selectedOptionForeman?.value ?? null;
    searchParams.head_technician_id = selectedOptionHeadTechnician?.value ?? null;
    searchParams.project_status_id = selectedOptionPMProjectStatus?.value ?? null;
    searchParams.create_by = selectedOptionRequester?.value ?? null;
    searchParams.is_boq = (selectedOptionIsBoq?.value && selectedOptionIsBoq.value !== '') ? selectedOptionIsBoq.value : null;

    if (onSearch) {
      onSearch(searchParams);
    }
  };

  // Open calendar for specific input
  const openCalendar = (type: 'start' | 'end' | 'closeStart' | 'closeEnd' | 'approveStart' | 'approveEnd') => {
    setActiveCalendar(type);
    setCalendarOpen(true);
  };

  // Close calendar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Check if the click was on a calendar button
      const target = event.target as HTMLElement;
      const isPrevNextBtn = target.closest('button[data-calendar-nav]');

      if (isPrevNextBtn) {
        // Don't close if clicking on prev/next buttons
        return;
      }

      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setCalendarOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Position the calendar popup based on the active input
  useEffect(() => {
    if (!calendarOpen || !activeCalendar) return;
    const positionCalendar = () => {
      const inputRef =
        activeCalendar === 'start'
          ? startDateRef
          : activeCalendar === 'end'
            ? endDateRef
            : activeCalendar === 'closeStart'
              ? closeStartDateRef
              : activeCalendar === 'closeEnd'
                ? closeEndDateRef
                : activeCalendar === 'approveStart'
                  ? approveStartDateRef
                  : approveEndDateRef;
      const calendarElement = calendarRef.current;
      const inputElement = inputRef.current;

      if (calendarElement && inputElement) {
        const inputRect = inputElement.getBoundingClientRect();
        calendarElement.style.top = `${inputRect.bottom + window.scrollY}px`;
        calendarElement.style.left = `${inputRect.left + window.scrollX}px`;
        calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
      }
    };

    positionCalendar();
    window.addEventListener('resize', positionCalendar);

    return () => {
      window.removeEventListener('resize', positionCalendar);
    };
  }, [calendarOpen, activeCalendar]);

  // Handle reset form
  const handleResetForm = () => {
    // Reset all form states
    setSearchTerm('');
    setServiceTypeFilter(null);
    setStatusFilter('6');
    setSelectedOptionProject(null);
    setSelectedOptionStatus({ value: '6', label: getServiceStatusByRunningNo(6)?.serviceStatus_name ?? '' });
    setSelectedOptionSupervisor(null);
    setSupervisorFilter(null);
    setPriceStart('');
    setPriceEnd('');
    setStartDate('');
    setEndDate('');
    setCloseStartDate('');
    setCloseEndDate('');
    setApproveStartDate('');
    setApproveEndDate('');
    setSelectedOptionStatusApprove(null);
    setSelectedOptionCompany(null);
    setSelectedOptionEngineer(null);
    setSelectedOptionForeman(null);
    setSelectedOptionHeadTechnician(null);
    setSelectedOptionRepairType(null);
    setSelectedOptionEquip(null);
    setSelectedOptionEstimatedCost(null);
    setSelectedOptionActualCost(null);
    setSelectedOptionPMProjectStatus(null);
    setSelectedOptionRequester(null);
    setSelectedOptionIsBoq(null);

    // Force form re-render by changing key
    setFormKey(prev => prev + 1);

    if (onSearch) {
      // Reset to default search parameters - send clean reset signal
      const resetParams = {
        includes_list: 1,
        perPage: 10,
        page: 1,
        status: 6,
        // Explicitly set these to undefined to ensure they're not included
        ticket_no: undefined,
        project_id: undefined,
        engineer: undefined,
        price_start: undefined,
        price_end: undefined,
        start_date: undefined,
        end_date: undefined,
        actual_end_start_date: undefined,
        actual_end_end_date: undefined,
        status_approve: undefined,
        company_id: undefined,
        engineer_id: undefined,
        foreman_id: undefined,
        head_technician_id: undefined,
        repair_type_id: undefined,
        equip_id: undefined,
        estimated_cost: undefined,
        actual_cost: undefined,
        project_status_id: undefined,
        create_by: undefined,
        is_boq: undefined,
      };
      onSearch(resetParams);
    }
  };

  const loadProjectOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/project-information`,
      'POST',
      {
        search: inputValue,
      }
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const repairStatusCacheRef = useRef<{ [key: string]: { input: string; options: ReactSelectOption[] } }>({});
  const repairStatusPromiseRef = useRef<{ [key: string]: Promise<ReactSelectOption[]> | null }>({});

  const ALL_STATUS_OPTION: ReactSelectOption = { value: 'all', label: 'ทั้งหมด' };

  const loadStatusOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    const directorId = selectedOptionStatusApprove?.value || 'none';

    if (!inputValue && repairStatusCacheRef.current[directorId]) {
      callback(repairStatusCacheRef.current[directorId].options);
      return;
    }
    if (!inputValue && repairStatusPromiseRef.current[directorId]) {
      repairStatusPromiseRef.current[directorId]?.then(callback);
      return;
    }
    const promise = callApi<any>(`${API_BASE_URL}/v1/select/pjServiceStatus`, 'POST', {
      search: inputValue,
    }).then((res) => {
      const data = res?.status === 0 && Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      let optionsFromApi = data.map((item: { id: number; text: string }) => ({
        value: item.id.toString(),
        label: item.text,
      }));

      let finalAllOption = ALL_STATUS_OPTION;

      // Filter options based on status_approve
      if (selectedOptionStatusApprove?.value === '1') {
        optionsFromApi = optionsFromApi.filter((o: any) => ['7', '9', '10'].includes(o.value));
        finalAllOption = { value: '7,9,10', label: 'ทั้งหมด' };
      } else if (selectedOptionStatusApprove?.value === '2') {
        optionsFromApi = optionsFromApi.filter((o: any) => ['8', '9', '10'].includes(o.value));
        finalAllOption = { value: '8,9,10', label: 'ทั้งหมด' };
      }

      // เพิ่ม "ทั้งหมด" ให้เลือกได้เสมอ และไม่ซ้ำถ้า API ส่งมาแล้ว
      const hasAll = optionsFromApi.some(
        (o: ReactSelectOption) => o.value === '12' || o.value === 'all' || o.value === '7,9,10' || o.value === '8,9,10'
      );
      const options = hasAll ? optionsFromApi : [finalAllOption, ...optionsFromApi];

      if (!inputValue) {
        repairStatusCacheRef.current[directorId] = { input: inputValue, options };
        repairStatusPromiseRef.current[directorId] = null;
      }
      return options;
    }).catch(() => {
      if (!inputValue) repairStatusPromiseRef.current[directorId] = null;
      return [] as ReactSelectOption[];
    });
    if (!inputValue) repairStatusPromiseRef.current[directorId] = promise;
    promise.then(callback);
  };

  const [supervisorDefaultOptions, setSupervisorDefaultOptions] = useState<ReactSelectOption[]>([]);

  const loadSupervisorOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    if (!user?.company_id) {
      callback([]);
      return;
    }

    callApi<any[]>(
      `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${user.company_id}`,
      'GET'
    ).then((data) => {
      const baseOptions: ReactSelectOption[] = [
        { value: 'all', label: 'ทั้งหมด' },
        ...data.map((user: any) => ({
          value: user.running_no?.toString() || user.user_id?.toString() || '',
          label: `${user.firstName_th} ${user.lastName_th}`,
        })),
      ];

      const filtered = inputValue
        ? baseOptions.filter((opt) =>
          opt.label.toLowerCase().includes(inputValue.toLowerCase())
        )
        : baseOptions;

      callback(filtered);
    }).catch((error) => {
      console.error('Error loading supervisor options:', error);
      callback([{ value: 'all', label: 'ทั้งหมด' }]);
    });
  };

  // preload supervisor options once user data is ready (so first open already has list)
  useEffect(() => {
    if (!user?.company_id) return;

    callApi<any[]>(
      `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${user.company_id}`,
      'GET'
    )
      .then((data) => {
        const baseOptions: ReactSelectOption[] = [
          { value: 'all', label: 'ทั้งหมด' },
          ...(data || []).map((u: any) => ({
            value: u.running_no?.toString() || u.user_id?.toString() || '',
            label: `${u.firstName_th} ${u.lastName_th}`,
          })),
        ];
        setSupervisorDefaultOptions(baseOptions);
      })
      .catch((error) => {
        console.error('Error preloading supervisor options:', error);
        setSupervisorDefaultOptions([{ value: 'all', label: 'ทั้งหมด' }]);
      });
  }, [user?.company_id]);

  // Effect to handle status reset when status_approve changes
  useEffect(() => {
    // No need to clear cache since it's now keyed by directorId

    if (selectedOptionStatusApprove?.value === '1') {
      // If current status is not in allowed list, reset to "All" (7,9,10)
      if (!['7,9,10', '7', '9', '10'].includes(selectedOptionStatus?.value || '')) {
        setSelectedOptionStatus({ value: '7,9,10', label: 'ทั้งหมด' });
        setStatusFilter('7,9,10');
      }
    } else if (selectedOptionStatusApprove?.value === '2') {
      // If current status is not in allowed list, reset to "All" (8,9,10)
      if (!['8,9,10', '8', '9', '10'].includes(selectedOptionStatus?.value || '')) {
        setSelectedOptionStatus({ value: '8,9,10', label: 'ทั้งหมด' });
        setStatusFilter('8,9,10');
      }
    } else {
      // If no director selected and status was one of the custom "All", reset to default "6" or "all"
      if (['7,9,10', '8,9,10'].includes(selectedOptionStatus?.value || '')) {
        setSelectedOptionStatus({ value: 'all', label: 'ทั้งหมด' });
        setStatusFilter('all');
      }
    }
  }, [selectedOptionStatusApprove]);
  // นับตัวกรองที่ถูกเลือกไว้ในกลุ่มที่ยุบอยู่ เพื่อแสดง badge เตือนว่ายังมีเงื่อนไขซ่อนอยู่
  const activeMoreFiltersCount = [
    selectedOptionStatusApprove?.value,
    selectedOptionRequester?.value,
    startDate,
    endDate,
    closeStartDate,
    closeEndDate,
    approveStartDate,
    approveEndDate,
  ].filter((v) => v !== null && v !== undefined && String(v).trim() !== '').length;

  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form key={formKey}>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          <div>
            <Label>ค้นหา</Label>
            <Input
              placeholder="ระบุเลขที่แจ้งซ่อม, รายละเอียดโครงการ"
              type="text"
              value={searchTerm || ''}
              onChange={(e) => setSearchTerm(e.target.value.trim())}
            />
          </div>
          <div>
            <Label>โครงการ</Label>
            {asyncSelectMounted ? (
              <AsyncSelect<ReactSelectOption, false>
                instanceId="project-select"
                cacheOptions
                defaultOptions
                loadOptions={loadProjectOptions}
                onChange={(option) => {
                  setSelectedOptionProject(option);
                  setServiceTypeFilter(option?.value ?? null);
                }}
                value={selectedOptionProject}
                placeholder="ทั้งหมด"
                isClearable={true}
                menuPortalTarget={document.body}
                styles={{
                  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  menu: (base) => ({ ...base, zIndex: 9999 }),
                }}
              />
            ) : (
              <div className="h-[38px] w-full rounded-md border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900" aria-hidden />
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              ระบุประเภท
            </label>
            <SelectRepairType
              value={selectedOptionRepairType ?? null}
              onChange={(v) => setSelectedOptionRepairType(v ?? null)}
            />
          </div>
          <div>
            <Label>อาคาร / สถานที่</Label>
            <SelectEquip
              value={selectedOptionEquip ?? null}
              onChange={setSelectedOptionEquip}
              repairTypeId={selectedOptionRepairType?.value ?? null}
            />
          </div>
          <div>
            <Label>บริษัท</Label>
            <SelectCompany
              value={selectedOptionCompany}
              onChange={(option) => {
                setSelectedOptionCompany(option);
                // เปลี่ยนบริษัทใหม่ ล้างค่าวิศวกร/ผู้ควบคุมงาน/หัวหน้าช่าง/ผู้แจ้งซ่อมที่เคยเลือกไว้
                setSelectedOptionEngineer(null);
                setSelectedOptionForeman(null);
                setSelectedOptionHeadTechnician(null);
                setSelectedOptionRequester(null);
              }}
            />
          </div>
          <div>
            <Label>วิศวกร</Label>
            <SelectEngineer
              value={selectedOptionEngineer}
              onChange={setSelectedOptionEngineer}
              companyId={effectiveCompanyId}
            />
          </div>
          <div>
            <Label>ผู้ควบคุมงาน</Label>
            <SelectForeman
              value={selectedOptionForeman}
              onChange={setSelectedOptionForeman}
              companyId={effectiveCompanyId}
            />
            {/* <AsyncSelect<ReactSelectOption, false>
              instanceId="supervisor-select"
              cacheOptions
              defaultOptions={supervisorDefaultOptions}
              loadOptions={loadSupervisorOptions}
              onChange={(option) => {
                setSelectedOptionSupervisor(option);
                setSupervisorFilter(option?.value ?? null);
              }}
              value={selectedOptionSupervisor}
              placeholder="ทั้งหมด"
              isClearable={true}
              menuPortalTarget={typeof window !== 'undefined' ? document.body : null}
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            /> */}
          </div>
          <div>
            <Label>หัวหน้าช่าง</Label>
            <SelectHeadTechnician
              value={selectedOptionHeadTechnician}
              onChange={setSelectedOptionHeadTechnician}
              companyId={effectiveCompanyId}
            />
          </div>
          <div>
            <Label>สถานะ</Label>
            {asyncSelectMounted ? (
              <AsyncSelect<ReactSelectOption, false>
                key={`status-select-${selectedOptionStatusApprove?.value || 'none'}`}
                instanceId="status-select"
                cacheOptions
                defaultOptions
                loadOptions={loadStatusOptions}
                onChange={(option) => {
                  setSelectedOptionStatus(option);
                  setStatusFilter(option?.value ?? null);
                }}
                value={selectedOptionStatus}
                placeholder="ทั้งหมด"
                isClearable={true}
                menuPortalTarget={document.body}
                styles={{
                  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  menu: (base) => ({ ...base, zIndex: 9999 }),
                }}
              />
            ) : (
              <div className="h-[38px] w-full rounded-md border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900" aria-hidden />
            )}
          </div>
          <div>
            <Label>สถานะโครงการ</Label>
            <SelectPMProjectStatus
              value={selectedOptionPMProjectStatus}
              onChange={setSelectedOptionPMProjectStatus}
            />
          </div>
          <div>
            <Label>ประมาณการ (บาท)</Label>
            <SelectEstimatedCost
              value={selectedOptionEstimatedCost}
              onChange={setSelectedOptionEstimatedCost}
            />
          </div>
          <div>
            <Label>ค่าใช้จ่ายจริง(บาท)</Label>
            <SelectActualCost
              value={selectedOptionActualCost}
              onChange={setSelectedOptionActualCost}
            />
          </div>

          {showMoreFilters && (
            <>
              <div>
                <Label>อนุมัติโดย</Label>
                {asyncSelectMounted ? (
                  <AsyncSelect<ReactSelectOption, false>
                    instanceId="status-approve-select"
                    cacheOptions
                    defaultOptions
                    loadOptions={(inputValue, callback) => {
                      const options: ReactSelectOption[] = [
                        { value: '1', label: 'ผจก.ฝ่ายอำนวยการ' },
                        { value: '2', label: 'MD' },
                      ];
                      const filtered = inputValue
                        ? options.filter((opt) =>
                          opt.label.toLowerCase().includes(inputValue.toLowerCase())
                        )
                        : options;
                      callback([{ value: '', label: 'ทั้งหมด' }, ...filtered]);
                    }}
                    onChange={(option) => {
                      setSelectedOptionStatusApprove(option);
                    }}
                    value={selectedOptionStatusApprove}
                    placeholder="ทั้งหมด"
                    isClearable={true}
                    menuPortalTarget={document.body}
                    styles={{
                      menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                      menu: (base) => ({ ...base, zIndex: 9999 }),
                    }}
                  />
                ) : (
                  <div className="h-[38px] w-full rounded-md border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900" aria-hidden />
                )}
              </div>
              <div>
                {/* ชื่อผู้แจ้งซ่อม — เลือกจากรายชื่อผู้ใช้ในบริษัท (กรองด้วย create_by ซึ่งเก็บ running_no ของผู้สร้างรายการ) */}
                <Label>ชื่อผู้แจ้งซ่อม</Label>
                <SelectEngineer
                  instanceId="requester-select"
                  value={selectedOptionRequester}
                  onChange={setSelectedOptionRequester}
                  companyId={effectiveCompanyId}
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="startDate"
                >
                  วันที่แจ้งซ่อม
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="startDate"
                    ref={startDateRef}
                    value={startDate}
                    onClick={() => openCalendar('start')}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="วัน/เดือน/ปี"
                    // readOnly
                    className="w-full p-2 border rounded-md cursor-pointer"
                  />
                  <div
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                    onClick={() => openCalendar('start')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      viewBox="0 0 16 16"
                    >
                      <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                    </svg>
                  </div>
                </div>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="endDate"
                >
                  ถึงวันที่
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="endDate"
                    ref={endDateRef}
                    value={endDate}
                    onClick={() => openCalendar('end')}
                    onChange={(e) => setEndDate(e.target.value)}
                    placeholder="วัน/เดือน/ปี"
                    // readOnly
                    className="w-full p-2 border rounded-md cursor-pointer"
                  />
                  <div
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                    onClick={() => openCalendar('end')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      viewBox="0 0 16 16"
                    >
                      <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                    </svg>
                  </div>
                </div>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="closeStartDate"
                >
                  วันที่ปฏิบัติงานจริง
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="closeStartDate"
                    ref={closeStartDateRef}
                    value={closeStartDate}
                    onClick={() => openCalendar('closeStart')}
                    onChange={(e) => setCloseStartDate(e.target.value)}
                    placeholder="วัน/เดือน/ปี"
                    className="w-full p-2 border rounded-md cursor-pointer"
                  />
                  <div
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                    onClick={() => openCalendar('closeStart')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      viewBox="0 0 16 16"
                    >
                      <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                    </svg>
                  </div>
                </div>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="closeEndDate"
                >
                  ถึงวันที่
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="closeEndDate"
                    ref={closeEndDateRef}
                    value={closeEndDate}
                    onClick={() => openCalendar('closeEnd')}
                    onChange={(e) => setCloseEndDate(e.target.value)}
                    placeholder="วัน/เดือน/ปี"
                    className="w-full p-2 border rounded-md cursor-pointer"
                  />
                  <div
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                    onClick={() => openCalendar('closeEnd')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      viewBox="0 0 16 16"
                    >
                      <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                    </svg>
                  </div>
                </div>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="approveStartDate"
                >
                  วันที่อนุมัติ (ผจก.ฝ่าย / MD)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="approveStartDate"
                    ref={approveStartDateRef}
                    value={approveStartDate}
                    onClick={() => openCalendar('approveStart')}
                    onChange={(e) => setApproveStartDate(e.target.value)}
                    placeholder="วัน/เดือน/ปี"
                    className="w-full p-2 border rounded-md cursor-pointer"
                  />
                  <div
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                    onClick={() => openCalendar('approveStart')}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                    </svg>
                  </div>
                </div>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="approveEndDate"
                >
                  ถึงวันที่
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="approveEndDate"
                    ref={approveEndDateRef}
                    value={approveEndDate}
                    onClick={() => openCalendar('approveEnd')}
                    onChange={(e) => setApproveEndDate(e.target.value)}
                    placeholder="วัน/เดือน/ปี"
                    className="w-full p-2 border rounded-md cursor-pointer"
                  />
                  <div
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                    onClick={() => openCalendar('approveEnd')}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                    </svg>
                  </div>
                </div>
              </div>
              <div>
                <Label>ประเภท BOQ</Label>
                {asyncSelectMounted ? (
                  <AsyncSelect<ReactSelectOption, false>
                    instanceId="is-boq-select"
                    cacheOptions
                    defaultOptions
                    loadOptions={(inputValue, callback) => {
                      const options: ReactSelectOption[] = [
                        { value: '0', label: 'มี BOQ' },
                        { value: '1', label: 'ไม่มี BOQ' },
                      ];
                      const filtered = inputValue
                        ? options.filter((opt) =>
                          opt.label.toLowerCase().includes(inputValue.toLowerCase())
                        )
                        : options;
                      callback([{ value: '', label: 'ทั้งหมด' }, ...filtered]);
                    }}
                    onChange={(option) => {
                      setSelectedOptionIsBoq(option);
                    }}
                    value={selectedOptionIsBoq}
                    placeholder="ทั้งหมด"
                    isClearable={true}
                    menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
                    styles={{
                      menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                      menu: (base) => ({ ...base, zIndex: 9999 }),
                    }}
                  />
                ) : (
                  <div className="h-[38px] w-full rounded-md border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900" aria-hidden />
                )}
              </div>
            </>
          )}

          {/* ปุ่มยุบ/ขยายตัวกรองเพิ่มเติม — วางไว้ท้ายกลุ่มฟิลด์ เพื่อไม่ให้มีแถบมาคั่นกลางตอนขยาย */}
          <div className="col-span-full">
            <button
              type="button"
              onClick={() => setShowMoreFilters((prev) => !prev)}
              className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className={`h-4 w-4 transition-transform ${showMoreFilters ? 'rotate-180' : ''}`}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
              {showMoreFilters ? 'ซ่อนตัวกรองเพิ่มเติม' : 'ตัวกรองเพิ่มเติม'}
              {!showMoreFilters && activeMoreFiltersCount > 0 && (
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  {activeMoreFiltersCount}
                </span>
              )}
            </button>
          </div>

          <div className="col-span-full flex items-end justify-end gap-2">
            <button
              type="button"
              id="search"
              onClick={handleSearchSubmit}
              className="flex items-center justify-center gap-2 w-fit primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
              ค้นหา
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                handleResetForm();
              }}
              className="flex items-center justify-center gap-2 w-fit bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span className="text-sm whitespace-nowrap">ล้างค่า</span>
            </button>
            {onExportPdf && (
              <button
                type="button"
                onClick={onExportPdf}
                disabled={isExportPdfLoading}
                className="flex items-center justify-center gap-2 w-fit bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span className="text-sm whitespace-nowrap">Export PDF</span>
              </button>
            )}
            {/* {onExportExcel && (
              <button
                type="button"
                onClick={onExportExcel}
                disabled={isExportExcelLoading}
                className="flex items-center justify-center gap-2 w-fit bg-sky-600 text-white px-4 py-2 rounded-md hover:bg-sky-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-5 h-5 shrink-0"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                  />
                </svg>
                <span className="text-sm whitespace-nowrap">Export Excel</span>
              </button>
            )} */}
          </div>

          {/* Calendar Popup */}
          {calendarOpen && (
            <div
              ref={calendarRef}
              className="absolute z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4"
              style={{ position: 'fixed' }}
            >
              <DatePickerCalendar
                key={`${activeCalendar ?? 'none'}-${(
                  activeCalendar === 'start'
                    ? startDate
                    : activeCalendar === 'end'
                      ? endDate
                      : activeCalendar === 'closeStart'
                        ? closeStartDate
                        : activeCalendar === 'closeEnd'
                          ? closeEndDate
                          : activeCalendar === 'approveStart'
                            ? approveStartDate
                            : approveEndDate
                ) || 'empty'}`}
                value={(() => {
                  const display =
                    activeCalendar === 'start'
                      ? startDate
                      : activeCalendar === 'end'
                        ? endDate
                        : activeCalendar === 'closeStart'
                          ? closeStartDate
                          : activeCalendar === 'closeEnd'
                            ? closeEndDate
                            : activeCalendar === 'approveStart'
                              ? approveStartDate
                              : activeCalendar === 'approveEnd'
                                ? approveEndDate
                                : '';
                  const iso = display ? convertBuddhistToISO(display) : null;
                  return iso ? dayjs(iso) : null;
                })()}
                onSelect={handleDateSelect}
              />
            </div>
          )}

          {/* <div>
            <Label>ราคาประมาณการ</Label>
            <div className="flex items-center gap-2">
              <Input
                placeholder="เริ่มต้น"
                type="text"
                value={priceStart || ''}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^0-9]/g, '').replace(/^0+/, '');
                  setPriceStart(value);
                }}
                className="w-1/2 me-2 !h-10"
              />
              <Input
                placeholder="สิ้นสุด"
                type="text"
                value={priceEnd || ''}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^0-9]/g, '').replace(/^0+/, '');
                  setPriceEnd(value);
                }}
                className="w-1/2 !h-10"
              />
            </div>
          </div> */}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-4">
          <div> </div>
          <div> </div>
          <div> </div>

        </div>
      </form >
    </div >
  );
}

// Date Picker Calendar Component
function DatePickerCalendar({
  onSelect,
  value,
}: {
  onSelect: (date: dayjs.Dayjs) => void;
  value?: dayjs.Dayjs | null;
}) {
  const [currentMonth, setCurrentMonth] = useState<dayjs.Dayjs>(value ?? dayjs());
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(value ?? null);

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
                        ${isSelected ? 'bg-blue-500 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}
                        ${!isSelected && isToday ? 'ring-1 ring-blue-300 text-blue-700 dark:text-blue-300' : ''}
                    `}
          onClick={() => {
            setSelectedDate(date);
            onSelect(date);
          }}
        >
          {day}
        </div>,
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
