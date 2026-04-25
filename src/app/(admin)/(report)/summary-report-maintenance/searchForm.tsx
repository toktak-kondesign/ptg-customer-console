'use client';
import React, { useState, useRef, useEffect, ChangeEvent, useCallback } from 'react';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import Select from '@/components/form/Select';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import Select2 from '@/components/ui/select/Select2Api';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
import axios, { AxiosError } from 'axios';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface SelectOption {
  value: string;
  label: string;
}

interface CompanyApiResponseItem {
  id: string;
  text: string;
}

export interface Option {
  text: string;
  id: string;
}

interface InsertItem {
  company_id: string;
  part_id: string;
  subdepartment_id: string;
  department_id: string;
}

interface ReactSelectOption {
  value: string;
  label: string;
}

interface SearchFormProps {
  onSearch: (filters: FilterData) => void;
  initialFilters?: FilterData;
}

interface FilterData {
  searchTerm?: string;
  serviceTypeFilter?: string;
  statusFilter?: string;
  startDate?: string;
  endDate?: string;
  company_id?: string;
  part_id?: string;
  department_id?: string;
  subdepartment_id?: string;
  equipID?: string;
}

export default function SearchForm({ onSearch, initialFilters = {} }: SearchFormProps) {
  // States for date values
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | null>(null);
  const [serviceTypeFilter, setServiceTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deptFilter, setDeptFilter] = useState<string | null | undefined>(null);
  const [divisionFilter, setDivisionFilter] = useState<string | null | undefined>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [partOptions, setPartOptions] = useState<Option[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<Option[]>([]);
  const [subdepartmentOptions, setSubdepartmentOptions] = useState<Option[]>([]);
  const [repairTypeOptions, setRepairTypeOptions] = useState<ReactSelectOption[]>([]);
  const [equipID, setEquipID] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState<any[]>([]);


  const [insertData, setInsertData] = useState<InsertItem>({
    company_id: '',
    part_id: '',
    subdepartment_id: '',
    department_id: '',
  });

  // Initialize with URL parameters
  useEffect(() => {
    if (initialFilters.statusFilter) {
      setStatusFilter(initialFilters.statusFilter);
    }
    if (initialFilters.searchTerm) {
      setSearchTerm(initialFilters.searchTerm);
    }
    if (initialFilters.serviceTypeFilter) {
      setServiceTypeFilter(initialFilters.serviceTypeFilter);
    }
    if (initialFilters.startDate) {
      setStartDate(initialFilters.startDate);
    }
    if (initialFilters.endDate) {
      setEndDate(initialFilters.endDate);
    }
    if (initialFilters.company_id) {
      setInsertData((prev) => ({ ...prev, company_id: initialFilters.company_id || '' }));
    }
    if (initialFilters.part_id) {
      setInsertData((prev) => ({ ...prev, part_id: initialFilters.part_id || '' }));
    }
    if (initialFilters.department_id) {
      setInsertData((prev) => ({ ...prev, department_id: initialFilters.department_id || '' }));
    }
    if (initialFilters.subdepartment_id) {
      setInsertData((prev) => ({
        ...prev,
        subdepartment_id: initialFilters.subdepartment_id || '',
      }));
    }
    if (initialFilters.equipID) {
      setEquipID(initialFilters.equipID);
    }
  }, [initialFilters]);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const { user } = useAuth();

  // Refs for calendar positioning
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
    if (!date) return '';
    return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
  };

  const handleDateSelect = (date: dayjs.Dayjs) => {
    if (activeCalendar === 'start') {
      setStartDate(formatToBuddhistDate(date));
    } else if (activeCalendar === 'end') {
      setEndDate(formatToBuddhistDate(date));
    }
    setCalendarOpen(false);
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
  const fetchCompaniesData = useCallback(
    async (query: string): Promise<SelectOption[]> => {
      try {
        const res = await callApi<CompanyApiResponseItem[]>(
          `${API_BASE_URL}/v1/select/${user?.is_admin ? 'company' : 'companysByLogin'}`,
          'POST',
          { length: '-1', search: query },
        );

        if (!Array.isArray(res)) {
          console.warn('Unexpected API response format.');
          return [];
        }

        return res.map((item) => ({
          value: item.id,
          label: item.text,
        }));
      } catch (error: any) {
        console.error('Failed to fetch companies:', error);
        return [];
      }
    },
    [API_BASE_URL, user?.is_admin],
  );

  const fetchDepartmentData = async (part_id: string) => {
    try {
      const responseDepartment = await callApi<Option>(
        `${API_BASE_URL}/v1/select/departmentsBypart/${part_id}`,
        'POST',
      );

      if (Array.isArray(responseDepartment)) {
        setDepartmentOptions(responseDepartment); // ✅ if already Option[]
      }
    } catch (error: any) {
      console.error('Error loading subdepartment data :::: ', error.response.data);
      if (error.response.data.status === 404) {
        setInsertData((prevData) => ({
          ...prevData,
          department_id: '',
        }));
      }
    }
  };

  const fetchPartData = async (company_id: string) => {
    try {
      const responsePart = await callApi<Option>(
        `${API_BASE_URL}/v1/select/partsBycompany/${company_id}`,
        'POST',
      );

      if (Array.isArray(responsePart)) {
        setPartOptions(responsePart);
      }
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;
        const message =
          typeof axiosError.response?.data === 'string'
            ? axiosError.response.data
            : (axiosError.response?.data as any)?.message || axiosError.message || 'เกิดข้อผิดพลาด';
        console.log(error, 'API Error:', message);

        // console.error("API Error:", message);
      } else {
        // console.error("Unexpected Error:", error);
        console.log('Unexpected Error:', error);
      }
    }
  };

  const fetchSubdepartmentData = async (department_id: string) => {
    try {
      const responseSubdepartment = await callApi<Option>(
        `${API_BASE_URL}/v1/select/subdepartmentsBydepartment/${department_id}`,
        'POST',
      );
      if (Array.isArray(responseSubdepartment)) {
        setSubdepartmentOptions(responseSubdepartment);
      }
    } catch (error: any) {
      console.log(error);
      // console.error(
      //   "Error loading subdepartment data :::: ",
      //   error.response.data
      // );
      if (error.response.data.status === 404) {
        setInsertData((prevData) => ({
          ...prevData,
          subdepartment_id: '',
        }));
      }
    }
  };

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'company_id') {
      fetchPartData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        part_id: '',
      }));
    }

    if (name === 'part_id') {
      fetchDepartmentData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        department_id: '',
      }));
      setDepartmentOptions([]);
    }

    if (name === 'department_id') {
      fetchSubdepartmentData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        subdepartment_id: '',
      }));
    }

    setInsertData((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  const fetchRepairType = async () => {
    try {
      const response = await callApi<Option>(`${API_BASE_URL}/v1/select/repair_type`, 'POST', {
        length: '-1',
      });

      if (Array.isArray(response)) {
        const formattedOptions = response.map((item: { id: string; text: string }) => ({
          value: item.id,
          label: item.text,
        }));
        const allOption = { value: '', label: 'ทั้งหมด' };
        setRepairTypeOptions([allOption, ...formattedOptions]);
      } else {
        console.warn('Unexpected response format', response);
      }
    } catch (error) {
      console.error('Failed to fetch repair types', error);
    }
  };
  const fetchEquipmentsByselect2 = useCallback(
    async (query: string): Promise<SelectOption[]> => {
      try {
        const res = await callApi<CompanyApiResponseItem[]>(
          `${API_BASE_URL}/v1/select/EquipmentsByselect2`,
          'POST',
          { length: '-1', search: query },
        );

        if (!Array.isArray(res)) {
          console.warn('Unexpected API response format.');
          return [];
        }

        return res.map((item) => ({
          value: item.id,
          label: item.text,
        }));
      } catch (error: any) {
        console.error('Failed to fetch companies:', error);
        return [];
      }
    },
    [API_BASE_URL],
  );

  const handleResetForm = useCallback(() => {
    setServiceTypeFilter('');

    setSearchTerm('');
    setStatusFilter('');
    setDeptFilter(null);
    setDivisionFilter(null);

    // ล้างค่าวันที่และ calendar states
    setStartDate('');
    setEndDate('');
    setCalendarOpen(false);
    setActiveCalendar(null);

    setInsertData({
      company_id: '',
      part_id: '',
      department_id: '',
      subdepartment_id: '',
    });
    setPartOptions([]);
    setDepartmentOptions([]);
    setSubdepartmentOptions([]);
    onSearch({});
    setEquipID('');
  }, [onSearch]);

  const parseBuddhistDateToISO = (buddhistDate: string): string => {
    if (!buddhistDate) return '';
    const thMonths: Record<string, string> = {
      'มกราคม': '01', 'กุมภาพันธ์': '02', 'มีนาคม': '03', 'เมษายน': '04',
      'พฤษภาคม': '05', 'มิถุนายน': '06', 'กรกฎาคม': '07', 'สิงหาคม': '08',
      'กันยายน': '09', 'ตุลาคม': '10', 'พฤศจิกายน': '11', 'ธันวาคม': '12',
    };
    const parts = buddhistDate.trim().split(' ');
    if (parts.length !== 3) return '';
    const [day, monthName, buddhistYear] = parts;
    const month = thMonths[monthName];
    if (!month) return '';
    const gregorianYear = parseInt(buddhistYear) - 543;
    return `${gregorianYear}-${month}-${day.padStart(2, '0')}`;
  };

  const fetchSummary = useCallback(async (filters: Record<string, any> = {}) => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (filters.searchTerm) params.append('search', filters.searchTerm);
    if (filters.serviceTypeFilter) params.append('service_type', filters.serviceTypeFilter);
    if (filters.statusFilter) params.append('serviceStatus_id', filters.statusFilter);
    if (filters.startDate) params.append('startDate', parseBuddhistDateToISO(filters.startDate));
    if (filters.endDate) params.append('endDate', parseBuddhistDateToISO(filters.endDate));
    if (filters.company_id) params.append('company_id', filters.company_id);
    if (filters.part_id) params.append('part_id', filters.part_id);
    if (filters.department_id) params.append('department_id', filters.department_id);
    if (filters.subdepartment_id) params.append('subdepartment_id', filters.subdepartment_id);
    const queryString = params.toString();
    const url = queryString
      ? `${API_BASE_URL}/v1/repair-service-records/countStatusDataDashboard?${queryString}`
      : `${API_BASE_URL}/v1/repair-service-records/countStatusDataDashboard`;
    const response = await callApi<any[]>(url, 'GET');
    setSummary(response);
    setIsLoading(false);
  }, [API_BASE_URL]);

  const handleSubmit = () => {
    const filters = {
      searchTerm,
      serviceTypeFilter,
      statusFilter,
      startDate,
      endDate,
      equipID,
      ...insertData,
    };
    onSearch(filters);
    fetchSummary(filters);
  };

  useEffect(() => {
    fetchRepairType();
  }, []);

  useEffect(() => {
    const filters = {
      searchTerm: initialFilters.searchTerm || '',
      serviceTypeFilter: initialFilters.serviceTypeFilter || '',
      statusFilter: initialFilters.statusFilter || '',
      startDate: initialFilters.startDate || '',
      endDate: initialFilters.endDate || '',
      company_id: initialFilters.company_id || '',
      part_id: initialFilters.part_id || '',
      department_id: initialFilters.department_id || '',
      subdepartment_id: initialFilters.subdepartment_id || '',
    };
    onSearch(filters);
    fetchSummary(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchSummary]);
  function StatusSummaryBar() {
    // กำหนดสีแต่ละ status
    const statusColor = (id: number) => {
      switch (id) {
        case 2: return 'bg-orange-500'; // รอมอบหมายงานช่าง
        case 3: return 'bg-blue-500';   // อยู่ระหว่างดำเนินการ
        case 4: return 'bg-green-500';  // ดำเนินการเสร็จแล้ว
        case 6: return 'bg-yellow-500'; // พักใบงาน
        case 7: return 'bg-pink-500';   // รออนุมัติพักใบงาน
        case 8: return 'bg-cyan-500';   // ส่งซ่อมภายนอก
        case 9: return 'bg-purple-500'; // รออนุมัติคืนงาน
        case 11: return 'bg-gray-500';  // รออนุมัติปิดใบแจ้งซ่อม
        case 12: return 'bg-teal-500';  // คืนงาน
        case 13: return 'bg-red-500';  // รอผู้จัดการฝ่ายอนุมัติส่งงานภายนอก
        default: return 'bg-gray-400';
      }
    };

    // onClick: setStatusFilter และ handleSubmit เพื่อฟิลเตอร์จริง
    const handleStatusClick = (id: number) => {
      setStatusFilter(String(id));
      // เรียก handleSubmit หลัง setStatusFilter
      setTimeout(() => {
        handleSubmitWithStatus(String(id));
      }, 0);
    };

    // ฟังก์ชันช่วยเพื่อให้ handleSubmit ใช้ status ที่เลือก
    const handleSubmitWithStatus = (status: string) => {
      const filters = {
        searchTerm,
        serviceTypeFilter,
        statusFilter: status,
        startDate,
        endDate,
        ...insertData,
      };
      onSearch(filters);
      fetchSummary(filters);
    };

    // Filter เฉพาะ status ที่อยู่ใน statusFilter
    const statusIds = '1,2,3,4,5,6,7,8,9,11,12,13'.split(',').map(Number);
    const filteredSummary = summary.filter(item => statusIds.includes(item.serviceStatus_id));

    return (
      <div className="flex flex-wrap items-center gap-4 py-2 w-full justify-end min-h-[32px]">
        {filteredSummary.map((item, idx) => (
          <React.Fragment key={item.serviceStatus_id}>
            <div
              className="flex items-center gap-1 whitespace-nowrap text-xs min-w-max cursor-pointer"
              onClick={() => handleStatusClick(item.serviceStatus_id)}
              style={{ userSelect: 'none' }}
            >
              <span>{item.serviceStatus_name}</span>
              <span className={`ml-1 ${statusColor(item.serviceStatus_id)} text-white rounded-sm px-3 w-5 h-5 flex items-center justify-center text-xs font-bold`}>
                {item.count}
              </span>
            </div>
            {idx < filteredSummary.length - 1 && (
              <span className="mx-2 text-gray-300">|</span>
            )}
          </React.Fragment>
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50 px-6 py-2 text-sm shadow-sm dark:bg-gray-800">
      <form>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-4">
          <div>
            <Label>ค้นหา</Label>
            <Input
              placeholder="เลขที่แจ้งซ่อม"
              type="text"
              value={searchTerm || ''}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
          </div>
          <div>
            <Label>ประเภทงานซ่อม</Label>
            <Select
              placeholder="เลือกประเภทงานซ่อม"
              value={serviceTypeFilter || ''}
              options={repairTypeOptions}
              onChange={(value) => setServiceTypeFilter(value)}
            />
          </div>
          <div>
            <Label>สถานะ</Label>
            <Select
              placeholder="เลือกสถานะ"
              value={statusFilter || ''}
              options={[
                { value: '', label: 'ทั้งหมด' },
                { value: '1', label: 'รออนุมัติเปิดใบแจ้งซ่อม' },
                { value: '2', label: 'รอมอบหมายงานช่าง' },
                { value: '3', label: 'อยู่ระหว่างดำเนินการ' },
                { value: '4', label: 'ดำเนินการเสร็จแล้ว' },
                { value: '5', label: 'ยกเลิก' },
                // { value: '6', label: 'พักใบงาน' },
                // { value: '7', label: 'รออนุมัติพักใบงาน' },
                { value: '8', label: 'ส่งซ่อมภายนอก' },
                { value: '11', label: 'รออนุมัติปิดใบแจ้งซ่อม' },
                { value: '10', label: 'ผู้จัดการฝ่ายไม่อนุมัติ' },
                { value: '12', label: 'คืนงาน' },
                { value: '13', label: 'รออนุมัติส่งซ่อมภายนอก' },
                { value: '15', label: 'ส่งกลับ' },
              ]}
              onChange={(value) => setStatusFilter(value || '')}
            />
          </div>
          <div>
            <Label>บริษัท</Label>
            <Select2
              value={insertData.company_id}
              onChange={(value) => {
                if (!value) {
                  setInsertData((prevData) => ({
                    ...prevData,
                    company_id: '',
                    part_id: '',
                    department_id: '',
                  }));
                  setPartOptions([]); // ล้างรายการฝ่าย
                  setDepartmentOptions([]); // ล้างรายการแผนก
                } else {
                  setInsertData((prevData) => ({
                    ...prevData,
                    company_id: value,
                    part_id: '',
                    department_id: '',
                  }));
                  setDepartmentOptions([]); // ล้างแผนกทุกครั้งก่อนโหลดใหม่
                  fetchPartData(value); // โหลดฝ่ายใหม่จากบริษัท
                }
              }}
              placeholder="เลือกบริษัท"
              className="w-8/8 p-0"
              fetchOptions={fetchCompaniesData}
              isSearchable={true}
            // required={true}
            />
            {/* <Select
              placeholder="บริษัท"
              defaultValue={divisionFilter || undefined}
              options={[
                { value: '0', label: 'ทั้งหมด' },
                { value: '1', label: 'บริษัท ทดสอบ จำกัด' },
              ]}
              onChange={(value) => setDivisionFilter(value)}
            /> */}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-4">
          <div>
            <Label>ฝ่าย</Label>
            <select
              className="w-8/8 p-2 border rounded-md"
              name="part_id"
              value={insertData?.part_id}
              onChange={handleSelectInputChange}
              required
            >
              <option value="">เลือกฝ่ายทั้งหมด</option>
              {partOptions &&
                partOptions.map((part: Option, index: number) => (
                  <option key={index} value={part.id}>
                    {part.text}
                  </option>
                ))}
            </select>
            {/* <Select
              placeholder="ฝ่าย"
              defaultValue={deptFilter || undefined}
              options={[
                { value: '0', label: 'ทั้งหมด' },
                { value: '1', label: 'Development' },
              ]}
              onChange={(value) => setDeptFilter(value)}
            /> */}
          </div>
          <div>
            <Label>แผนก</Label>
            <select
              className="w-8/8 p-2 border rounded-md"
              name="department_id"
              value={insertData?.department_id}
              onChange={handleSelectInputChange}
            >
              <option value="">เลือกแผนกทั้งหมด</option>
              {departmentOptions &&
                departmentOptions.map((department: Option, index: number) => (
                  <option key={index} value={department.id}>
                    {department.text}
                  </option>
                ))}
            </select>
            {/* <Select
              placeholder="แผนก"
              defaultValue={divisionFilter || undefined}
              options={[
                { value: '0', label: 'ทั้งหมด' },
                { value: '1', label: 'IT' },
              ]}
              onChange={(value) => setDivisionFilter(value)}
            /> */}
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
                className="w-full cursor-pointer rounded-md border p-2"
              />
              <div
                className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 transform cursor-pointer items-center justify-center text-gray-400"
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
                className="w-full cursor-pointer rounded-md border p-2"
              />
              <div
                className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 transform cursor-pointer items-center justify-center text-gray-400"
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

          {/* Calendar Popup */}
          {calendarOpen && (
            <div
              ref={calendarRef}
              className="absolute z-50 rounded-lg border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-800"
              style={{ position: 'fixed' }}
            >
              <DatePickerCalendar onSelect={handleDateSelect} />
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-4">
          <div>
            <Label>อุปกรณ์</Label>
            <Select2
              value={equipID}
              onChange={(value) => {
                setEquipID(value);
              }}
              placeholder="เลือกอุปกรณ์"
              className="w-8/8 p-0"
              fetchOptions={fetchEquipmentsByselect2}
              isSearchable={true}
            />
          </div>

        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-4">
          <div style={{ gridColumnEnd: 'end' }} className="flex gap-2">
            <button
              type="button"
              id="search"
              onClick={handleSubmit}
              className="flex items-center justify-center gap-2 w-full sm:w-40 primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition"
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
              <span className="text-sm md:text-base">ค้นหา</span>
            </button>

            {/* 🔶 ปุ่มล้างค่า */}
            <button
              type="button"
              onClick={handleResetForm}
              className="flex items-center justify-center gap-2 w-full sm:w-40 bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span className="text-sm md:text-base">ล้างค่า</span>
            </button>
          </div>
        </div>
        <div className="mt-4 col-span-3 w-full">
          <StatusSummaryBar />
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
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${isToday ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300' : ''
            } ${isSelected ? 'bg-blue-500 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700'} `}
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
      <div className="mb-4 flex items-center justify-between">
        <button
          data-calendar-nav="prev"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            prevMonth();
          }}
          className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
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
          className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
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

      <div className="mb-2 grid grid-cols-7 gap-1">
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
          className="rounded bg-gray-100 px-3 py-1 text-xs hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
        >
          วันนี้
        </button>
      </div>
    </div>
  );
}
