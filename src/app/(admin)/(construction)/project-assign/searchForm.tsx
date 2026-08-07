'use client';
import React, { useState, useRef, useEffect } from 'react';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import SelectActualCost from '@/components/select/SelectActualCost';
import SelectEstimatedCost from '@/components/select/SelectEstimatedCost';
import SelectEquip from '@/components/select/SelectEquip';
import SelectCompany from '@/components/select/SelectCompany';
import SelectEngineer from '@/components/select/SelectEngineer';
import SelectForeman from '@/components/select/SelectForeman';
import SelectHeadTechnician from '@/components/select/SelectHeadTechnician';
import { useAuth } from '@/context/auth/AuthContext';
import SelectRepairType from '@/components/select/SelectRepairType';
import SelectPMProjectStatus from '@/components/select/SelectPMProjectStatus';
import dynamic from 'next/dynamic';
import type { SingleValue } from 'react-select';
import callApi, { API_BASE_URL } from '@/services/api';

// Dynamic import AsyncSelect with SSR disabled to fix hydration mismatch
const AsyncSelect = dynamic(() => import('react-select/async'), {
  ssr: false,
  loading: () => <div className="h-[38px] border border-gray-300 rounded-md bg-gray-50 animate-pulse"></div>,
});

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface SearchFormProps {
  onSearch?: (params: any) => void;
}

export default function SearchForm({ onSearch }: SearchFormProps) {
  // States for date values
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | null>(null);
  const [serviceTypeFilter, setServiceTypeFilter] = useState<string | null | undefined>(null);
  const [statusFilter, setStatusFilter] = useState<string | null | undefined>('3');
  const [searchTerm, setSearchTerm] = useState<string | null | undefined>(null);
  const [formKey, setFormKey] = useState<number>(0); // Key to force re-render
  type ReactSelectOption = { value: string; label: string };
  const [selectedOptionProject, setSelectedOptionProject] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionRepairStatus, setSelectedOptionRepairStatus] = useState<SingleValue<ReactSelectOption>>({
    value: '3',
    label: '',
  });
  const [selectedOptionEstimatedCost, setSelectedOptionEstimatedCost] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionActualCost, setSelectedOptionActualCost] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionEquip, setSelectedOptionEquip] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionCompany, setSelectedOptionCompany] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionEngineer, setSelectedOptionEngineer] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionForeman, setSelectedOptionForeman] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionHeadTechnician, setSelectedOptionHeadTechnician] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionRepairType, setSelectedOptionRepairType] = useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionPMProjectStatus, setSelectedOptionPMProjectStatus] = useState<SingleValue<ReactSelectOption>>(null);

  // ใช้บริษัทของผู้ใช้ที่ล็อกอินเป็นค่าเริ่มต้นในการกรองวิศวกร/ผู้ควบคุมงาน
  // แต่ถ้าผู้ใช้เลือกบริษัทเองจาก dropdown จะใช้ค่านั้นแทน
  const { user } = useAuth();
  const effectiveCompanyId = selectedOptionCompany?.value ?? user?.company_id ?? null;

  // Refs for calendar positioning
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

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
    if (activeCalendar === 'start') {
      setStartDate(formatToBuddhistDate(date));
    } else if (activeCalendar === 'end') {
      setEndDate(formatToBuddhistDate(date));
    }
    setCalendarOpen(false);
  };

  // Handle search form submission
  const handleSearchSubmit = () => {
    const searchParams: any = {};

    // Always include ticket_no, even if empty, so it can be cleared from searchParams
    searchParams.ticket_no = searchTerm || null;

    // Always include project_id, even if null, so it can be cleared from searchParams
    searchParams.project_id = selectedOptionProject?.value ?? null;

    if (selectedOptionRepairStatus?.value === 'all') {
      // ถ้าเลือก "ทั้งหมด" ให้ส่ง [3,5, 6, 7, 8, 9, 10]
      searchParams.status = '3,5,6,7,8,9,10';
    } else if (selectedOptionRepairStatus?.value) {
      // ถ้าเลือกสถานะเดี่ยว ส่งค่าเป็นตัวเลขสถานะนั้น
      searchParams.status = parseInt(selectedOptionRepairStatus.value, 10);
    } else {
      // ถ้าไม่เลือกสถานะใด ๆ ให้ส่งเหมือนเลือก "ทั้งหมด" คือ [3,5, 6, 7, 8, 9, 10]
      searchParams.status = '3,5,6,7,8,9,10';
    }

    let isoStartDate: string | null = null;
    let isoEndDate: string | null = null;

    if (startDate) {
      // Convert Buddhist date to ISO format for API
      isoStartDate = convertBuddhistToISO(startDate);
    }

    if (endDate) {
      // Convert Buddhist date to ISO format for API
      isoEndDate = convertBuddhistToISO(endDate);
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

    // Always include dates, even if null, so they can be cleared from searchParams
    searchParams.start_date = isoStartDate ?? null;
    searchParams.end_date = isoEndDate ?? null;

    // Always include these fields, even if null/undefined, so they can be cleared from searchParams
    searchParams.estimated_cost = selectedOptionEstimatedCost?.value ?? null;
    searchParams.actual_cost = selectedOptionActualCost?.value ?? null;
    searchParams.repair_type_id = selectedOptionRepairType?.value ?? null;
    searchParams.equip_id = selectedOptionEquip?.value ?? null;
    searchParams.company_id = selectedOptionCompany?.value ?? null;
    searchParams.engineer_id = selectedOptionEngineer?.value ?? null;
    searchParams.foreman_id = selectedOptionForeman?.value ?? null;
    searchParams.head_technician_id = selectedOptionHeadTechnician?.value ?? null;
    searchParams.project_status_id = selectedOptionPMProjectStatus?.value ?? null;
    console.log('searchParams', searchParams);
    if (onSearch) {
      onSearch(searchParams);
    }
  };

  // Open calendar for specific input
  const openCalendar = (type: 'start' | 'end') => {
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
      const inputRef = activeCalendar === 'start' ? startDateRef : endDateRef;
      const calendarElement = calendarRef.current;
      const inputElement = inputRef.current;

      if (calendarElement && inputElement) {
        const inputRect = inputElement.getBoundingClientRect();
        // Use viewport coordinates directly since we are using position: fixed
        calendarElement.style.top = `${inputRect.bottom}px`;
        calendarElement.style.left = `${inputRect.left}px`;
        calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
      }
    };

    positionCalendar();
    window.addEventListener('resize', positionCalendar);
    window.addEventListener('scroll', positionCalendar, { capture: true });

    return () => {
      window.removeEventListener('resize', positionCalendar);
      window.removeEventListener('scroll', positionCalendar, { capture: true });
    };
  }, [calendarOpen, activeCalendar]);
  // Handle reset form
  const handleResetForm = () => {
    // Reset all form states
    setSearchTerm('');
    setServiceTypeFilter(null);
    setStatusFilter('3');
    setSelectedOptionProject(null);
    setSelectedOptionEstimatedCost(null);
    setSelectedOptionActualCost(null);
    setSelectedOptionEquip(null);
    setSelectedOptionCompany(null);
    setSelectedOptionEngineer(null);
    setSelectedOptionForeman(null);
    setSelectedOptionPMProjectStatus(null);
    setSelectedOptionRepairStatus({
      value: '3',
      label: '',
    });
    setStartDate('');
    setEndDate('');

    // Force form re-render by changing key
    setFormKey(prev => prev + 1);

    if (onSearch) {
      // Reset to default search parameters - send clean reset signal
      const resetParams = {
        includes_list: 1,
        perPage: 10,
        page: 1,
        status: 3,
        // Explicitly set these to undefined to ensure they're not included
        ticket_no: undefined,
        project_id: undefined,
        start_date: undefined,
        end_date: undefined,
        estimated_cost: undefined,
        actual_cost: undefined,
        equip_id: undefined,
        company_id: undefined,
        engineer_id: undefined,
        foreman_id: undefined,
        head_technician_id: undefined,
        project_status_id: undefined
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

  const repairStatusCacheRef = useRef<{ input: string; options: ReactSelectOption[] } | null>(null);
  const repairStatusPromiseRef = useRef<Promise<ReactSelectOption[]> | null>(null);

  const ALL_STATUS_OPTION: ReactSelectOption = { value: 'all', label: 'ทั้งหมด' };

  const loadRepairStatusOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    if (!inputValue && repairStatusCacheRef.current) {
      callback(repairStatusCacheRef.current.options);
      return;
    }
    if (!inputValue && repairStatusPromiseRef.current) {
      repairStatusPromiseRef.current.then(callback);
      return;
    }
    const promise = callApi<any>(`${API_BASE_URL}/v1/select/pjServiceStatus`, 'POST', {
      status: '3,5,6,7,8,9,10',
      search: inputValue,
    }).then((res) => {
      const data = res?.status === 0 && Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      const optionsFromApi = data.map((item: { id: number; text: string }) => ({
        value: item.id.toString(),
        label: item.text,
      }));
      // เพิ่ม "ทั้งหมด" ให้เลือกได้เสมอ และไม่ซ้ำถ้า API ส่งมาแล้ว (id 12 หรือ value 'all')
      const hasAll = optionsFromApi.some(
        (o: ReactSelectOption) => o.value === '12' || o.value === 'all'
      );
      const options = hasAll ? optionsFromApi : [ALL_STATUS_OPTION, ...optionsFromApi];
      if (!inputValue) {
        repairStatusCacheRef.current = { input: inputValue, options };
        repairStatusPromiseRef.current = null;
      }
      return options;
    }).catch(() => {
      if (!inputValue) repairStatusPromiseRef.current = null;
      return [] as ReactSelectOption[];
    });
    if (!inputValue) repairStatusPromiseRef.current = promise;
    promise.then(callback);
  };

  // เติม label ของค่า default จาก API (ให้แสดงเหมือน dropdown ตอนเปิดครั้งแรก)
  useEffect(() => {
    if (!selectedOptionRepairStatus?.value) return;
    if (selectedOptionRepairStatus.label && selectedOptionRepairStatus.label.trim() !== '') return;

    loadRepairStatusOptions('', (options) => {
      const found = options.find((o) => o.value === selectedOptionRepairStatus.value);
      if (found) setSelectedOptionRepairStatus(found);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOptionRepairStatus?.value, formKey]);



  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form key={formKey}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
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
            <AsyncSelect
              instanceId="project-select"
              cacheOptions
              defaultOptions
              loadOptions={loadProjectOptions}
              onChange={(option) => {
                const selectedOption = option as SingleValue<ReactSelectOption>;
                setSelectedOptionProject(selectedOption);
                setServiceTypeFilter(selectedOption?.value ?? null);
              }}
              value={selectedOptionProject}
              placeholder="ทั้งหมด"
              isClearable={true}
              menuPortalTarget={typeof window !== 'undefined' ? document.body : null}
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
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
                // เปลี่ยนบริษัทใหม่ ล้างค่าวิศวกรและผู้ควบคุมงานที่เคยเลือกไว้
                setSelectedOptionEngineer(null);
                setSelectedOptionForeman(null);
                setSelectedOptionHeadTechnician(null);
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
            <AsyncSelect
              instanceId="status-select"
              cacheOptions
              defaultOptions
              loadOptions={loadRepairStatusOptions}
              onChange={(option) => {
                const selectedOption = option as SingleValue<ReactSelectOption>;
                setSelectedOptionRepairStatus(selectedOption);
                console.log('option', selectedOption?.value.toString() ?? null);
                setStatusFilter(selectedOption?.value.toString() ?? null);
              }}
              value={selectedOptionRepairStatus}
              placeholder="ทั้งหมด"
              isClearable={true}
              menuPortalTarget={typeof window !== 'undefined' ? document.body : null}
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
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
          <div></div>
          {/* Calendar Popup */}
          {calendarOpen && (
            <div
              ref={calendarRef}
              className="absolute z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4"
              style={{ position: 'fixed' }}
            >
              <DatePickerCalendar onSelect={handleDateSelect} />
            </div>
          )}
          <div className="flex items-center justify-end pt-4">
            <button
              type="button"
              id="search"
              onClick={handleSearchSubmit}
              className="flex items-center justify-center mr-2 gap-2 w-fit primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition"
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
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
          <div>

          </div>
          <div>

          </div>


        </div>
      </form>
    </div>
  );
}

// Date Picker Calendar Component
function DatePickerCalendar({ onSelect }: { onSelect: (date: dayjs.Dayjs) => void }) {
  const [currentMonth, setCurrentMonth] = useState<dayjs.Dayjs>(dayjs());
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(null);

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
                        ${isToday
              ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300'
              : ''
            }
                        ${isSelected
              ? 'bg-blue-500 text-white'
              : 'hover:bg-gray-100 dark:hover:bg-gray-700'
            }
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
