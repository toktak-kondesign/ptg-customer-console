'use client';
import * as React from 'react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { SingleValue } from 'react-select';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { FaPaperclip } from 'react-icons/fa';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import callApi, { API_BASE_URL } from '@/services/api';
import Swal from 'sweetalert2';
import { Modal } from '@/components/ui/modal';
import TextArea from 'antd/es/input/TextArea';
import { TimePicker, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import ConstructPrintModal from '@/components/pdf/ConstructPrintModal';
import ConstructPrintModalApprove from '@/components/pdf/ConstructPrintModalApprove';
import { AnyMxRecord } from 'node:dns';
import { formatDateTimeThai } from '@/utils/dateTimeFormatUtils';
import SelectForeman from '@/components/select/SelectForeman';
import SelectHeadTechnician from '@/components/select/SelectHeadTechnician';

dayjs.extend(buddhistEra);
dayjs.locale('th');

// ตัวเลือกเวลา (ชั่วโมง:นาที) สำหรับ เวลาเริ่ม / สิ้นสุด ของประมาณการระยะเวลาทำงาน
const HourMinuteSelect = ({
  value,
  onChange,
  disabled = false,
}: {
  value: string; // "HH:mm"
  onChange: (value: string) => void;
  disabled?: boolean;
}) => {
  const toDayjs = (time: string) => {
    if (!time) return null;
    const [h, m] = time.split(':').map((v) => parseInt(v, 10));
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return dayjs().hour(h).minute(m).second(0).millisecond(0);
  };

  return (
    <ConfigProvider
      locale={enUS}
      theme={{
        token: {
          zIndexPopupBase: 100050,
        },
      }}
    >
      <TimePicker
        value={toDayjs(value)}
        onChange={(d) => onChange(d ? d.format('HH:mm') : '00:00')}
        format="HH:mm"
        minuteStep={1}
        disabled={disabled}
        placeholder="เลือกเวลา"
        allowClear={false}
        needConfirm={false}
        className="w-full h-[38px] rounded-md"
        styles={{ popup: { root: { zIndex: 100050 } } }}
        popupStyle={{ zIndex: 100050 }}
      />
    </ConfigProvider>
  );
};

// Date Picker Calendar Component
function DatePickerCalendar({
  onSelect,
  minDate,
  currentDate,
}: {
  onSelect: (date: dayjs.Dayjs) => void;
  minDate?: dayjs.Dayjs;
  currentDate?: dayjs.Dayjs | null;
}) {
  const [currentMonth, setCurrentMonth] = React.useState<dayjs.Dayjs>(currentDate || dayjs());
  const [selectedDate, setSelectedDate] = React.useState<dayjs.Dayjs | null>(currentDate || null);

  useEffect(() => {
    if (currentDate) {
      setCurrentMonth(currentDate);
      setSelectedDate(currentDate);
    }
  }, [currentDate]);

  const generateCalendarDays = () => {
    const startOfMonth = currentMonth.startOf('month');
    const endOfMonth = currentMonth.endOf('month');
    const startDay = startOfMonth.day(); // Day of week (0-6)
    const daysInMonth = endOfMonth.date();

    const calendarDays = [];

    for (let i = 0; i < startDay; i++) {
      calendarDays.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = currentMonth.date(day);
      const isToday = date.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
      const isSelected =
        selectedDate && date.format('YYYY-MM-DD') === selectedDate.format('YYYY-MM-DD');

      const isDisabled = minDate && date.isBefore(minDate, 'day');

      calendarDays.push(
        <div
          key={`day-${day}`}
          className={`
            flex items-center justify-center h-8 w-8 rounded-full
            ${isDisabled ? 'text-gray-300 cursor-not-allowed' : 'cursor-pointer'}
            ${isToday && !isDisabled ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300' : ''}
            ${isSelected && !isDisabled ? 'bg-blue-500 text-white' : !isDisabled ? 'hover:bg-gray-100 dark:hover:bg-gray-700' : ''}
          `}
          onClick={() => {
            if (!isDisabled) {
              setSelectedDate(date);
              onSelect(date);
            }
          }}
        >
          {day}
        </div>
      );
    }

    return calendarDays;
  };

  const prevMonth = () => {
    setCurrentMonth(currentMonth.subtract(1, 'month'));
  };

  const nextMonth = () => {
    setCurrentMonth(currentMonth.add(1, 'month'));
  };

  const thMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
  ];

  const dayNames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

  return (
    <div className="select-none">
      <div className="flex justify-between items-center mb-4">
        <button
          type="button"
          data-calendar-nav="prev"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            prevMonth();
          }}
          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
            <path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z" />
          </svg>
        </button>

        <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">
          {thMonths[currentMonth.month()]} {parseInt(currentMonth.format('YYYY')) + 543}
        </h3>

        <button
          type="button"
          data-calendar-nav="next"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            nextMonth();
          }}
          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
            <path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {dayNames.map((day, index) => (
          <div key={`dayname-${index}`} className="text-center text-xs text-gray-500 dark:text-gray-400 font-medium">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-sm">{generateCalendarDays()}</div>

      <div className="mt-3 text-right">
        <button
          type="button"
          data-calendar-nav="today"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            const today = dayjs();
            setSelectedDate(today);
            onSelect(today);
          }}
          className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium"
        >
          วันนี้
        </button>
      </div>
    </div>
  );
}

// Dynamic import react-select with SSR disabled to fix hydration mismatch
const SelectReact = dynamic(() => import('react-select'), {
  ssr: false,
  loading: () => (
    <div className="h-[38px] w-full border border-gray-300 rounded-md bg-gray-50 animate-pulse" />
  ),
});

// Interface for API response
interface AssignTaskResponse {
  total: number;
  perPage: string;
  page: string;
  data: any[];
}

type ServiceStatusSelectRow = { id: number; text: string };

interface UnderTakerOption {
  value: string;
  label: string;
  running_no: number;
}

interface SelectOption {
  value: string;
  label: string;
}

type CompanyApiResponseItem = { id: string | number; text: string; code?: string };

// Interface for search parameters
interface SearchParams {
  includes_list?: number;
  ticket_no?: string;
  perPage?: number;
  page?: number;
  status?: number;
  start_date?: string;
  end_date?: string;
  project_id?: string;
}

interface TaskData {
  id: number;
  serviceReq_id: string;
  ticket_no: string;
  service_items: number;
  create_date: string;
  service_contact: string;
  project_no: string;
  project_name: string;
  engineer: string;
  engineer_id: string | null;
  boq_status: number | null;
  PCTechnician: string;
  status: string;
  create_by_name: string;
  positions: string;
  department_name: string;
  user_phone: string;
  serviceReqList?: any[];
  serviceStatus_id: number;
  engineer_name: string;
}

export default function ProjectAssignPage() {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [isAcceptingTask, setIsAcceptingTask] = useState(false);
  const [modalMode, setModalMode] = useState<'assign' | 'edit'>('assign');
  const [undertakerOptions, setUndertakerOptions] = useState<UnderTakerOption[]>([]);
  const [selectedUndertaker, setSelectedUndertaker] = useState<SingleValue<UnderTakerOption>>(null);
  const [pendingSelectRunningNo, setPendingSelectRunningNo] = useState<number | null>(null);
  const [companyOptions, setCompanyOptions] = useState<SelectOption[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<SingleValue<SelectOption>>(null);
  const [selectedForeman, setSelectedForeman] = useState<SingleValue<SelectOption>>(null);
  const [selectedHeadTechnician, setSelectedHeadTechnician] = useState<SingleValue<SelectOption>>(null);
  const [isBoq, setIsBoq] = useState<number>(0);
  const [selectedTechnician, setSelectedTechnician] = useState<SingleValue<UnderTakerOption>>(null);
  const serviceStatusTextByIdRef = useRef<Record<number, string>>({});
  const serviceStatusLoadPromiseRef = useRef<Promise<void> | null>(null);
  const repairListNameByIdRef = useRef<Record<string, string>>({});
  const loadedRepairTypesRef = useRef<Set<string>>(new Set());
  // true เฉพาะรอบแรกที่เปิด modal (มอบหมาย/แก้ไข) เพื่อไม่ให้ effect เคลียร์ค่าที่เพิ่ง preselect ไว้ทิ้งไปทันที
  const isModalInitRef = useRef(false);

  // ประมาณการระยะเวลาทำงาน (เมื่อ isBoq === 1)
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [startDateObj, setStartDateObj] = useState<dayjs.Dayjs | null>(null);
  const [endDateObj, setEndDateObj] = useState<dayjs.Dayjs | null>(null);
  const [workDays, setWorkDays] = useState<string>('');
  const [estimateStartTime, setEstimateStartTime] = useState<string>('');
  const [estimateEndTime, setEstimateEndTime] = useState<string>('');
  const [estimateTimes, setEstimateTimes] = useState<string>('');
  const [hasBreakTime, setHasBreakTime] = useState<boolean>(false);
  const [breakTimeHours, setBreakTimeHours] = useState<string>('');
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | null>(null);

  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const prevEstimateTimesRef = useRef<string>('');

  const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
    if (!date) return '';
    return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
  };

  // แปลงวันที่จาก API รองรับทั้ง DD/MM/BBBB HH:mm, DD-MM-BBBB, YYYY-MM-DD HH:mm, ISO, MM/DD/BBBB และวันที่ภาษาไทย
  const parseEstimateDateTime = (
    raw?: string | null
  ): { date: dayjs.Dayjs | null; time: string } => {
    if (!raw) return { date: null, time: '' };
    const trimmed = String(raw).trim();
    if (!trimmed) return { date: null, time: '' };

    const timeMatch = trimmed.match(/(?:[T\s])(\d{1,2}):(\d{2})(?::\d{2})?/);
    const timePart = timeMatch
      ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
      : '';

    const normalizeYearAD = (y: number): number => {
      let year = y;
      while (year > 2400) year -= 543;
      return year;
    };

    const buildValidDayjs = (yearRaw: number, month: number, day: number): dayjs.Dayjs | null => {
      const year = normalizeYearAD(yearRaw);
      if (month < 1 || month > 12 || day < 1 || day > 31) return null;
      const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const parsed = dayjs(isoDate);
      if (
        parsed.isValid() &&
        parsed.year() === year &&
        parsed.month() + 1 === month &&
        parsed.date() === day
      ) {
        return parsed;
      }
      return null;
    };

    const datePart = trimmed.split(/[T\s]+/)[0] || '';

    // รูปแบบ DD/MM/YYYY, DD/MM/BBBB, DD-MM-YYYY, DD-MM-BBBB (รองรับ fallback กรณี MM/DD)
    const dmyMatch = datePart.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmyMatch) {
      const first = parseInt(dmyMatch[1], 10);
      const second = parseInt(dmyMatch[2], 10);
      const year = parseInt(dmyMatch[3], 10);
      const asDmy = buildValidDayjs(year, second, first);
      if (asDmy) return { date: asDmy, time: timePart };
      const asMdy = buildValidDayjs(year, first, second);
      if (asMdy) return { date: asMdy, time: timePart };
      return { date: null, time: timePart };
    }

    // รูปแบบ YYYY-MM-DD, YYYY/MM/DD (รวมทั้งปี พ.ศ.)
    const ymdMatch = datePart.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    if (ymdMatch) {
      const year = parseInt(ymdMatch[1], 10);
      const month = parseInt(ymdMatch[2], 10);
      const day = parseInt(ymdMatch[3], 10);
      const parsed = buildValidDayjs(year, month, day);
      return { date: parsed, time: timePart };
    }

    // รูปแบบวันที่ภาษาไทย เช่น "14 ธันวาคม 2569" หรือ "14 ธ.ค. 2569"
    const thaiMonths: Record<string, number> = {
      'มกราคม': 1, 'ม.ค.': 1, 'ม.ค': 1,
      'กุมภาพันธ์': 2, 'ก.พ.': 2, 'ก.พ': 2,
      'มีนาคม': 3, 'มี.ค.': 3, 'มี.ค': 3,
      'เมษายน': 4, 'เม.ย.': 4, 'เม.ย': 4,
      'พฤษภาคม': 5, 'พ.ค.': 5, 'พ.ค': 5,
      'มิถุนายน': 6, 'มิ.ย.': 6, 'มิ.ย': 6,
      'กรกฎาคม': 7, 'ก.ค.': 7, 'ก.ค': 7,
      'สิงหาคม': 8, 'ส.ค.': 8, 'ส.ค': 8,
      'กันยายน': 9, 'ก.ย.': 9, 'ก.ย': 9,
      'ตุลาคม': 10, 'ต.ค.': 10, 'ต.ค': 10,
      'พฤศจิกายน': 11, 'พ.ย.': 11, 'พ.ย': 11,
      'ธันวาคม': 12, 'ธ.ค.': 12, 'ธ.ค': 12,
    };
    const thaiMatch = trimmed.match(/^(\d{1,2})\s+([^\s\d]+)\s+(\d{4})/);
    if (thaiMatch) {
      const day = parseInt(thaiMatch[1], 10);
      const month = thaiMonths[thaiMatch[2]];
      const year = parseInt(thaiMatch[3], 10);
      if (month) {
        const parsed = buildValidDayjs(year, month, day);
        return { date: parsed, time: timePart };
      }
    }

    // Fallback สำหรับรูปแบบมาตรฐานอื่นๆ เช่น "Dec 14 2026 ..."
    const fallback = dayjs(trimmed);
    if (fallback.isValid()) {
      let normalized = fallback;
      while (normalized.year() > 2400) {
        normalized = normalized.subtract(543, 'year');
      }
      return { date: normalized, time: timePart };
    }
    return { date: null, time: timePart };
  };

  // เติมข้อมูลประมาณการระยะเวลาทำงานลง state จากข้อมูลตารางหรือ API รายละเอียด
  const applyEstimateFieldsFromRecord = (record: any, isDetailApi: boolean) => {
    prevEstimateTimesRef.current = '';
    const parsedStart = parseEstimateDateTime(record?.estimate_start_date);
    if (parsedStart.date) {
      setStartDateObj(parsedStart.date);
      setStartDate(formatToBuddhistDate(parsedStart.date));
    } else {
      setStartDate('');
      setStartDateObj(null);
    }
    setEstimateStartTime(parsedStart.time);

    const parsedEnd = parseEstimateDateTime(record?.estimate_end_date);
    if (parsedEnd.date) {
      setEndDateObj(parsedEnd.date);
      setEndDate(formatToBuddhistDate(parsedEnd.date));
    } else {
      setEndDate('');
      setEndDateObj(null);
    }
    setEstimateEndTime(parsedEnd.time);

    if (parsedStart.date && parsedEnd.date) {
      const days = parsedEnd.date.diff(parsedStart.date, 'day') + 1;
      setWorkDays(days > 0 ? String(days) : '');
    } else if (record?.estimate_days) {
      setWorkDays(String(record.estimate_days));
    } else {
      setWorkDays('');
    }

    // คำนวณ estimateTimes เบื้องต้นทันที เพื่อไม่ให้ effect ล้างค่า have_lunch
    let initialEstimateTimes = '';
    if (
      parsedStart.date &&
      parsedEnd.date &&
      parsedStart.time &&
      parsedEnd.time &&
      !(parsedStart.time === '00:00' && (parsedEnd.time === '23:59' || parsedEnd.time === '00:00'))
    ) {
      const startDT = dayjs(`${parsedStart.date.format('YYYY-MM-DD')}T${parsedStart.time}`);
      const endDT = dayjs(`${parsedEnd.date.format('YYYY-MM-DD')}T${parsedEnd.time}`);
      if (startDT.isValid() && endDT.isValid()) {
        const diffMinutes = endDT.diff(startDT, 'minute');
        if (diffMinutes >= 0) {
          const hh = Math.floor(diffMinutes / 60).toString().padStart(2, '0');
          const mm = (diffMinutes % 60).toString().padStart(2, '0');
          initialEstimateTimes = `${hh}:${mm}`;
        }
      }
    } else if (typeof record?.estimate_times === 'string' && /^\d{1,3}:\d{2}$/.test(record.estimate_times)) {
      initialEstimateTimes = record.estimate_times;
    }
    setEstimateTimes(initialEstimateTimes);

    // ใน management-list-by-servicereq_id backend แปลง have_lunch เป็นชั่วโมงให้แล้ว
    // ส่วนถ้ามาจาก list (ถ้ามี) จะเป็นนาที
    const rawHaveLunch = record?.have_lunch;
    if (rawHaveLunch !== null && rawHaveLunch !== undefined && rawHaveLunch !== '' && Number(rawHaveLunch) > 0) {
      const hoursVal = isDetailApi ? Number(rawHaveLunch) : Number(rawHaveLunch) / 60;
      setHasBreakTime(true);
      setBreakTimeHours(String(hoursVal));
    } else {
      setHasBreakTime(false);
      setBreakTimeHours('');
    }
  };

  const handleDateSelect = (date: dayjs.Dayjs) => {
    if (activeCalendar === 'start') {
      setStartDate(formatToBuddhistDate(date));
      setStartDateObj(date);
      if (endDateObj && date.isAfter(endDateObj, 'day')) {
        setEndDate(formatToBuddhistDate(date));
        setEndDateObj(date);
      }
    } else if (activeCalendar === 'end') {
      setEndDate(formatToBuddhistDate(date));
      setEndDateObj(date);
    }
    setCalendarOpen(false);
  };

  const openCalendar = (type: 'start' | 'end') => {
    setActiveCalendar(type);
    setCalendarOpen(true);
  };

  // Position calendar popup relative to input
  useEffect(() => {
    if (!calendarOpen || !activeCalendar) return;

    const positionCalendar = () => {
      const calendarElement = calendarRef.current;
      const inputRef = activeCalendar === 'start' ? startDateRef : endDateRef;
      const inputElement = inputRef.current;

      if (calendarElement && inputElement) {
        const inputRect = inputElement.getBoundingClientRect();
        calendarElement.style.top = `${inputRect.bottom}px`;
        calendarElement.style.left = `${inputRect.left}px`;
        calendarElement.style.transform = 'none';
        calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
      }
    };

    setTimeout(positionCalendar, 10);
    window.addEventListener('resize', positionCalendar);
    window.addEventListener('scroll', positionCalendar, { capture: true });

    return () => {
      window.removeEventListener('resize', positionCalendar);
      window.removeEventListener('scroll', positionCalendar, { capture: true });
    };
  }, [calendarOpen, activeCalendar]);

  // Close calendar on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && calendarOpen) {
        setCalendarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [calendarOpen]);

  // Calculate work days when both dates are selected
  useEffect(() => {
    if (startDateObj && endDateObj) {
      if (startDateObj.isValid() && endDateObj.isValid()) {
        const days = endDateObj.diff(startDateObj, 'day') + 1;
        setWorkDays(days.toString());
      }
    } else {
      setWorkDays('');
    }
  }, [startDateObj, endDateObj]);

  // Calculate estimate_times (HH:mm) จาก เวลาเริ่ม/สิ้นสุด
  useEffect(() => {
    if (!estimateStartTime || !estimateEndTime || !startDateObj || !endDateObj) {
      setEstimateTimes('');
      return;
    }
    if (!startDateObj.isValid() || !endDateObj.isValid()) {
      setEstimateTimes('');
      return;
    }

    const isUnsetTimeRange =
      estimateStartTime === '00:00' &&
      (estimateEndTime === '23:59' || estimateEndTime === '00:00');
    if (isUnsetTimeRange) {
      setEstimateTimes('');
      return;
    }

    const isSameDay = startDateObj.isSame(endDateObj, 'day');
    const startDT = dayjs(`${startDateObj.format('YYYY-MM-DD')}T${estimateStartTime}`);
    const endDT = dayjs(`${endDateObj.format('YYYY-MM-DD')}T${estimateEndTime}`);

    if (!startDT.isValid() || !endDT.isValid()) {
      setEstimateTimes('');
      return;
    }

    if (isSameDay && endDT.isBefore(startDT)) {
      const temp = estimateStartTime;
      setEstimateStartTime(estimateEndTime);
      setEstimateEndTime(temp);
      return;
    }

    const diffMinutes = endDT.diff(startDT, 'minute');
    if (diffMinutes < 0) {
      setEstimateTimes('');
      return;
    }
    const hh = Math.floor(diffMinutes / 60).toString().padStart(2, '0');
    const mm = (diffMinutes % 60).toString().padStart(2, '0');
    setEstimateTimes(`${hh}:${mm}`);
  }, [estimateStartTime, estimateEndTime, startDateObj, endDateObj]);

  useEffect(() => {
    if (prevEstimateTimesRef.current && !estimateTimes && hasBreakTime) {
      setHasBreakTime(false);
      setBreakTimeHours('');
    }
    prevEstimateTimesRef.current = estimateTimes;
  }, [estimateTimes, hasBreakTime]);

  const estimateTimesDisplay = (() => {
    if (!estimateTimes) return '';
    const [hStr, mStr] = estimateTimes.split(':');
    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    if (Number.isNaN(h) || Number.isNaN(m)) return '';
    return `${h} ชม. ${m} นาที`;
  })();

  const workingHoursAfterBreakDisplay = (() => {
    if (!hasBreakTime) return '';
    if (!estimateTimes) return '';
    const [hStr, mStr] = estimateTimes.split(':');
    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    if (Number.isNaN(h) || Number.isNaN(m)) return '';
    const totalMinutes = h * 60 + m;

    const breakHoursNum = parseFloat(breakTimeHours);
    const breakMinutes = Number.isNaN(breakHoursNum) ? 0 : Math.round(breakHoursNum * 60);

    const netMinutes = Math.max(0, totalMinutes - breakMinutes);
    const netH = Math.floor(netMinutes / 60);
    const netM = netMinutes % 60;
    return `${netH} ชม. ${netM} นาที`;
  })();

  // API states
  const [assignTaskData, setAssignTaskData] = useState<RowData[]>([]);
  const [rawData, setRawData] = useState<any[]>([]); // เก็บ raw data จาก API สำหรับ print
  const [selectedPrintRecord, setSelectedPrintRecord] = useState<any>(null); // สำหรับ print modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedApprovePrintRecord, setSelectedApprovePrintRecord] = useState<any>(null); // สำหรับ approve print modal
  const [isApprovePrintModalOpen, setIsApprovePrintModalOpen] = useState(false);
  const [pendingRecord, setPendingRecord] = useState<RowData | null>(null);
  const [isPickAssignOpen, setIsPickAssignOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [searchParams, setSearchParams] = useState<any>({
    includes_list: 1,
    perPage: 10,
    page: 1,
    status: 3
  });
  const [currentUserRunningNo, setCurrentUserRunningNo] = useState<number | null>(null);
  const [isOpenCancel, setIsOpenCancel] = useState(false);
  const [isCancelSubmitLoading, setIsCancelSubmitLoading] = useState(false);
  const [cancelComment, setCancelComment] = useState('');
  const [selectedCancelRecord, setSelectedCancelRecord] = useState<{
    serviceReq_id: string;
    ticket_no: string;
    create_date: string;
    create_by_name: string;
    positions: string;
    department_name: string;
    user_phone: string;
  } | null>(null);

  const ensureServiceStatusMap = async () => {
    // already loaded
    if (Object.keys(serviceStatusTextByIdRef.current).length > 0) return;
    // in-flight
    if (serviceStatusLoadPromiseRef.current) return serviceStatusLoadPromiseRef.current;

    serviceStatusLoadPromiseRef.current = (async () => {
      try {
        const res = await callApi<any>(`${API_BASE_URL}/v1/select/pjServiceStatus`, 'POST', {
          search: '',
        });
        const data: ServiceStatusSelectRow[] =
          res?.status === 0 && Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res)
              ? res
              : [];
        const map: Record<number, string> = {};
        for (const row of data) {
          if (typeof row?.id === 'number') map[row.id] = String(row.text ?? '');
        }
        serviceStatusTextByIdRef.current = map;
      } catch (e) {
        console.error('Failed to load service statuses:', e);
      } finally {
        serviceStatusLoadPromiseRef.current = null;
      }
    })();

    return serviceStatusLoadPromiseRef.current;
  };

  const fetchCompaniesByLogin = async (search: string = '') => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/companysByLogin`,
        'POST',
        { length: '-1', search },
      );

      const list = Array.isArray(res) ? res : [];
      const mapped: SelectOption[] = list.map((item) => ({
        value: String(item.id),
        label: String(item.text ?? ''),
      }));
      setCompanyOptions(mapped);
      return mapped;
    } catch (error) {
      console.error('โหลดบริษัทล้มเหลว:', error);
      setCompanyOptions([]);
      return [];
    }
  };

  const fetchUnderTakerList = async (companyId?: string) => {
    try {
      const effectiveCompanyId = companyId || JSON.parse(localStorage.getItem('user') || '{}')?.company_id;
      if (!effectiveCompanyId) {
        setUndertakerOptions([]);
        return;
      }
      const response = await callApi<any[]>(
        `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${effectiveCompanyId}`,
        'GET',
      );
      const formattedOptions: UnderTakerOption[] = (response || []).map((u: any) => {
        let name = '';
        if (u.firstName_th && u.lastName_th) {
          name = `${u.firstName_th} ${u.lastName_th}`;
        } else if (u.personFullName) {
          name = u.personFullName;
        } else if (u.nickName) {
          name = u.nickName;
        } else if (u.username) {
          name = u.username;
        } else {
          name = u.user_id || '';
        }
        name = name.trim();
        const empCode = (u.empCode || u.personCode || u.user_code || '').toString().trim();
        const label = empCode && name && name !== empCode ? `${empCode} - ${name}` : (name || empCode);
        return {
          value: String(u.user_id || u.running_no),
          label: label,
          running_no: Number(u.running_no),
        };
      });
      setUndertakerOptions(formattedOptions);
    } catch (error) {
      console.error('โหลดผู้รับผิดชอบล้มเหลว:', error);
      setUndertakerOptions([]);
    }
  };

  // Function to fetch assign task data from API (for DataTableApi)
  const fetchData = useCallback(
    async ({
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: 'asc' | 'desc';
    }) => {
      setLoading(true);
      setError(null);

      try {
        await ensureServiceStatusMap();
        const orderField = sortColumn || 'running_no';
        // Force desc when sorting by running_no
        const sortDir = orderField === 'running_no' ? 'desc' : (sortDirection || 'desc');

        const queryParams = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: orderField,
          sort: sortDir,
          includes_list: '1',
        });

        // Add search params
        console.log('searchParams => searchParams : ', searchParams);
        if (searchParams.ticket_no) queryParams.append('search', searchParams.ticket_no);
        if (searchParams.status) queryParams.append('status', String(searchParams.status));
        if (searchParams.start_date) queryParams.append('start_date', searchParams.start_date);
        if (searchParams.end_date) queryParams.append('end_date', searchParams.end_date);
        if (searchParams.project_id) queryParams.append('project_id', searchParams.project_id);
        if (searchParams.project_status_id) queryParams.append('projectStatus_id', searchParams.project_status_id);
        // EquipID
        if (searchParams.equip_id) queryParams.append('EquipID', searchParams.equip_id);
        // bill_company_id
        if (searchParams.company_id) queryParams.append('bill_company_id', searchParams.company_id);
        // engineer
        if (searchParams.engineer_id) queryParams.append('engineer_id', searchParams.engineer_id);
        // foreman
        if (searchParams.foreman_id) queryParams.append('foreman', searchParams.foreman_id);
        if (searchParams.head_technician_id) queryParams.append('head_technician', searchParams.head_technician_id);
        // estimated_cost
        if (searchParams.estimated_cost) queryParams.append('estimated_cost', searchParams.estimated_cost);
        // actual_cost
        if (searchParams.actual_cost) queryParams.append('actual_cost', searchParams.actual_cost);
        // repair_type_id
        if (searchParams.repair_type_id) queryParams.append('repair_type_id', searchParams.repair_type_id);
        const url = `/v1/brc/management-list?${queryParams.toString()}`;
        const response = await callApi<AssignTaskResponse>(url, 'GET');

        // โหลดชื่อรายการปัญหา (เช่น สร้างใหม่, ซ่อมแซม/ปรับปรุง) เก็บแคชไว้ กรณี API ยังไม่ได้ส่ง repair_list_name มาให้
        const missingRepairTypeIds = new Set<string>();
        for (const rowItem of response.data || []) {
          for (const reqItem of rowItem?.serviceReqList || []) {
            const hasNamesFromApi =
              (typeof reqItem?.repair_list_name === 'string' && reqItem.repair_list_name.trim() !== '') ||
              (Array.isArray(reqItem?.repair_list) && reqItem.repair_list.length > 0);
            if (!hasNamesFromApi && reqItem?.repair_list_id) {
              const rTypeId = String(reqItem?.repair_type_id || rowItem?.repair_type_id || '').trim();
              if (rTypeId && !loadedRepairTypesRef.current.has(rTypeId.toUpperCase())) {
                missingRepairTypeIds.add(rTypeId);
              }
            }
          }
        }
        if (missingRepairTypeIds.size > 0) {
          await Promise.allSettled(
            Array.from(missingRepairTypeIds).map(async (rTypeId) => {
              try {
                const list = await callApi<any[]>(
                  `${API_BASE_URL}/v1/select/repairListByRepairType/${rTypeId}`,
                  'POST'
                );
                if (Array.isArray(list)) {
                  for (const opt of list) {
                    const idKey = String(opt?.id ?? opt?.value ?? '').trim().toUpperCase();
                    const label = String(opt?.text ?? opt?.repair_list_name ?? '').trim();
                    if (idKey && label) {
                      repairListNameByIdRef.current[idKey] = label;
                    }
                  }
                }
                loadedRepairTypesRef.current.add(rTypeId.toUpperCase());
              } catch (e) {
                console.error('Failed to load repair list options for type:', rTypeId, e);
              }
            })
          );
        }

        const resolveRepairListNames = (reqItem: any): string[] => {
          if (Array.isArray(reqItem?.repair_list) && reqItem.repair_list.length > 0) {
            const names = reqItem.repair_list
              .map((r: any) => String(r?.repair_list_name ?? r?.text ?? '').trim())
              .filter(Boolean);
            if (names.length > 0) return names;
          }
          if (typeof reqItem?.repair_list_name === 'string' && reqItem.repair_list_name.trim() !== '') {
            return reqItem.repair_list_name
              .split(',')
              .map((s: string) => s.trim())
              .filter(Boolean);
          }
          const rawIds = String(reqItem?.repair_list_id ?? '').trim();
          if (!rawIds) return [];
          return rawIds
            .split(',')
            .map((id: string) => repairListNameByIdRef.current[id.trim().toUpperCase()] || '')
            .filter(Boolean);
        };

        // เก็บ raw data สำหรับ print
        setRawData(response.data || []);
        setTotalCount(response.total || 0);

        // Transform API data to match table format
        const transformedData = response.data.map((item: any, index: number) => ({
          id: (page - 1) * pageSize + index + 1,
          serviceReq_id: item.serviceReq_id || '',
          serviceStatus_id: item.serviceStatus_id,
          ticket_no: item.ticket_no || '',
          jr_ticket_no: (item as any).jr_ticket_no || '',
          service_items: item.serviceReqList?.length || 1,
          create_date: item.create_date || '',
          service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
          problem: (
            <div className="text-start">
              {item.serviceReqList && item.serviceReqList.length > 0 ? (
                <>
                  {item.serviceReqList.map((reqItem: any, idx: number) => {
                    const repairListNames = resolveRepairListNames(reqItem);
                    return (
                      <div key={idx}>
                        <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {reqItem.EquipID || ''} | {reqItem.EquipDescription || ''} {reqItem.fileData && reqItem.fileData.length > 0 && <span><FaPaperclip /></span>}
                        </span>
                        <div className="text-gray-700">โครงการ : {item.project_name || 'ไม่ระบุโครงการ'}</div>
                        {repairListNames.length > 0 && (
                          <ul className="list-disc pl-5 mt-0.5 text-sm text-gray-700 whitespace-normal break-words">
                            {repairListNames.map((name, i) => (
                              <li key={i}>{name}</li>
                            ))}
                          </ul>
                        )}
                        {/* รายละเอียดปัญหา แบบ tooltip + line-clamp-3 */}
                        {reqItem.problem_detail ? (
                          <Tooltip
                            side="top"
                            content={
                              <div className="text-sm">{reqItem.problem_detail}</div>
                            }
                          >
                            <p
                              className="line-clamp-3 max-w-sm cursor-help overflow-hidden text-start text-sm font-bold text-blue-800"
                              style={{ wordBreak: 'break-word' }}
                            >
                              {reqItem.problem_detail}
                            </p>
                          </Tooltip>
                        ) : (
                          <p className="text-sm text-gray-400">-</p>
                        )}
                        {/* คั่นระหว่างรายการ */}
                        {idx < item.serviceReqList.length - 1 && (
                          <hr className="my-2 border-t border-gray-200" />
                        )}
                      </div>
                    );
                  })}
                </>
              ) : (
                <div className="text-gray-500"></div>
              )}
            </div>
          ),
          status:
            serviceStatusTextByIdRef.current?.[Number(item.serviceStatus_id)] ??
            item?.serviceStatus_name ??
            item?.status ??
            '',
          engineer: item.engineer_name || '',
          // ใช้ engineer (running_no) จาก API เป็นตัวอ้างอิงหลัก ถ้าไม่มีให้ลอง engineer_id
          engineer_id: (typeof item.engineer !== 'undefined' && item.engineer !== null)
            ? Number(item.engineer)
            : (typeof item.engineer_id !== 'undefined' && item.engineer_id !== null
              ? Number(item.engineer_id)
              : null),
          boq_status: item.boq_status || null,
          // Keep raw data for modal
          create_by_name: item.create_by_name || '',
          positions: item.positions || '',
          department_name: item.department_name || '',
          user_phone: item.user_phone || '',
          serviceReqList: item.serviceReqList || [],
          // เก็บ raw data สำหรับ print
          ...item, // spread raw data เพื่อให้มีข้อมูลครบ
        }));

        setAssignTaskData(transformedData);
      } catch (err: any) {
        console.error('Error fetching assign task data:', err);
        setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
        setAssignTaskData([]);
      } finally {
        setLoading(false);
      }
    },
    [refetchTrigger, searchParams]
  );

  // Function to handle search with new parameters
  const handleSearch = (newParams: Partial<SearchParams>) => {
    // Check if this is a reset (has default reset params and no search filters)
    const isReset = newParams.includes_list === 1 &&
      newParams.perPage === 10 &&
      newParams.page === 1 &&
      newParams.status === 3 &&
      (newParams.ticket_no === undefined || newParams.ticket_no === '') &&
      (newParams.project_id === undefined || newParams.project_id === '') &&
      (newParams.start_date === undefined || newParams.start_date === '') &&
      (newParams.end_date === undefined || newParams.end_date === '');
    console.log('handleSearch => newParams : ', newParams);
    console.log('handleSearch => ...searchParams : ', searchParams);
    let updatedParams: any;
    if (isReset) {
      updatedParams = {
        includes_list: 1,
        perPage: 10,
        page: 1,
        status: 3
      };
    } else {
      // For normal search, merge with existing params
      updatedParams = { ...searchParams, ...newParams, page: 1 };

      // Remove keys that are null or undefined to clear them from searchParams
      Object.keys(updatedParams).forEach((key: string) => {
        if (updatedParams[key] === null || updatedParams[key] === undefined) {
          delete updatedParams[key];
        }
      });

      // If status is explicitly set to undefined, remove it from params
      if (newParams.status === undefined) {
        const { status, ...paramsWithoutStatus } = updatedParams;
        updatedParams = paramsWithoutStatus;
      }
    }

    setSearchParams(updatedParams);
    // Trigger refetch for DataTableApi
    setRefetchTrigger((prev) => prev + 1);
  };

  // Handler for print
  const handlePrint = (id: string | number) => {
    // หา record จาก raw data ก่อน (ข้อมูลจาก API โดยตรง)
    let found = rawData.find((item: any) => item.serviceReq_id === id);

    // ถ้าไม่เจอใน raw data ลองหาใน transformed data (ซึ่งมี raw data spread ไว้แล้ว)
    if (!found) {
      const foundTransformed = assignTaskData.find((item) => item.serviceReq_id === id);
      if (!foundTransformed) {
        console.warn('Record not found for print:', id);
        return;
      }
      found = foundTransformed as any;
    }

    console.log('found', found);

    const hasAssign =
      Array.isArray((found as any).serviceReqAssignData) &&
      (found as any).serviceReqAssignData.length > 0;

    console.log('hasAssign', hasAssign);
    if (hasAssign) {
      // เปิด modal ให้เลือกรายการ ticket_no_assign ก่อน
      setPendingRecord(found);
      setIsPickAssignOpen(true);
    } else {
      // ทำงานเดิม ใช้ ticket_no
      setSelectedPrintRecord(found || null);
      setIsPrintModalOpen(true);
    }
  };

  // Handler for approve print
  const handleApprovePrint = (id: string | number) => {
    // หา record จาก raw data ก่อน (ข้อมูลจาก API โดยตรง)
    let found = rawData.find((item: any) => item.serviceReq_id === id);

    // ถ้าไม่เจอใน raw data ลองหาใน transformed data (ซึ่งมี raw data spread ไว้แล้ว)
    if (!found) {
      const foundTransformed = assignTaskData.find((item) => item.serviceReq_id === id);
      if (!foundTransformed) {
        console.warn('Record not found for approve print:', id);
        return;
      }
      found = foundTransformed as any;
    }

    // เปิด approve print modal
    setSelectedApprovePrintRecord(found || null);
    setIsApprovePrintModalOpen(true);
  };

  const onView = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/project-assign/form/view');
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  // Handler for accepting task by engineer
  const handleAcceptTask = (id: string | number) => {
    const task = assignTaskData.find((item: any) => item.id === id);
    if (task) {
      setSelectedTask(task);
      setModalMode('assign');
      setIsBoq(0);
      setSelectedTechnician(null);
      setSelectedUndertaker(null);
      setPendingSelectRunningNo(null);
      setSelectedForeman(null);
      setSelectedHeadTechnician(null);
      setStartDate('');
      setEndDate('');
      setStartDateObj(null);
      setEndDateObj(null);
      setWorkDays('');
      setEstimateStartTime('');
      setEstimateEndTime('');
      setEstimateTimes('');
      setHasBreakTime(false);
      setBreakTimeHours('');
      setCalendarOpen(false);
      setActiveCalendar(null);
      isModalInitRef.current = true;
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      const defaultCompanyId = String((task as any)?.bill_company_id ?? userData?.company_id ?? '');
      if (defaultCompanyId) setSelectedCompany({ value: defaultCompanyId, label: defaultCompanyId });
      else setSelectedCompany(null);
      setIsModalOpen(true);
    }
  };

  const handleOpenEditAssigned = (row: RowData) => {
    if (!row?.serviceReq_id) return;
    setSelectedTask(row);
    setModalMode('edit');
    setIsBoq(Number((row as any).is_boq ?? 0));
    setSelectedTechnician(null);
    isModalInitRef.current = true;

    // โหลดข้อมูลประมาณการระยะเวลาทำงาน (ถ้ามี) จากข้อมูลแถวในตารางก่อนทันที
    applyEstimateFieldsFromRecord(row, false);
    setCalendarOpen(false);
    setActiveCalendar(null);

    // ตั้งค่าวิศวกรที่มอบหมายไว้เดิมแสดงทันที (ไม่ต้องรอ match จาก undertakerOptions ที่โหลดแบบ async
    // เพราะบางกรณีคนที่มอบหมายไว้เดิมอาจไม่อยู่ใน list ที่ดึงมาจาก /v1/users/user-in-company-and-parent)
    const engineerId = typeof (row as any).engineer_id === 'number' ? (row as any).engineer_id : null;
    const engineerName = (row as any).engineer_name;
    setSelectedUndertaker(
      engineerId !== null
        ? { value: String(engineerId), label: engineerName || String(engineerId), running_no: engineerId }
        : null
    );
    setPendingSelectRunningNo(engineerId);
    const foremanId = (row as any).foreman;
    const foremanName = (row as any).foreman_name;
    setSelectedForeman(
      foremanId !== null && foremanId !== undefined && foremanId !== ''
        ? { value: String(foremanId), label: foremanName || String(foremanId) }
        : null
    );
    const headTechnicianId = (row as any).head_technician;
    const headTechnicianName = (row as any).head_technician_name;
    setSelectedHeadTechnician(
      headTechnicianId !== null && headTechnicianId !== undefined && headTechnicianId !== ''
        ? { value: String(headTechnicianId), label: headTechnicianName || String(headTechnicianId) }
        : null
    );
    if (headTechnicianId !== null && headTechnicianId !== undefined && headTechnicianId !== '') {
      setSelectedTechnician({
        value: String(headTechnicianId),
        label: headTechnicianName || String(headTechnicianId),
        running_no: Number(headTechnicianId),
      });
    } else {
      setSelectedTechnician(null);
    }
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    const defaultCompanyId = String((row as any)?.bill_company_id ?? userData?.company_id ?? '');
    if (defaultCompanyId) setSelectedCompany({ value: defaultCompanyId, label: defaultCompanyId });
    else setSelectedCompany(null);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (!isModalOpen) return;
    if (companyOptions.length === 0) fetchCompaniesByLogin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModalOpen]);

  // เมื่อเปิด popup แก้ไขมอบหมายงาน ให้ดึงรายละเอียดล่าสุดจาก management-list-by-servicereq_id
  // เพื่อให้ได้ estimate_start_date, estimate_end_date, estimate_days, estimate_times และ have_lunch ครบถ้วน
  useEffect(() => {
    if (!isModalOpen || modalMode !== 'edit' || !selectedTask?.serviceReq_id) return;
    let cancelled = false;
    (async () => {
      try {
        const detail = await callApi<any>(
          `/v1/brc/management-list-by-servicereq_id/${selectedTask.serviceReq_id}`,
          'GET'
        );
        if (cancelled || !detail) return;
        applyEstimateFieldsFromRecord(detail, true);
      } catch (err) {
        console.error('Failed to fetch assignment detail for edit modal:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModalOpen, modalMode, selectedTask?.serviceReq_id]);

  useEffect(() => {
    if (!isModalOpen) return;
    // หากมี default company เป็น id เปล่า ๆ จากด้านบน ให้พยายาม map เป็น label จาก options
    (async () => {
      const list = companyOptions.length > 0 ? companyOptions : await fetchCompaniesByLogin();
      if (!selectedCompany?.value) return;
      const found = list.find((c) => String(c.value) === String(selectedCompany.value));
      if (found && found.label !== selectedCompany.label) {
        setSelectedCompany(found);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModalOpen, companyOptions.length]);

  useEffect(() => {
    if (!isModalOpen) return;
    // รอบแรกที่เปิด modal (มอบหมาย/แก้ไข) ค่าที่ preselect ไว้แล้วจาก handleAcceptTask/handleOpenEditAssigned
    // ไม่ต้องเคลียร์ทิ้ง แค่โหลด undertakerOptions ของบริษัทนั้นมาเตรียมไว้เฉยๆ
    if (isModalInitRef.current) {
      isModalInitRef.current = false;
      if (selectedCompany?.value) {
        fetchUnderTakerList(selectedCompany.value);
      } else {
        setUndertakerOptions([]);
      }
      return;
    }
    // เปลี่ยนบริษัท (โดยผู้ใช้) -> โหลดรายชื่อผู้รับผิดชอบใหม่ และเคลียร์ผู้รับผิดชอบที่เลือกอยู่
    if (!selectedCompany?.value) {
      setUndertakerOptions([]);
      setSelectedUndertaker(null);
      setSelectedForeman(null);
      setSelectedHeadTechnician(null);
      setSelectedTechnician(null);
      return;
    }
    setSelectedUndertaker(null);
    setPendingSelectRunningNo(null);
    setSelectedForeman(null);
    setSelectedHeadTechnician(null);
    setSelectedTechnician(null);
    fetchUnderTakerList(selectedCompany.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModalOpen, selectedCompany?.value]);

  useEffect(() => {
    if (!isModalOpen) return;
    if (!pendingSelectRunningNo) return;
    if (undertakerOptions.length === 0) return;
    if (selectedUndertaker) return;
    const found = undertakerOptions.find((o) => Number(o.running_no) === Number(pendingSelectRunningNo));
    if (found) setSelectedUndertaker(found);
  }, [isModalOpen, pendingSelectRunningNo, undertakerOptions, selectedUndertaker]);

  useEffect(() => {
    if (!isModalOpen || undertakerOptions.length === 0) return;
    if (selectedTechnician) {
      const found = undertakerOptions.find(
        (opt) =>
          String(opt.running_no) === String(selectedTechnician.running_no) ||
          String(opt.value) === String(selectedTechnician.value)
      );
      if (found && found.label !== selectedTechnician.label) {
        setSelectedTechnician(found);
      }
    }
  }, [isModalOpen, undertakerOptions, selectedTechnician]);

  // Handler for confirming task acceptance
  const handleConfirmAccept = async () => {
    if (selectedTask) {
      setIsAcceptingTask(true);
      try {
        // Call API to assign engineer to this task
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        const picked = selectedUndertaker;
        const companyPicked = selectedCompany;
        if (!companyPicked?.value) {
          setIsAcceptingTask(false);
          alert('กรุณาเลือกบริษัท');
          return;
        }
        if (!picked?.running_no) {
          setIsAcceptingTask(false);
          alert('กรุณาเลือกผู้รับผิดชอบ');
          return;
        }
        const requestData: Record<string, any> = {
          engineer: picked.running_no, // รหัสคนมอบหมายงานจาก dropdown
          part_id: userData.part_id || '', // สังกัดฝ่ายจาก localStorage
          serviceReq_id: selectedTask.serviceReq_id,
          ticket_no: selectedTask.ticket_no,
          bill_company_id: companyPicked.value,
          is_boq: isBoq,
        };
        if (isBoq === 1) {
          if (!startDateObj || !endDateObj) {
            setIsAcceptingTask(false);
            alert('กรุณาระบุเริ่มวันที่และสิ้นสุดวันที่');
            return;
          }

          if (selectedForeman?.value) {
            requestData.foreman = selectedForeman.value;
          }
          if (selectedTechnician) {
            const techId = selectedTechnician.running_no || selectedTechnician.value;
            requestData.technicians = [techId];
            requestData.head_technician = techId;
          }

          const formattedEstStart = startDateObj
            ? (estimateStartTime
                ? `${startDateObj.format('YYYY-MM-DD')} ${estimateStartTime}`
                : startDateObj.format('YYYY-MM-DD'))
            : '';
          const formattedEstEnd = endDateObj
            ? (estimateEndTime
                ? `${endDateObj.format('YYYY-MM-DD')} ${estimateEndTime}`
                : endDateObj.format('YYYY-MM-DD'))
            : '';

          requestData.estimate_start_date = formattedEstStart;
          requestData.estimate_end_date = formattedEstEnd;
          requestData.estimate_days = workDays;
          requestData.estimate_times = estimateTimes || '';

          if (estimateTimes) {
            const [estHStr, estMStr] = estimateTimes.split(':');
            const estH = parseInt(estHStr, 10);
            const estM = parseInt(estMStr, 10);
            if (!Number.isNaN(estH) && !Number.isNaN(estM)) {
              const totalMinutes = estH * 60 + estM;
              const breakHours = hasBreakTime ? parseFloat(breakTimeHours) || 0 : 0;
              const breakMinutes = Math.round(breakHours * 60);
              const workMinutes = Math.max(0, totalMinutes - breakMinutes);
              requestData.have_lunch = breakMinutes;
              requestData.work_time_total = workMinutes;
            }
          } else {
            requestData.have_lunch = 0;
            requestData.work_time_total = null;
          }
        } else {
          if (selectedForeman?.value) {
            requestData.foreman = selectedForeman.value;
          }
          if (selectedHeadTechnician?.value) {
            requestData.head_technician = selectedHeadTechnician.value;
          }
        }

        const response = await callApi('/v1/brc/assign-task-engineer', 'POST', requestData);

        // Check if response is successful (response can be truthy object/array even if empty)
        if (response !== null && response !== undefined) {
          // Close modal
          setIsModalOpen(false);
          setSelectedTask(null);
          setSelectedUndertaker(null);
          setPendingSelectRunningNo(null);
          setSelectedCompany(null);
          setSelectedForeman(null);
          setSelectedHeadTechnician(null);
          setIsBoq(0);
          setSelectedTechnician(null);
          setStartDate('');
          setEndDate('');
          setStartDateObj(null);
          setEndDateObj(null);
          setWorkDays('');
          setEstimateStartTime('');
          setEstimateEndTime('');
          setEstimateTimes('');
          setHasBreakTime(false);
          setBreakTimeHours('');
          setCalendarOpen(false);
          setActiveCalendar(null);
          setModalMode('assign');
          // บันทึกเสร็จอยู่หน้าเดิม แล้วรีเฟรชตาราง
          setRefetchTrigger((prev) => prev + 1);
        }
      } catch (error: any) {
        console.error('Error assigning engineer:', error);
        // Show error message
        alert('เกิดข้อผิดพลาดในการมอบหมายงาน กรุณาลองใหม่อีกครั้ง');
      } finally {
        setIsAcceptingTask(false);
      }
    }
  };

  // Handler for canceling modal
  const handleCancelModal = () => {
    setIsModalOpen(false);
    setSelectedTask(null);
    setModalMode('assign');
    setSelectedUndertaker(null);
    setPendingSelectRunningNo(null);
    setSelectedCompany(null);
    setSelectedForeman(null);
    setSelectedHeadTechnician(null);
    setIsBoq(0);
    setSelectedTechnician(null);
    setStartDate('');
    setEndDate('');
    setStartDateObj(null);
    setEndDateObj(null);
    setWorkDays('');
    setEstimateStartTime('');
    setEstimateEndTime('');
    setEstimateTimes('');
    setHasBreakTime(false);
    setBreakTimeHours('');
    setCalendarOpen(false);
    setActiveCalendar(null);
  };

  const handleCancel = (id: string | number) => {
    const record = assignTaskData.find((item: any) => item.serviceReq_id === id);
    if (record) {
      setSelectedCancelRecord({
        serviceReq_id: (record as any).serviceReq_id,
        ticket_no: (record as any).ticket_no ?? '',
        create_date: (record as any).create_date ?? '',
        create_by_name: (record as any).create_by_name ?? '',
        positions: (record as any).positions ?? '',
        department_name: (record as any).department_name ?? '',
        user_phone: (record as any).user_phone ?? '',
      });
    }
    setIsOpenCancel(true);
  };

  const handleCloseCancelModal = () => {
    setIsOpenCancel(false);
    setCancelComment('');
    setSelectedCancelRecord(null);
  };

  const handleCancelSubmit = async () => {
    if (!selectedCancelRecord || !cancelComment.trim()) {
      alert('กรุณาระบุเหตุผลที่ต้องการยกเลิก');
      return;
    }
    setIsCancelSubmitLoading(true);
    try {
      const cancelData = {
        serviceReq_id: selectedCancelRecord.serviceReq_id,
        ticket_no: selectedCancelRecord.ticket_no,
        cancel_reason: cancelComment.trim(),
      };
      await callApi('/v1/brc/management-cancel', 'POST', cancelData);
      Swal.fire('สำเร็จ', 'ยกเลิกใบแจ้งซ่อมเรียบร้อยแล้ว', 'success');
      handleCloseCancelModal();
      setRefetchTrigger((prev) => prev + 1);
    } catch (err: any) {
      console.error('Error canceling:', err);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถยกเลิกได้', 'error');
    } finally {
      setIsCancelSubmitLoading(false);
    }
  };

  // Load current user running_no from localStorage
  useEffect(() => {
    try {
      const userDataRaw = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
      if (!userDataRaw) return;
      const userData = JSON.parse(userDataRaw || '{}');
      if (userData && typeof userData.running_no !== 'undefined' && userData.running_no !== null) {
        setCurrentUserRunningNo(Number(userData.running_no));
      }
    } catch (e) {
      console.error('Failed to parse user from localStorage', e);
    }
  }, []);


  return (
    <div className="p-4">
      <ConstructPrintModal
        key={
          (selectedPrintRecord as any)?.ticket_no_assign ||
          (selectedPrintRecord as any)?.ticket_no ||
          "no-ticket"
        }
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={{
          section1: {
            source: 'repair_construction', // ระบุว่ามาจาก repair_construction เพื่อ map ข้อมูลให้ถูกต้อง
            type: (selectedPrintRecord as any)?.ticket_no_assign ? 2 : 1,
            id: selectedPrintRecord?.serviceReq_id,
            create_date: selectedPrintRecord?.create_date
              ? selectedPrintRecord.create_date.split(" ")[0]
              : "-",
            create_time: selectedPrintRecord?.create_date
              ? selectedPrintRecord.create_date.split(" ")[1] || "-"
              : "-",
            username: selectedPrintRecord?.create_by_name || selectedPrintRecord?.action_name || "-",
            user_code: selectedPrintRecord?.empCode || "-",
            position: selectedPrintRecord?.positions || "-",
            part_name: selectedPrintRecord?.part_name || "-",
            department: selectedPrintRecord?.department_name || "-",
            phone: selectedPrintRecord?.user_phone || "-",
            ticket_no: (selectedPrintRecord as any)?.ticket_no_assign
              ? (selectedPrintRecord as any).ticket_no_assign
              : (selectedPrintRecord as any)?.ticket_no || "-",
            ticket_no_assign: (selectedPrintRecord as any)?.ticket_no_assign || "-",
            ticket_no_assign_origin:
              (selectedPrintRecord as any)?.ticket_no_assign || null,
            ticket_no_assign_alt:
              (selectedPrintRecord as any)?.ticket_no_assign || undefined,
            assigned_date:
              (selectedPrintRecord as any)?.assigned_date ||
              selectedPrintRecord?.assigned_date ||
              "-",
            estimate_date:
              (selectedPrintRecord as any)?.estimate_date ||
              selectedPrintRecord?.estimate_date ||
              "-",
            status: selectedPrintRecord?.status || "-",
            serviceReq_assignList: Array.isArray(
              (selectedPrintRecord as any)?.serviceReq_assignList
            )
              ? (selectedPrintRecord as any).serviceReq_assignList.map((item: any) => ({
                ...item,
                xVehicleID_c: item.EquipID || item.xVehicleID_c || "",
              }))
              : Array.isArray(selectedPrintRecord?.serviceReqList)
                ? selectedPrintRecord.serviceReqList.map((item: any) => ({
                  ...item,
                  xVehicleID_c: item.EquipID || item.xVehicleID_c || "",
                }))
                : [],
            diagnosis:
              (selectedPrintRecord as any)?.diagnosis ??
              selectedPrintRecord?.diagnosis ??
              "-",
            carry_out_repairs:
              (selectedPrintRecord as any)?.carry_out_repairs ??
              selectedPrintRecord?.carry_out_repairs ??
              "-",
            serviceReq_date: selectedPrintRecord?.serviceReq_date || selectedPrintRecord?.create_date || "-",
            staff_list: Array.isArray((selectedPrintRecord as any)?.staff_list)
              ? (selectedPrintRecord as any).staff_list.map(
                (staff: any) => `${staff.firstName_th} ${staff.lastName_th}`
              )
              : [],
            problem_detail: selectedPrintRecord?.serviceReqList?.[0]?.problem_detail || "-",
          },
          section2: rawData.map((item: any) => ({
            ...item,
            // Map empCode ไปที่ user_part_code สำหรับรหัสพนักงาน
            user_part_code: item.empCode || item.user_part_code || "",
            // Map serviceReqList ให้ EquipID ไปที่ xVehicleID_c
            serviceReqList: Array.isArray(item.serviceReqList)
              ? item.serviceReqList.map((reqItem: any) => ({
                ...reqItem,
                xVehicleID_c: reqItem.EquipID || reqItem.xVehicleID_c || "",
              }))
              : item.serviceReqList,
          })),
        }}
      />

      <ConstructPrintModalApprove
        key={
          (selectedApprovePrintRecord as any)?.ticket_no_assign ||
          (selectedApprovePrintRecord as any)?.ticket_no ||
          "no-ticket-approve"
        }
        isOpen={isApprovePrintModalOpen}
        onClose={() => setIsApprovePrintModalOpen(false)}
        data={{
          section1: {
            source: 'repair_construction',
            type: (selectedApprovePrintRecord as any)?.ticket_no_assign ? 2 : 1,
            id: selectedApprovePrintRecord?.serviceReq_id,
            create_date: selectedApprovePrintRecord?.create_date
              ? selectedApprovePrintRecord.create_date.split(" ")[0]
              : "-",
            create_time: selectedApprovePrintRecord?.create_date
              ? selectedApprovePrintRecord.create_date.split(" ")[1] || "-"
              : "-",
            username: selectedApprovePrintRecord?.create_by_name || selectedApprovePrintRecord?.action_name || "-",
            user_code: selectedApprovePrintRecord?.empCode || "-",
            position: selectedApprovePrintRecord?.positions || "-",
            part_name: selectedApprovePrintRecord?.part_name || "-",
            department: selectedApprovePrintRecord?.department_name || "-",
            phone: selectedApprovePrintRecord?.user_phone || "-",
            ticket_no: (selectedApprovePrintRecord as any)?.ticket_no_assign
              ? (selectedApprovePrintRecord as any).ticket_no_assign
              : (selectedApprovePrintRecord as any)?.ticket_no || "-",
            ticket_no_assign: (selectedApprovePrintRecord as any)?.ticket_no_assign || "-",
            logoUrl: "/images/logo/logo.png",
            problem_detail: selectedApprovePrintRecord?.serviceReqList?.[0]?.problem_detail || "-",
          },
        }}
      />

      <PageBreadCrumb
        pageTitle="มอบหมายงานวิศวกร"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'มอบหมายงานวิศวกร']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm onSearch={handleSearch} />
        {/* Search and Filter */}

        <div className="mt-3">
          <DataTable
            key={`datatable-${refetchTrigger}`}
            className="w-full text-sm"
            id={`project-assign-table-${refetchTrigger}`}
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true, sortField: 'running_no' },
              {
                id: 'ticket_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => (
                  <div className="flex flex-col gap-1">
                    {row.serviceReq_id ? (
                      <a
                        href={`/project-assign/view/step4/${row.serviceReq_id}?mode=view&type=undefined&no=`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#0d6efd', textDecoration: 'underline' }}
                      >
                        {value}
                      </a>
                    ) : (
                      <span>{value ?? '-'}</span>
                    )}
                    {row.jr_ticket_no && (
                      <span className="inline-flex w-fit items-center rounded bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200 dark:bg-blue-900/30 dark:text-blue-300">
                        แจ้งซ่อม: {row.jr_ticket_no}
                      </span>
                    )}
                  </div>
                ),
              },
              {
                id: 'create_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p style={{ marginTop: 0 }}>{value && `${value} น.`}</p>,
              },
              {
                id: 'service_contact',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                nowrap: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'problem',
                label: 'ปัญหาที่แจ้งซ่อม',
                align: 'center',
                sortable: true,
                renderCell: (value) => <div className="text-blue-800">{value}</div>,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value, row: RowData) => {
                  const statusApproveRaw =
                    (row as any).status_approve ??
                    (row as any).approve_status ??
                    (row as any).statusApprove ??
                    (row as any).approveStatus ??
                    null;
                  const statusApprove = Number(statusApproveRaw ?? 0);

                  const isNoBoq = Number((row as any).is_boq ?? 0) === 1;

                  const approveByName = isNoBoq
                    ? (row as any).approve_by_name_step3 || ''
                    : statusApprove === 1
                      ? (row as any).approve_by_name_step5
                      : statusApprove === 2
                        ? (row as any).approve_by_name_step6
                        : (row as any).approve_by_name_step5 || (row as any).approve_by_name_step6 || '';

                  const approveDateRaw = isNoBoq
                    ? (row as any).approve_date_step3 || ''
                    : statusApprove === 1
                      ? (row as any).approve_date_step5
                      : statusApprove === 2
                        ? (row as any).approve_date_step6
                        : (row as any).approve_date_step5 || (row as any).approve_date_step6 || '';

                  const approveDateStr = String(approveDateRaw || '').trim();
                  const normalizedApproveDate =
                    approveDateStr && !approveDateStr.startsWith('1900-01-01')
                      ? /^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}/.test(approveDateStr)
                        ? approveDateStr.replace(' ', 'T')
                        : approveDateStr
                      : '';

                  const approveDateTime = normalizedApproveDate ? formatDateTimeThai(normalizedApproveDate) : '';
                  const approveDate = approveDateTime ? approveDateTime.split(' ')[0] : '';

                  return (
                    <div className="flex items-center justify-center flex-col max-w-[280px] mx-auto text-center">
                      <StatusServiceBadge status={value as string} />
                      {row?.status === 'รอวิศวกรบันทึก BOQ' && row?.reCheck_remark && (
                        <span className="text-xs text-red-500 whitespace-nowrap">
                          {row.reCheck_remark}
                        </span>
                      )}

                      {row?.serviceStatus_id === 9 && (
                        <div className="mt-1 text-[11px] leading-tight text-gray-700">
                          <div className="whitespace-nowrap">by {approveByName || '-'}</div>
                          <div className="whitespace-nowrap">วันที่อนุมัติ {approveDate || '-'}</div>
                        </div>
                      )}
                    </div>
                  );
                },
              },
              {
                id: 'engineer_name',
                label: 'วิศวกร',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row) => {
                  // Case 1: No engineer assigned - show accept button (but not if status is 'ยกเลิก')
                  if ((!value || value === '') && row.status !== 'ยกเลิก') {
                    return (
                      <button
                        onClick={() => handleAcceptTask(row.id)}
                        className="px-4 py-2 bg-green-500 text-white text-sm rounded-md hover:bg-green-600 transition-colors duration-200 flex items-center gap-2"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        มอบหมายงาน
                      </button>
                    );
                  }

                  // Case 2: Engineer assigned - ชื่อวิศวกรคลิกไปแก้ไขได้
                  // ยกเว้น projectStatus_id = 4 ให้แสดงเป็นสีเทาและคลิกแก้ไขไม่ได้
                  const isProjectStatusLocked = Number((row as any).projectStatus_id) === 4;
                  if (isProjectStatusLocked) {
                    return (
                      <span
                        className="text-gray-600"
                        dangerouslySetInnerHTML={{ __html: String(value) }}
                      />
                    );
                  }

                  return row.serviceReq_id ? (
                    <button
                      type="button"
                      onClick={() => handleOpenEditAssigned(row)}
                      className="text-blue-600 hover:underline text-left"
                    >
                      <span dangerouslySetInnerHTML={{ __html: String(value) }} />
                    </button>
                  ) : (
                    <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                  );
                },
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) =>
                  row.status === 'รอตรวจสอบ BOQ' ? (
                    <TableActions
                      id={String(row.serviceReq_id)}
                      viewHref="/project-assign/view/step4"
                      onPrint={(id) => handlePrint(id)}
                    />
                  ) : (
                    (() => {
                      const isEngineerAssigned = !!row.engineer && row.engineer !== '' && row.status !== 'อนุมัติ';
                      const isCurrentUserEngineer =
                        currentUserRunningNo !== null &&
                        row.engineer_id !== null &&
                        Number(row.engineer_id) === Number(currentUserRunningNo);

                      const canShowAccept = isEngineerAssigned && isCurrentUserEngineer;
                      const isCanShowAccept =
                        row.status === 'รอวิศวกรบันทึก BOQ'
                          ? undefined
                          : row.serviceStatus_id === 3
                            ? canShowAccept
                            : undefined;
                      const isApproved = row.status === 'อนุมัติ';

                      return (
                        <div className="flex items-center justify-center gap-2">
                          <TableActions
                            id={String(row.serviceReq_id)}
                            viewHref="/project-assign/view/step4"
                            onPrint={(id) => handlePrint(id)}
                            acceptHref={isCanShowAccept ? '/project-assign/form/step4' : undefined}
                            onCancel={row.status === 'มอบหมายงาน' || row.status === 'รอมอบหมายงาน' ? (id) => handleCancel(id) : undefined}
                          />
                          {/* {isApproved && ( */}
                          <Tooltip content="พิมพ์ใบบันทึกการมอบหมายงาน">
                            <button
                              onClick={() => handleApprovePrint(row.serviceReq_id)}
                              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700 relative"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="h-5 w-5 absolute -right-1 -top-1 z-20"
                              >
                                <circle
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  fill="black"
                                  stroke="none"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={3}
                                  stroke="white"
                                  fill="none"
                                  d="M9 12l2 2 4-4"
                                />
                              </svg>
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="h-5 w-5 relative z-10"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z"
                                />
                              </svg>
                            </button>
                          </Tooltip>
                          {/* )} */}
                        </div>
                      );
                    })()
                  ),
              },
            ]}
            data={assignTaskData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="running_no"
            defaultSortDirection="desc"
            stateSave={false}
            stateDuration={0}
          />
        </div>
      </div>

      {/* Confirmation Modal */}
      {isModalOpen && selectedTask && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-3xl w-full flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold text-green-600 dark:text-green-400">
                {modalMode === 'edit' ? 'แก้ไขมอบหมายงาน' : 'มอบหมายงาน'}
              </h2>
              <button
                type="button"
                onClick={handleCancelModal}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-2xl font-light leading-none"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-sm">
              <p className="text-center text-orange-600 dark:text-orange-400 font-medium text-base">
                {modalMode === 'edit'
                  ? 'ท่านต้องการแก้ไขรายการมอบหมายงานนี้หรือไม่?'
                  : 'ท่านต้องการยืนยันการมอบหมายงานนี้หรือไม่?'}
              </p>

              {/* ข้อมูลใบแจ้งซ่อม */}
              <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                  <div>
                    <span className="font-semibold text-gray-700 dark:text-gray-300">เลขที่แจ้งซ่อม : </span>
                    <span className="text-gray-900 dark:text-gray-100">{selectedTask.ticket_no ?? '-'}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-gray-700 dark:text-gray-300">วันที่แจ้ง : </span>
                    <span className="text-gray-900 dark:text-gray-100">{selectedTask.create_date ?? '-'}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">รายละเอียดโครงการ : </span>
                    <span className="text-gray-900 dark:text-gray-100">{selectedTask.problem_detail ?? '-'}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">เลขที่อุปกรณ์ : </span>
                    <span className="text-gray-900 dark:text-gray-100">
                      {selectedTask.serviceReqList && selectedTask.serviceReqList.length > 0
                        ? `${selectedTask.serviceReqList[0].EquipID || ''} | ${selectedTask.serviceReqList[0].EquipDescription || ''}`
                        : '-'
                      }
                    </span>
                  </div>
                </div>
              </div>

              {/* ฟอร์มมอบหมายงาน */}
              <div className="space-y-4 pt-1">
                {/* Row 1: บริษัท & พนักงานบริหารโครงการ */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      บริษัท<span className="text-red-500">*</span> :
                    </label>
                    <div className="relative z-[100001]">
                      <SelectReact
                        options={companyOptions}
                        value={selectedCompany}
                        onChange={(newValue) =>
                          setSelectedCompany(newValue as SingleValue<SelectOption>)
                        }
                        classNamePrefix="select"
                        placeholder="เลือกบริษัท..."
                        noOptionsMessage={() => 'ไม่พบบริษัท'}
                        className="basic-multi-select w-full"
                        isDisabled={modalMode === 'edit'}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      พนักงานบริหารโครงการ<span className="text-red-500">*</span> :
                    </label>
                    <div className="relative z-[100000]">
                      <SelectReact
                        options={undertakerOptions}
                        value={selectedUndertaker}
                        onChange={(newValue) => setSelectedUndertaker(newValue as SingleValue<UnderTakerOption>)}
                        classNamePrefix="select"
                        placeholder="เลือกวิศวกร..."
                        noOptionsMessage={() => 'ไม่พบข้อมูลวิศวกร'}
                        className="basic-multi-select w-full"
                        isDisabled={!selectedCompany}
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: BOQ */}
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    BOQ :
                  </label>
                  <div className="flex items-center gap-6 h-[38px]">
                    <label
                      className={`flex items-center gap-2 text-gray-700 dark:text-gray-300 text-sm font-medium ${
                        modalMode === 'edit' ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="radio"
                        name="is_boq"
                        value={0}
                        checked={isBoq === 0}
                        disabled={modalMode === 'edit'}
                        onChange={() => {
                          if (modalMode !== 'edit') setIsBoq(0);
                        }}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span>มี BOQ</span>
                    </label>
                    <label
                      className={`flex items-center gap-2 text-gray-700 dark:text-gray-300 text-sm font-medium ${
                        modalMode === 'edit' ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="radio"
                        name="is_boq"
                        value={1}
                        checked={isBoq === 1}
                        disabled={modalMode === 'edit'}
                        onChange={() => {
                          if (modalMode !== 'edit') setIsBoq(1);
                        }}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span>ไม่มี BOQ</span>
                    </label>
                  </div>
                </div>

                {/* Row 3: ผู้ควบคุมงาน & หัวหน้าช่าง (ถ้าไม่มี BOQ) */}
                {isBoq === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        ผู้ควบคุมงาน :
                      </label>
                      <div className="relative z-[99999]">
                        <SelectForeman
                          value={selectedForeman}
                          onChange={(newValue) => setSelectedForeman(newValue as SingleValue<SelectOption>)}
                          companyId={selectedCompany?.value ?? null}
                          placeholder="เลือกหัวหน้างาน..."
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        หัวหน้าช่าง :
                      </label>
                      <div className="relative z-[99998]">
                        <SelectReact
                          options={undertakerOptions}
                          value={selectedTechnician}
                          onChange={(newValue) => setSelectedTechnician(newValue as SingleValue<UnderTakerOption>)}
                          classNamePrefix="select"
                          placeholder="เลือกหัวหน้าช่าง..."
                          noOptionsMessage={() => 'ไม่พบข้อมูลหัวหน้าช่าง'}
                          className="basic-multi-select w-full"
                          isClearable
                          isDisabled={!selectedCompany}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* ประมาณการระยะเวลาทำงาน (เฉพาะกรณี ไม่มี BOQ) */}
                {isBoq === 1 && (
                  <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                    <div className="mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                      <span className="text-sm font-bold text-gray-800 dark:text-gray-200">
                        ประมาณการระยะเวลาทำงาน
                      </span>
                    </div>

                    {/* Row 1: เริ่มวันที่, สิ้นสุดวันที่, จำนวน (วัน) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          เริ่มวันที่ <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            ref={startDateRef}
                            value={startDate}
                            readOnly
                            onClick={() => openCalendar('start')}
                            placeholder="วัน/เดือน/ปี"
                            className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm cursor-pointer bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                          />
                          <div
                            className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                            onClick={() => openCalendar('start')}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                              <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          สิ้นสุดวันที่ <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            ref={endDateRef}
                            value={endDate}
                            readOnly
                            onClick={() => openCalendar('end')}
                            placeholder="วัน/เดือน/ปี"
                            className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm cursor-pointer bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                          />
                          <div
                            className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                            onClick={() => openCalendar('end')}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                              <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          จำนวน (วัน)
                        </label>
                        <input
                          type="number"
                          value={workDays}
                          readOnly
                          disabled
                          className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm bg-gray-50 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    {/* Row 2: เวลาเริ่ม, สิ้นสุด, จำนวน (ชม.) รวม */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          เวลาเริ่ม
                        </label>
                        <div>
                          <HourMinuteSelect
                            value={estimateStartTime}
                            onChange={setEstimateStartTime}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          สิ้นสุด
                        </label>
                        <div>
                          <HourMinuteSelect
                            value={estimateEndTime}
                            onChange={setEstimateEndTime}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          จำนวน (ชม.) รวม
                        </label>
                        <input
                          type="text"
                          value={estimateTimesDisplay}
                          readOnly
                          disabled
                          className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm bg-gray-50 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    {/* Row 3: หักเวลาพัก, จำนวน (ชม.) ทำงาน */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                      <div>
                        <label htmlFor="hasBreakTimeModal" className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 cursor-pointer">
                          <input
                            type="checkbox"
                            id="hasBreakTimeModal"
                            checked={hasBreakTime}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setHasBreakTime(checked);
                              if (!checked) {
                                setBreakTimeHours('');
                              }
                            }}
                            disabled={!estimateTimes}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed"
                          />
                          <span>หักเวลาพัก</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={breakTimeHours}
                            onChange={(e) => setBreakTimeHours(e.target.value)}
                            disabled={!hasBreakTime || !estimateTimes}
                            placeholder="0"
                            className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm disabled:bg-gray-100 dark:disabled:bg-gray-700/60 disabled:cursor-not-allowed bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                          />
                          <span className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">ชม.</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          จำนวน (ชม.) ทำงาน
                        </label>
                        <input
                          type="text"
                          value={workingHoursAfterBreakDisplay}
                          readOnly
                          disabled
                          className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm bg-gray-50 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 cursor-not-allowed"
                        />
                      </div>
                      <div></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 bg-gray-50 dark:bg-gray-800/80">
              <button
                type="button"
                onClick={handleCancelModal}
                disabled={isAcceptingTask}
                className={`px-5 py-2 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 font-medium transition-colors ${
                  isAcceptingTask ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmAccept}
                disabled={isAcceptingTask || !selectedCompany || !selectedUndertaker}
                className={`px-6 py-2 text-white rounded-md transition-colors duration-200 font-medium min-w-[100px] flex items-center justify-center gap-2 ${
                  isAcceptingTask || !selectedCompany || !selectedUndertaker
                    ? 'bg-blue-300 dark:bg-blue-800 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {isAcceptingTask && (
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                )}
                {modalMode === 'edit' ? 'แก้ไขรายการ' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calendar Portal */}
      {calendarOpen && typeof document !== 'undefined' && createPortal(
        <>
          <div
            className="fixed inset-0 bg-black/20 z-[100010]"
            onClick={() => setCalendarOpen(false)}
          />
          <div
            ref={calendarRef}
            className="z-[100020] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
            style={{ position: 'fixed', minWidth: '280px' }}
          >
            <DatePickerCalendar
              onSelect={handleDateSelect}
              minDate={activeCalendar === 'end' && startDateObj ? startDateObj : undefined}
              currentDate={activeCalendar === 'start' ? startDateObj : endDateObj}
            />
          </div>
        </>,
        document.body
      )}

      <Modal
        isOpen={isOpenCancel}
        onClose={handleCloseCancelModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิก
        </h4>
        <p>เลขที่แจ้งซ่อม : {selectedCancelRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedCancelRecord?.create_date ?? '-'}</p>
        <p>ผู้ขอรับบริการ : {selectedCancelRecord?.create_by_name ?? '-'}</p>
        <p>ตำแหน่ง : {selectedCancelRecord?.positions ?? '-'}</p>
        <p>แผนก : {selectedCancelRecord?.department_name ?? '-'}</p>
        <p>โทร : {selectedCancelRecord?.user_phone ?? '-'}</p>
        <br />
        <TextArea
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={cancelComment}
          onChange={(e) => setCancelComment(e.target.value)}
        />
        <div className="flex justify-end gap-2 mt-2">
          <button
            type="button"
            onClick={handleCancelSubmit}
            disabled={isCancelSubmitLoading || !cancelComment.trim()}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-70 disabled:cursor-not-allowed
              ${!cancelComment.trim() || isCancelSubmitLoading
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 text-white'}`}
          >
            {isCancelSubmitLoading && (
              <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            )}
            บันทึก
          </button>
          <button
            type="button"
            onClick={handleCloseCancelModal}
            disabled={isCancelSubmitLoading}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
    </div>
  );
}
