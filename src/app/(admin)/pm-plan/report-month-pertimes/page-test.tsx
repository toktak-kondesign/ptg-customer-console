'use client';

import * as React from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Label from '@/components/form/Label';
import Select2 from '@/components/ui/select/Select2Api';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi from '@/services/api';

dayjs.extend(buddhistEra);
dayjs.locale('th');

type Option = { value: string; label: string };

type ChecksheetRow = {
  checksheet_id?: string;
  checksheet_name?: string;
  frequency_id?: number | string;
  [key: string]: any;
};

// Mockup: checkpoint_name จาก API (ผลการตรวจสอบ) ใช้เป็นหัวคอลัมน์และแถวข้อมูล
const MOCKUP_CHECKPOINT_NAMES = [
  'ชุดสายพานลำเลียงหิน-ทราย',
  'โม่ผสมคอนกรีต',
  'ชุดประตูปิด-เปิดโม่ผสม',
  'ชุดตาชั่งปูนซีเมนต์ผง',
  'ชุดกระบะเก็บหิน-ทราย',
  'สกรูปูนซีเมนต์ผง',
  'ชุดตาชั่งกระบะหิน-ทราย',
  'ชุดระบบปั้มลม',
  'ชุดระบบน้ำผสมคอนกรีต',
  'ระบบน้ำยาผสมคอนกรีต',
  'ระบบกรองฝุ่น',
];

const MOCKUP_RESULT_VALUES = ['ปกติ', 'ไม่ปกติ', '-'] as const;
const getMockResultValue = (idx: number) => MOCKUP_RESULT_VALUES[idx % MOCKUP_RESULT_VALUES.length];

export default function PMPlanReportMonthPerTimesPage() {
  const [searchParams, setSearchParams] = useState({
    frequencyId: '',
    checksheetId: '',
    monthYear: dayjs().format('YYYY-MM'),
  });

  const [frequencyOptions, setFrequencyOptions] = useState<Option[]>([]);
  const [allChecksheetRows, setAllChecksheetRows] = useState<ChecksheetRow[]>([]);

  // Month/year picker state
  const [monthYearPickerOpen, setMonthYearPickerOpen] = useState(false);
  const monthYearInputRef = useRef<HTMLInputElement>(null);
  const monthYearPickerRef = useRef<HTMLDivElement>(null);

  const fetchFrequencyOptions = useCallback(async () => {
    try {
      const response = await callApi<any>('/v1/select/pm-frequency', 'POST');
      const arr = Array.isArray(response) ? response : [];
      setFrequencyOptions(
        arr.map((item: any) => ({
          value: String(item.frequency_id ?? item.id ?? ''),
          label: String(item.frequency_name ?? item.text ?? item.label ?? ''),
        })),
      );
    } catch (e) {
      console.error('Error fetching frequency options:', e);
      setFrequencyOptions([]);
    }
  }, []);

  const fetchChecksheetRows = useCallback(async () => {
    try {
      const response = await callApi<any>('/v1/select/pm-check-sheet', 'POST');
      const raw = Array.isArray(response) ? response : response?.data ?? response?.results ?? [];
      const arr: ChecksheetRow[] = Array.isArray(raw) ? raw : [];
      setAllChecksheetRows(arr);
    } catch (e) {
      console.error('Error fetching checksheet options:', e);
      setAllChecksheetRows([]);
    }
  }, []);

  useEffect(() => {
    fetchFrequencyOptions();
    fetchChecksheetRows();
  }, [fetchFrequencyOptions, fetchChecksheetRows]);

  const getChecksheetFrequencyId = (row: ChecksheetRow): string => {
    const raw =
      row.frequency_id ??
      row.PM_frequency ??
      row.pm_frequency ??
      row.frequencyId ??
      row.frequencyID ??
      '';
    return raw === null || raw === undefined ? '' : String(raw);
  };

  const checksheetOptions: Option[] = React.useMemo(() => {
    const freqId = String(searchParams.frequencyId || '');
    const baseList = allChecksheetRows;
    // กรองตามความถี่ถ้ามี frequency_id ในข้อมูล (API อาจไม่ส่ง field นี้)
    const filtered =
      freqId && baseList.length > 0
        ? baseList.filter((r) => getChecksheetFrequencyId(r) === freqId)
        : baseList;
    // ถ้ากรองแล้วไม่มีเลย แต่มีข้อมูลทั้งหมด → แสดงทั้งหมด (fallback เพื่อให้มีให้เลือก)
    const list = filtered.length > 0 ? filtered : baseList;

    return list
      .map((r) => ({
        value: String(r.checksheet_id ?? r.id ?? r.value ?? ''),
        label: String(r.checksheet_name ?? r.text ?? r.label ?? r.name ?? ''),
      }))
      .filter((o) => o.value && o.label);
  }, [allChecksheetRows, searchParams.frequencyId]);

  const formatMonthYear = (date: dayjs.Dayjs | null): string => {
    if (!date) return '';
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
    const month = thMonths[date.month()];
    const year = parseInt(date.format('YYYY')) + 543;
    return `${month} ${year}`;
  };

  const handleMonthYearSelect = (date: dayjs.Dayjs) => {
    setSearchParams((prev) => ({
      ...prev,
      monthYear: date.format('YYYY-MM'),
    }));
    setMonthYearPickerOpen(false);
  };

  // Close month/year picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!monthYearPickerOpen) return;
      const clickedOnPicker = monthYearPickerRef.current?.contains(event.target as Node);
      const clickedOnInput = monthYearInputRef.current?.contains(event.target as Node);
      if (!clickedOnPicker && !clickedOnInput) {
        setMonthYearPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [monthYearPickerOpen]);

  // Position month/year picker
  useLayoutEffect(() => {
    if (!monthYearPickerOpen) return;
    const positionPicker = () => {
      const pickerElement = monthYearPickerRef.current;
      const inputElement = monthYearInputRef.current;
      if (!pickerElement || !inputElement) return;
      const rect = inputElement.getBoundingClientRect();
      pickerElement.style.top = `${rect.bottom + 6}px`;
      pickerElement.style.left = `${rect.left}px`;
      pickerElement.style.transform = 'none';
      pickerElement.style.minWidth = `${Math.max(260, rect.width)}px`;
    };
    positionPicker();
    window.addEventListener('resize', positionPicker);
    window.addEventListener('scroll', positionPicker, { capture: true });
    return () => {
      window.removeEventListener('resize', positionPicker);
      window.removeEventListener('scroll', positionPicker, { capture: true } as any);
    };
  }, [monthYearPickerOpen]);

  const handleSearch = () => {
    // ส่วนรายงานด้านล่างจะนำ filter ชุดนี้ไปใช้ต่อ
    console.log('Search params:', searchParams);
  };

  const handleReset = () => {
    setSearchParams({
      frequencyId: '',
      checksheetId: '',
      monthYear: dayjs().format('YYYY-MM'),
    });
  };

  const isSearchDisabled = !searchParams.frequencyId || !searchParams.checksheetId || !searchParams.monthYear;

  return (
    <div>
      <PageBreadCrumb
        pageTitle="รายงานรายเดือน (ตามความถี่)"
        pageName={['วางแผนการบำรุงรักษา', 'รายงานรายเดือน (ตามความถี่)']}
        paths={['', '/pm-plan', '/pm-plan/report-month-pertimes']}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">ค้นหาข้อมูล</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* เลือก ความถี่ (PM_frequency) */}
          <div>
            <Label className="block text-sm font-medium mb-2">
              เลือกความถี่ <span className="text-red-500">*</span>
            </Label>
            <Select2
              options={frequencyOptions}
              value={searchParams.frequencyId}
              onChange={(value) => {
                setSearchParams((prev) => ({
                  ...prev,
                  frequencyId: value,
                  checksheetId: '',
                }));
              }}
              placeholder="เลือกความถี่"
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
                }));
              }}
              placeholder="เลือกเช็คชีท"
              isSearchable={true}
              required={false}
              disabled={!searchParams.frequencyId}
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
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-end gap-3 md:col-span-3 justify-end">
            <Button
              type="button"
              variant="primary"
              onClick={handleSearch}
              disabled={isSearchDisabled}
              className="primary-root text-white px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              ค้นหา
            </Button>
            <Button type="button" variant="outline" onClick={handleReset} className="px-6 py-2.5 !bg-orange-500 !text-white">
              ล้างข้อมูล
            </Button>
          </div>
        </div>
      </div>

      {/* Mockup: ตารางผลการตรวจสอบ (ตามตัวอย่าง Check Sheet) */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6 overflow-x-auto">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Check Sheet : FM-VS-78 แบบฟอร์ม
        </h2>
        <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
          <table className="min-w-max text-sm border-separate border-spacing-0">
            <thead>
              <tr>
                <th
                  className="sticky left-0 z-30 !bg-gray-100 dark:!bg-gray-700 border border-gray-300 dark:border-gray-600 px-3 py-2 text-center align-middle font-medium text-gray-700 dark:text-gray-300 w-[140px] min-w-[140px] whitespace-nowrap"
                  rowSpan={2}
                >
                  ทะเบียนรถ
                </th>
                <th
                  className="sticky left-[140px] z-30 !bg-gray-100 dark:!bg-gray-700 border border-gray-300 dark:border-gray-600 px-3 py-2 text-center align-middle font-medium text-gray-700 dark:text-gray-300 w-[160px] min-w-[160px] whitespace-nowrap"
                  rowSpan={2}
                >
                  พขร.
                </th>
                <th className="!bg-gray-100 dark:!bg-gray-700 border border-gray-300 dark:border-gray-600 px-2 py-1.5 text-center font-medium text-gray-700 dark:text-gray-300" colSpan={MOCKUP_CHECKPOINT_NAMES.length}>
                  ผลการตรวจสอบ
                </th>
              </tr>
              <tr>
                {MOCKUP_CHECKPOINT_NAMES.map((name, idx) => (
                  <th
                    key={idx}
                    className="!bg-gray-100 dark:!bg-gray-700 border border-gray-300 dark:border-gray-600 px-1.5 py-1.5 text-center align-middle font-medium text-gray-700 dark:text-gray-300 w-[120px] min-w-[120px] whitespace-normal break-words leading-snug"
                  >
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* แถวตัวอย่างที่มีข้อมูล */}
              <tr className="bg-white dark:bg-gray-800">
                <td className="sticky left-0 z-20 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-gray-900 dark:text-white w-[140px] min-w-[140px] whitespace-nowrap">
                  A1-1
                </td>
                <td className="sticky left-[140px] z-20 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-gray-900 dark:text-white w-[160px] min-w-[160px] whitespace-nowrap">
                  นาย ก
                </td>
                {MOCKUP_CHECKPOINT_NAMES.map((_, idx) => (
                  <td
                    key={idx}
                    className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-gray-900 dark:text-white w-[120px] min-w-[120px]"
                  >
                    {getMockResultValue(idx)}
                  </td>
                ))}
              </tr>
              {/* แถวว่าง A1-2 ถึง A1-15 */}
              {Array.from({ length: 14 }, (_, i) => (
                <tr key={i} className="bg-white dark:bg-gray-800">
                  <td
                    className={`${i === 13 ? '' : 'sticky left-0 z-20'} bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-gray-900 dark:text-white w-[140px] min-w-[140px] whitespace-nowrap`}
                  >
                    A1-{i + 2}
                  </td>
                  <td
                    className={`${i === 13 ? '' : 'sticky left-[140px] z-20'} bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-gray-400 dark:text-gray-500 w-[160px] min-w-[160px] whitespace-nowrap`}
                  >
                    -
                  </td>
                  {MOCKUP_CHECKPOINT_NAMES.map((_, idx) => (
                    <td
                      key={idx}
                      className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-gray-400 dark:text-gray-500 w-[120px] min-w-[120px]"
                    >
                      -
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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

function MonthPicker({
  onSelect,
  initialDate,
}: {
  onSelect: (date: dayjs.Dayjs) => void;
  initialDate?: dayjs.Dayjs;
}) {
  const [cur, setCur] = useState(initialDate || dayjs());
  const monthsShort = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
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
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
      <path
        fillRule="evenodd"
        d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
      <path
        fillRule="evenodd"
        d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
      />
    </svg>
  );
}
