'use client';
import React, { useState, useRef, useEffect, ChangeEvent, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import Select from '@/components/form/Select';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import Select2 from '@/components/ui/select/Select2Api';
import { SingleValue } from 'react-select';
import ReactSelect from 'react-select';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
import axios, { AxiosError } from 'axios';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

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

interface UnderTakerOption {
  value: string;
  label: string;
  running_no: number;
}

interface ReactSelectOption {
  value: string;
  label: string;
  running_no: number;
}

interface RepairListSelectOption {
  value: string;
  label: string;
}

interface SearchFormProps {
  onSearch: (filters: any) => void;
  initialFilters?: any;
  onExportExcel?: (filters: any) => void;
  isExportExcelLoading?: boolean;
  exportProgressText?: string;
}

export default function SearchForm({
  onSearch,
  initialFilters = {},
  onExportExcel,
  isExportExcelLoading = false,
  exportProgressText = '',
}: SearchFormProps) {
  const searchParams = useSearchParams();
  const urlStatus = searchParams?.get('status');
  const defaultStatus = '3,4,5,6,7,8,9,11,12,13,16,17';

  // States for date values
  const [startDate, setStartDate] = useState<string>(initialFilters.startDate || '');
  const [endDate, setEndDate] = useState<string>(initialFilters.endDate || '');
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | null>(null);
  const [serviceTypeFilter, setServiceTypeFilter] = useState<string>(
    initialFilters.serviceTypeFilter ?? '',
  );
  const [repairListFilter, setRepairListFilter] = useState<string>(
    initialFilters.repairListFilter ?? '',
  );
  const [repairListOptions, setRepairListOptions] = useState<RepairListSelectOption[]>([]);
  const [selectedRepairList, setSelectedRepairList] = useState<SingleValue<RepairListSelectOption>>(null);
  const [isLoadingRepairList, setIsLoadingRepairList] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>(
    initialFilters.statusFilter || urlStatus || defaultStatus,
  );
  const [searchTerm, setSearchTerm] = useState<string | null | undefined>(null);
  const [partOptions, setPartOptions] = useState<Option[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<Option[]>([]);
  const [subdepartmentOptions, setSubdepartmentOptions] = useState<Option[]>(
    []
  );
  const [repairTypeOptions, setRepairTypeOptions] = useState<ReactSelectOption[]>([]);
  const [responsiblePersonFilter, setResponsiblePersonFilter] = useState<string | undefined>(undefined);
  const [responsiblePersonOptions, setResponsiblePersonOptions] = useState<UnderTakerOption[]>([]);
  const [selectedResponsiblePerson, setSelectedResponsiblePerson] = useState<SingleValue<ReactSelectOption>>(null);
  const [responsiblePersonSearchValue, setResponsiblePersonSearchValue] = useState<string>('');
  const [isLoadingResponsiblePerson, setIsLoadingResponsiblePerson] = useState<boolean>(false);

  const [insertData, setInsertData] = useState<InsertItem>({
    company_id: '',
    part_id: '',
    subdepartment_id: '',
    department_id: '',
  });

  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const { user } = useAuth();

  // Refs for calendar positioning
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  const [summary, setSummary] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (initialFilters.startDate !== undefined) {
      setStartDate(initialFilters.startDate || '');
    }
    if (initialFilters.endDate !== undefined) {
      setEndDate(initialFilters.endDate || '');
    }
    if (initialFilters.statusFilter !== undefined) {
      setStatusFilter(initialFilters.statusFilter || defaultStatus);
    }
    if (initialFilters.searchTerm !== undefined) {
      setSearchTerm(initialFilters.searchTerm || '');
    }
    if (initialFilters.serviceTypeFilter !== undefined) {
      setServiceTypeFilter(initialFilters.serviceTypeFilter ?? '');
    }
    if (initialFilters.repairListFilter !== undefined) {
      setRepairListFilter(initialFilters.repairListFilter ?? '');
    }
  }, [initialFilters]);



  const fetchSummary = useCallback(async (filters: Record<string, any> = {}) => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (filters.searchTerm) params.append('searsearchchTerm', filters.searchTerm);
    if (filters.serviceTypeFilter) params.append('service_type', filters.serviceTypeFilter);
    if (filters.repairListFilter) params.append('repair_list_id', filters.repairListFilter);
    if (filters.statusFilter) params.append('status', filters.statusFilter);
    if (filters.startDate) params.append('startDate', parseBuddhistDateToISO(filters.startDate));
    if (filters.endDate) params.append('endDate', parseBuddhistDateToISO(filters.endDate));
    if (filters.responsiblePersonFilter) params.append('staff_id', filters.responsiblePersonFilter);
    if (filters.company_id) params.append('company_id', filters.company_id);
    if (filters.part_id) params.append('part_id', filters.part_id);
    if (filters.department_id) params.append('department_id', filters.department_id);
    if (filters.subdepartment_id) params.append('subdepartment_id', filters.subdepartment_id);
    const queryString = params.toString();
    const url = queryString
      ? `${API_BASE_URL}/v1/repair-service-assign-records/group-by-service-status-id?${queryString}`
      : `${API_BASE_URL}/v1/repair-service-assign-records/group-by-service-status-id`;
    const response = await callApi<any[]>(url, "GET");
    setSummary(response);
    setIsLoading(false);
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchSummary({
      searchTerm: searchTerm ?? '',
      serviceTypeFilter,
      repairListFilter,
      statusFilter,
      startDate,
      endDate,
      ...insertData,
    });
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
        case 13: return 'bg-red-500';  // รอบันทึกส่งซ่อมภายนอก
        case 16: return 'bg-amber-500'; // รออนุมัติส่งซ่อมภายนอก ผจก.ฝ่าย
        case 17: return 'bg-indigo-500'; // รออนุมัติส่งซ่อมภายนอก MD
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
      onSearch({
        searchTerm,
        serviceTypeFilter,
        repairListFilter,
        statusFilter: status,
        startDate,
        endDate,
        ...(responsiblePersonFilter && responsiblePersonFilter !== '' && responsiblePersonFilter !== 'all' && { responsiblePersonFilter }),
        ...insertData,
      });
    };

    // Filter เฉพาะ status ที่อยู่ใน statusFilter
    const statusIds = '3,4,5,6,7,8,9,11,12,13,16,17'.split(',').map(Number);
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

  // Format date as Buddhist Era (BE)
  const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
    if (!date) return '';
    return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
  };

  const buildCurrentFilters = (overrides: Record<string, string> = {}) => ({
    searchTerm,
    serviceTypeFilter,
    repairListFilter,
    statusFilter,
    startDate,
    endDate,
    ...(responsiblePersonFilter &&
      responsiblePersonFilter !== '' &&
      responsiblePersonFilter !== 'all' && { responsiblePersonFilter }),
    ...insertData,
    ...overrides,
  });

  const submitSearch = (overrides: Record<string, string> = {}) => {
    const filters = buildCurrentFilters(overrides);
    onSearch(filters);
    fetchSummary(filters);
  };

  // Handle date selection
  const handleDateSelect = (date: dayjs.Dayjs) => {
    const formattedDate = formatToBuddhistDate(date);
    let nextStartDate = activeCalendar === 'start' ? formattedDate : startDate;
    let nextEndDate = activeCalendar === 'end' ? formattedDate : endDate;

    // If both dates are present, check if they need swapping
    if (nextStartDate && nextEndDate) {
      const startIso = parseBuddhistDateToISO(nextStartDate);
      const endIso = parseBuddhistDateToISO(nextEndDate);
      
      if (startIso && endIso) {
        const start = dayjs(startIso);
        const end = dayjs(endIso);
        
        if (start.isValid() && end.isValid() && start.isAfter(end)) {
          // Swap them
          const temp = nextStartDate;
          nextStartDate = nextEndDate;
          nextEndDate = temp;
        }
      }
    }

    setStartDate(nextStartDate);
    setEndDate(nextEndDate);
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

  const fetchCompaniesData = useCallback(async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/${user?.is_admin ? "company" : "companysByLogin"}`,
        "POST",
        { length: "-1", search: query }
      );

      if (!Array.isArray(res)) {
        console.warn("Unexpected API response format.");
        return [];
      }

      return res.map((item) => ({
        value: item.id,
        label: item.text,
      }));
    } catch (error: any) {
      console.error("Failed to fetch companies:", error);
      return [];
    }
  }, [API_BASE_URL, user?.is_admin]);

  const fetchDepartmentData = async (part_id: string) => {
    try {
      const responseDepartment = await callApi<Option>(
        `${API_BASE_URL}/v1/select/departmentsBypart/${part_id}`,
        "POST"
      );

      if (Array.isArray(responseDepartment)) {
        setDepartmentOptions(responseDepartment); // ✅ if already Option[]
      }
    } catch (error: any) {
      console.error(
        "Error loading subdepartment data :::: ",
        error.response.data
      );
      if (error.response.data.status === 404) {
        setInsertData((prevData) => ({
          ...prevData,
          department_id: "",
        }));
      }
    }
  };
  const fetchRepairType = async () => {
    try {
      const response = await callApi<Option>(
        `${API_BASE_URL}/v1/select/repair_type`,
        "POST",
        { length: "-1" }
      );

      if (Array.isArray(response)) {
        const formattedOptions = response.map(
          (item: { id: string; text: string }) => ({
            value: item.id,
            label: item.text,
            running_no: 0, // repair type ไม่มี running_no จริงๆ
          })
        );

        const allOption = { value: '', label: 'ทั้งหมด', running_no: 0 };

        setRepairTypeOptions([allOption, ...formattedOptions]);
      } else {
        console.warn("Unexpected response format", response);
      }
    } catch (error) {
      console.error("Failed to fetch repair types", error);
    }
  };

  useEffect(() => {
    let isCancelled = false;

    const loadRepairList = async () => {
      if (!serviceTypeFilter) {
        setRepairListOptions([]);
        setIsLoadingRepairList(false);
        return;
      }

      setIsLoadingRepairList(true);
      try {
        const response = await callApi<Option[]>(
          `${API_BASE_URL}/v1/select/repairListByRepairType/${serviceTypeFilter}`,
          'POST',
        );

        if (isCancelled) return;

        if (Array.isArray(response)) {
          const formattedOptions: RepairListSelectOption[] = response.map((item) => ({
            value: item.id,
            label: item.text,
          }));
          setRepairListOptions([{ value: '', label: 'ทั้งหมด' }, ...formattedOptions]);
        } else {
          setRepairListOptions([]);
        }
      } catch (error) {
        if (!isCancelled) {
          console.error('Failed to fetch repair list by repair type:', error);
          setRepairListOptions([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingRepairList(false);
        }
      }
    };

    loadRepairList();

    return () => {
      isCancelled = true;
    };
  }, [serviceTypeFilter]);

  const fetchUnderTakerList = async (company_id: string, searchText: string = '') => {
    try {
      setIsLoadingResponsiblePerson(true);
      const response = await callApi<any[]>(
        `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${company_id}&group_position=1&search=${encodeURIComponent(searchText)}`,
        'GET',
      );
      const formattedOptions = response.map((user) => ({
        value: user.running_no,
        label: `${user.firstName_th} ${user.lastName_th}`,
        running_no: user.running_no,
      }));

      // เพิ่มตัวเลือก "ทั้งหมด" เป็นตัวเลือกแรก
      const allOption = { value: 'all', label: 'ทั้งหมด', running_no: 0 };
      setResponsiblePersonOptions([allOption, ...formattedOptions]);
    } catch (error) {
      console.error('โหลดผู้รับผิดชอบล้มเหลว:', error);
    } finally {
      setIsLoadingResponsiblePerson(false);
    }
  };

  // Handler for responsible person search input
  const handleResponsiblePersonInputChange = (inputValue: string) => {
    setResponsiblePersonSearchValue(inputValue);
  };

  const fetchPartData = async (company_id: string) => {
    try {
      const responsePart = await callApi<Option>(
        `${API_BASE_URL}/v1/select/partsBycompany/${company_id}`,
        "POST"
      );

      if (Array.isArray(responsePart)) {
        setPartOptions(responsePart);
      }
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;
        const message =
          typeof axiosError.response?.data === "string"
            ? axiosError.response.data
            : (axiosError.response?.data as any)?.message ||
            axiosError.message ||
            "เกิดข้อผิดพลาด";
        console.log("Error fetching part data:", message);

        // console.error("API Error:", message);
      } else {
        // console.error("Unexpected Error:", error);
        console.log("Unexpected Error:", error);
      }
    }
  };

  const fetchSubdepartmentData = async (department_id: string) => {
    try {
      const responseSubdepartment = await callApi<Option>(
        `${API_BASE_URL}/v1/select/subdepartmentsBydepartment/${department_id}`,
        "POST"
      );
      if (Array.isArray(responseSubdepartment)) {
        setSubdepartmentOptions(responseSubdepartment);
      }
    } catch (error: any) {
      console.log(error)
      // console.error(
      //   "Error loading subdepartment data :::: ",
      //   error.response.data
      // );
      if (error.response.data.status === 404) {
        setInsertData((prevData) => ({
          ...prevData,
          subdepartment_id: "",
        }));
      }
    }
  };

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === "company_id") {
      fetchPartData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        part_id: "",
      }));
    }

    if (name === "part_id") {
      fetchDepartmentData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        department_id: '',
      }));
      setDepartmentOptions([]);
    }

    if (name === "department_id") {
      fetchSubdepartmentData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        subdepartment_id: "",
      }));
    }

    setInsertData((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  const handleResetForm = useCallback(() => {
    const defaultStatus = '3,4,5,6,7,8,9,11,12,13,16,17';
    setStatusFilter(defaultStatus);
    const allOption = repairTypeOptions.find((opt) => opt.label === 'ทั้งหมด');
    const defaultServiceType = allOption?.value || '';
    setServiceTypeFilter(defaultServiceType);
    setRepairListFilter('');
    setSelectedRepairList(null);
    setRepairListOptions([]);

    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setResponsiblePersonFilter('all');
    // ตั้งค่า selectedResponsiblePerson เป็น "ทั้งหมด" เมื่อล้างค่า
    const allResponsibleOption = responsiblePersonOptions.find((opt) => opt.label === 'ทั้งหมด');
    if (allResponsibleOption) {
      setSelectedResponsiblePerson({
        value: allResponsibleOption.value,
        label: allResponsibleOption.label,
        running_no: allResponsibleOption.running_no,
      });
    } else {
      setSelectedResponsiblePerson(null);
    }
    setInsertData({
      company_id: '',
      part_id: '',
      department_id: '',
      subdepartment_id: '',
    });
    setPartOptions([]);
    setDepartmentOptions([]);
    setSubdepartmentOptions([]);
    const resetFilters = {
      searchTerm: '',
      serviceTypeFilter: defaultServiceType,
      repairListFilter: '',
      statusFilter: defaultStatus,
      startDate: '',
      endDate: '',
      company_id: '',
      part_id: '',
      department_id: '',
      subdepartment_id: '',
    };
    onSearch(resetFilters);
    fetchSummary(resetFilters);
  }, [repairTypeOptions, responsiblePersonOptions, onSearch, fetchSummary]);

  const handleSubmit = () => {
    submitSearch();
  }

  useEffect(() => {
    fetchRepairType();
    if (user?.company_id) {
      fetchUnderTakerList(user.company_id, '');
    }
  }, [user?.company_id]);

  // Set default service type filter when repairTypeOptions are loaded
  useEffect(() => {
    if (repairTypeOptions.length > 0) {
      const allOption = repairTypeOptions.find((opt) => opt.label === 'ทั้งหมด');
      if (allOption && !serviceTypeFilter) {
        setServiceTypeFilter(allOption.value);
      }
    }
  }, [repairTypeOptions, serviceTypeFilter]);

  // Set default responsible person filter when responsiblePersonOptions are loaded
  useEffect(() => {
    if (responsiblePersonOptions.length > 0 && (responsiblePersonFilter === undefined || responsiblePersonFilter === '')) {
      const allOption = responsiblePersonOptions.find((opt) => opt.label === 'ทั้งหมด');
      if (allOption) {
        setResponsiblePersonFilter(allOption.value);
        setSelectedResponsiblePerson({
          value: allOption.value,
          label: allOption.label,
          running_no: allOption.running_no,
        });
      }
    }
  }, [responsiblePersonOptions]);

  // Debounce search for responsible person
  useEffect(() => {
    if (responsiblePersonSearchValue !== '' && user?.company_id) {
      const timeoutId = setTimeout(() => {
        fetchUnderTakerList(user.company_id, responsiblePersonSearchValue);
      }, 500); // รอ 500ms หลังจากหยุดพิมพ์

      return () => clearTimeout(timeoutId);
    }
  }, [responsiblePersonSearchValue, user?.company_id]);


  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"> */}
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
              value={serviceTypeFilter}
              options={repairTypeOptions}
              onChange={(value) => {
                setServiceTypeFilter(value);
                setRepairListFilter('');
                setSelectedRepairList(null);
              }}
            />
          </div>
          <div style={{ display: 'grid' }}>
            <Label>ปัญหาที่แจ้งซ่อม</Label>
            <ReactSelect<RepairListSelectOption, false>
              instanceId="repair-waiting-send-repair-list-select"
              options={repairListOptions}
              value={selectedRepairList}
              onChange={(option) => {
                setSelectedRepairList(option);
                setRepairListFilter(option?.value || '');
              }}
              isDisabled={!serviceTypeFilter}
              isLoading={isLoadingRepairList}
              isClearable
              placeholder={
                serviceTypeFilter
                  ? 'เลือกปัญหาที่แจ้งซ่อม'
                  : 'กรุณาเลือกประเภทงานซ่อมก่อน'
              }
              noOptionsMessage={() => 'ไม่พบข้อมูลปัญหาที่แจ้งซ่อม'}
              loadingMessage={() => 'กำลังโหลดข้อมูล...'}
              classNamePrefix="select"
              className="basic-select"
              styles={{
                control: (base) => ({
                  ...base,
                  minHeight: '44px',
                  borderRadius: '0.5rem',
                  borderColor: '#d1d5db',
                }),
                placeholder: (base) => ({
                  ...base,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
          </div>
          <div>
            <Label>สถานะ</Label>
            <Select
              placeholder="สถานะ"
              value={statusFilter || undefined}
              options={[
                { value: '3,4,5,6,7,8,9,11,12,13,16,17', label: 'ทั้งหมด' },
                { value: '8', label: 'ส่งซ่อมภายนอก' },
                { value: '4', label: 'ดำเนินการเสร็จแล้ว' },
                { value: '3', label: 'อยู่ระหว่างดำเนินการ' },
                { value: '5', label: 'ยกเลิก' },
                { value: '6', label: 'พักใบงาน' },
                { value: '7', label: 'รออนุมัติพักใบงาน' },
                { value: '9', label: 'รออนุมัติคืนงาน' },
                { value: '11', label: 'รออนุมัติปิดใบแจ้งซ่อม' },
                { value: '12', label: 'คืนงาน' },
                { value: '13', label: 'รอบันทึกส่งซ่อมภายนอก' },
                { value: '16', label: 'รออนุมัติส่งซ่อมภายนอก ผจก.ฝ่าย' },
                { value: '17', label: 'รออนุมัติส่งซ่อมภายนอก MD' },
              ]}
              onChange={(value) => setStatusFilter(value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div style={{ display: 'grid' }}>
            <Label>ผู้รับผิดชอบ</Label>
            <ReactSelect
              options={responsiblePersonOptions.map(option => ({
                value: option.value,
                label: option.label,
                running_no: option.running_no,
              }))}
              value={selectedResponsiblePerson}
              onChange={(option: SingleValue<ReactSelectOption>) => {
                setSelectedResponsiblePerson(option);
                setResponsiblePersonFilter(option?.value || '');
              }}
              onInputChange={handleResponsiblePersonInputChange}
              isLoading={isLoadingResponsiblePerson}
              classNamePrefix="select"
              placeholder="กรุณาพิมพ์คำค้น"
              noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
              className="basic-select"
              styles={{
                control: (base) => ({
                  ...base,
                  minHeight: '44px',
                  borderRadius: '0.5rem',
                  borderColor: '#d1d5db',
                }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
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
                  setPartOptions([]);         // ล้างรายการฝ่าย
                  setDepartmentOptions([]);   // ล้างรายการแผนก
                } else {
                  setInsertData((prevData) => ({
                    ...prevData,
                    company_id: value,
                    part_id: '',
                    department_id: '',
                  }));
                  setDepartmentOptions([]); // ล้างแผนกทุกครั้งก่อนโหลดใหม่
                  fetchPartData(value);     // โหลดฝ่ายใหม่จากบริษัท
                }
              }}
              placeholder="เลือกบริษัท"
              className="w-8/8 p-0"
              fetchOptions={fetchCompaniesData}
              isSearchable={true}
            // required={true}
            />
          </div>
          <div>
            <Label>ฝ่าย</Label>
            <select
              className="h-11 w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm"
              name="part_id"
              value={insertData?.part_id}
              onChange={handleSelectInputChange}
              required
            >
              <option value="" disabled>
                เลือกฝ่าย
              </option>
              {partOptions &&
                partOptions.map((part: Option, index: number) => (
                  <option key={index} value={part.id}>
                    {part.text}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <Label>แผนก</Label>
            <select
              className="h-11 w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm"
              name="department_id"
              value={insertData?.department_id}
              onChange={handleSelectInputChange}
            >
              <option value="" disabled>
                เลือกแผนก
              </option>
              {departmentOptions &&
                departmentOptions.map((department: Option, index: number) => (
                  <option key={index} value={department.id}>
                    {department.text}
                  </option>
                ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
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
                className="h-11 w-full px-3 py-2 pr-9 border border-gray-300 rounded-lg bg-white cursor-pointer"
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
                className="h-11 w-full px-3 py-2 pr-9 border border-gray-300 rounded-lg bg-white cursor-pointer"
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

          {/* Calendar Popup */}
          {calendarOpen && (
            <div
              ref={calendarRef}
              className="absolute z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4"
              style={{ position: 'fixed' }}
            >
              <DatePickerCalendar 
                onSelect={handleDateSelect} 
                initialValue={activeCalendar === 'start' ? startDate : endDate}
              />
            </div>
          )}
          <div className="col-span-1 md:col-span-2 lg:col-span-2 flex flex-wrap items-end justify-end gap-2">
            <button
              type="button"
              id="search"
              onClick={handleSubmit}
              className="h-11 flex items-center justify-center gap-2 w-fit primary-root text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition"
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
              <span className="text-sm whitespace-nowrap">ค้นหา</span>
            </button>

            <button
              type="button"
              onClick={handleResetForm}
              className="h-11 flex items-center justify-center gap-2 w-fit bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition"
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
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span className="text-sm whitespace-nowrap">ล้างค่า</span>
            </button>

            {onExportExcel && (
              <button
                type="button"
                onClick={() => onExportExcel(buildCurrentFilters())}
                disabled={isExportExcelLoading}
                className="h-11 flex items-center justify-center gap-2 w-fit bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <svg
                  className="w-5 h-5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zM6 20V4h7v5h5v11H6z" />
                  <path d="M8 12h2l1.5 2.5L13 12h2l-2.5 3.5L15 19h-2l-1.5-2.5L10 19H8l2.5-3.5L8 12z" />
                </svg>
                <span className="text-sm whitespace-nowrap">
                  {isExportExcelLoading ? exportProgressText || 'กำลังส่งออก...' : 'ส่งออก Excel'}
                </span>
              </button>
            )}
          </div>
          <div className="mt-4 col-span-1 md:col-span-2 lg:col-span-4 w-full">
            <StatusSummaryBar />
          </div>
        </div>
      </form>
    </div>
  );
}

// Date Picker Calendar Component
function DatePickerCalendar({ onSelect, initialValue }: { onSelect: (date: dayjs.Dayjs) => void, initialValue?: string }) {
  // Parse initialValue if present
  const getInitialDate = () => {
    if (!initialValue) return null;
    const isoDate = parseBuddhistDateToISO(initialValue);
    if (!isoDate) return null;
    const d = dayjs(isoDate);
    return d.isValid() ? d : null;
  };

  const parsedInitial = getInitialDate();
  const [currentMonth, setCurrentMonth] = useState<dayjs.Dayjs>(parsedInitial || dayjs());
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(parsedInitial);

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
            flex items-center justify-center h-8 w-8 rounded-sm cursor-pointer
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
