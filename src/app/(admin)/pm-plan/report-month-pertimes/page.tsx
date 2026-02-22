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
import { exportToExcel } from './exportExcel';

dayjs.extend(buddhistEra);
dayjs.locale('th');

type Option = { value: string; label: string };

type ChecksheetRow = {
  checksheet_id?: string;
  checksheet_name?: string;
  frequency_id?: number | string;
  [key: string]: any;
};

// ค่าจาก API รายงาน monthly-yearly-inspection (checkpoint_names, rows)
const getCheckpointNames = (data: any): string[] =>
  data?.checkpoint_names ?? data?.checkpointNames ?? data?.data?.checkpoint_names ?? [];
const getReportRows = (data: any): any[] =>
  data?.rows ?? data?.data?.rows ?? [];

export default function PMPlanReportMonthPerTimesPage() {
  const [searchParams, setSearchParams] = useState({
    frequencyId: '',
    checksheetId: '',
    monthYear: dayjs().format('YYYY-MM'),
  });

  const [frequencyOptions, setFrequencyOptions] = useState<Option[]>([]);
  const [allChecksheetRows, setAllChecksheetRows] = useState<ChecksheetRow[]>([]);
  const [reportData, setReportData] = useState<any>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Month/year picker state
  const [monthYearPickerOpen, setMonthYearPickerOpen] = useState(false);
  const monthYearInputRef = useRef<HTMLInputElement>(null);
  const monthYearPickerRef = useRef<HTMLDivElement>(null);

  const fetchFrequencyOptions = useCallback(async () => {
    try {
      const response = await callApi<any>('/v1/select/pm-frequency?only_month_year=1', 'POST');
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

  const fetchChecksheetRows = useCallback(async (frequencyId: string) => {
    if (!frequencyId) {
      setAllChecksheetRows([]);
      return;
    }
    try {
      const response = await callApi<any>(
        `/v1/select/pm-check-sheet?frequency_id=${encodeURIComponent(frequencyId)}`,
        'POST',
      );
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
  }, [fetchFrequencyOptions]);

  useEffect(() => {
    const freqId = String(searchParams.frequencyId || '');
    if (!freqId) {
      setAllChecksheetRows([]);
      return;
    }
    fetchChecksheetRows(freqId);
  }, [searchParams.frequencyId, fetchChecksheetRows]);

  const checksheetOptions: Option[] = React.useMemo(() => {
    return allChecksheetRows
      .map((r) => ({
        value: String(r.checksheet_id ?? r.id ?? r.value ?? ''),
        label: String(r.checksheet_name ?? r.text ?? r.label ?? r.name ?? ''),
      }))
      .filter((o) => o.value && o.label);
  }, [allChecksheetRows]);

  const checkpointNames = React.useMemo(() => getCheckpointNames(reportData), [reportData]);
  const reportRows = React.useMemo(() => getReportRows(reportData), [reportData]);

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

  const handleSearch = useCallback(async () => {
    const { frequencyId, checksheetId, monthYear } = searchParams;
    if (!frequencyId || !checksheetId || !monthYear) return;

    setHasSearched(true);
    setReportLoading(true);
    setReportError(null);
    try {
      const params = new URLSearchParams({
        frequency_id: frequencyId,
        checksheet_id: checksheetId,
        month_year: monthYear,
      });
      const response = await callApi<any>(
        `/v1/maintenance-plan/reports/monthly-yearly-inspection?${params.toString()}`,
        'GET',
      );
      setReportData(response);
    } catch (e: any) {
      console.error('Error fetching report:', e);
      const msg = e?.response?.data?.message || e?.message || 'โหลดรายงานไม่สำเร็จ';
      if (!/network error/i.test(msg)) setReportError(msg);
      setReportData(null);
    } finally {
      setReportLoading(false);
    }
  }, [searchParams]);

  const handleReset = () => {
    setSearchParams({
      frequencyId: '',
      checksheetId: '',
      monthYear: dayjs().format('YYYY-MM'),
    });
    setReportData(null);
    setReportError(null);
    setHasSearched(false);
  };

  const isSearchDisabled = !searchParams.frequencyId || !searchParams.checksheetId || !searchParams.monthYear;

  return (
    <>
      <style jsx global>{`
        .visible-scrollbar::-webkit-scrollbar {
          width: 12px;
          height: 12px;
        }
        .visible-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 6px;
        }
        .visible-scrollbar::-webkit-scrollbar-thumb {
          background: #94a3b8;
          border-radius: 6px;
          border: 3px solid #f1f5f9;
        }
        .visible-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #64748b;
        }
        .dark .visible-scrollbar::-webkit-scrollbar-track {
          background: #1e293b;
        }
        .dark .visible-scrollbar::-webkit-scrollbar-thumb {
          background: #475569;
          border-color: #1e293b;
        }
        .dark .visible-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
        .sticky-cell {
          background-clip: padding-box !important;
        }
        /* หัวตารางคงที่เวลาเลื่อนแนวตั้ง */
        .report-monthly-table-wrap {
          overflow-y: auto;
          overflow-x: auto;
          max-height: 75vh;
          -webkit-overflow-scrolling: touch;
        }
        .report-monthly-table-wrap thead {
          position: sticky;
          top: 0;
          z-index: 30;
          background: #f3f4f6;
        }
        .report-monthly-table-wrap thead th {
          position: sticky;
          background: #f3f4f6 !important;
          box-shadow: 0 1px 0 0 #e5e7eb;
        }
        .dark .report-monthly-table-wrap thead {
          background: #374151;
        }
        .dark .report-monthly-table-wrap thead th {
          background: #374151 !important;
          box-shadow: 0 1px 0 0 #4b5563;
        }
      `}</style>
      <div>
      <PageBreadCrumb
        pageTitle="ผลการตรวจเช็คเดือนละครั้ง/ปีครั้ง"
        pageName={['วางแผนการบำรุงรักษา', 'ผลการตรวจเช็คเดือนละครั้ง/ปีครั้ง']}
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
            <Label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
              เลือกเดือน/ปี <span className="text-red-500">*</span>
            </Label>
            <div
              role="button"
              tabIndex={0}
              ref={monthYearInputRef}
              onClick={() => setMonthYearPickerOpen(true)}
              onKeyDown={(e) => e.key === 'Enter' && setMonthYearPickerOpen(true)}
              className="relative flex items-center w-[280px] rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-3 pr-11 text-sm cursor-pointer transition-all hover:border-blue-400 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:hover:border-blue-500 dark:focus:ring-blue-500"
            >
              <span className={searchParams.monthYear ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-400 dark:text-gray-500'}>
                {searchParams.monthYear ? formatMonthYear(dayjs(searchParams.monthYear + '-01')) : 'เลือกเดือน/ปี'}
              </span>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16" className="opacity-80">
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
              disabled={isSearchDisabled || reportLoading}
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
              {reportLoading ? 'กำลังค้นหา...' : 'ค้นหา'}
            </Button>
            <Button type="button" variant="outline" onClick={handleReset} className="px-6 py-2.5 !bg-orange-500 !text-white">
              ล้างข้อมูล
            </Button>
          </div>
        </div>
      </div>

      {reportError && !/network error/i.test(reportError) && (
        <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {reportError}
        </div>
      )}
      {/* แสดง card รายงานเฉพาะหลังกดค้นหาแล้ว */}
      {hasSearched && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6 overflow-hidden">
          {reportLoading ? (
            <div className="py-12 text-center text-gray-500 dark:text-gray-400">
              กำลังโหลดรายงาน...
            </div>
          ) : reportRows.length === 0 ? (
            <div className="py-12 text-center text-gray-500 dark:text-gray-400">
              ไม่พบข้อมูล
            </div>
          ) : (
            <>
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                    Check Sheet : {checksheetOptions.find((o) => o.value === searchParams.checksheetId)?.label || '-'}
                  </h2>
                  <div className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                    ความถี่ : {frequencyOptions.find((o) => o.value === searchParams.frequencyId)?.label || '-'}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                    ประจำเดือน {formatMonthYear(dayjs(searchParams.monthYear + '-01'))}
                  </div>
                </div>
                <div className="flex shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const checksheetName = checksheetOptions.find((o) => o.value === searchParams.checksheetId)?.label || '-';
                      const frequencyName = frequencyOptions.find((o) => o.value === searchParams.frequencyId)?.label || '-';
                      const monthYearLabel = formatMonthYear(dayjs(searchParams.monthYear + '-01'));
                      const rows = reportRows.map((row: any) => ({
                        licensePlate: row.license_plate ?? row.licensePlate ?? '-',
                        driverName: row.driver_name ?? row.driverName ?? '-',
                        results: Array.isArray(row.results) ? row.results : (row.result_values ?? []).map((v: any) => String(v ?? '-')),
                      }));
                      exportToExcel({
                        checksheetName,
                        frequencyName,
                        monthYearLabel,
                        checkpointNames,
                        rows,
                      });
                    }}
                    className="!bg-green-600 hover:!bg-green-700 !text-white flex items-center px-4 py-2 rounded-lg transition-colors shadow-sm"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    Export Excel
                  </Button>
                </div>
              </div>
              <div className="report-monthly-table-wrap border border-gray-300 dark:border-gray-600 rounded-lg notFixedColumn visible-scrollbar">
                <table className="min-w-max text-sm border-separate border-spacing-0">
                  <thead>
                    <tr className="h-[48px]">
                      <th
                        className="sticky left-0 top-0 z-50 !bg-gray-100 dark:!bg-gray-700 border-b border-r border-gray-300 dark:border-gray-600 px-3 py-2 text-center align-middle font-medium text-gray-700 dark:text-gray-300 w-[140px] min-w-[140px] whitespace-normal break-words sticky-cell"
                        rowSpan={2}
                      >
                        ทะเบียนรถ
                      </th>
                      <th
                        className="sticky left-[140px] top-0 z-50 !bg-gray-100 dark:!bg-gray-700 border-b border-r border-gray-300 dark:border-gray-600 px-3 py-2 text-center align-middle font-medium text-gray-700 dark:text-gray-300 w-[160px] min-w-[160px] whitespace-normal break-words sticky-cell"
                        rowSpan={2}
                      >
                        พขร.
                      </th>
                      <th className="sticky top-0 z-40 !bg-gray-100 dark:!bg-gray-700 border-b border-gray-300 dark:border-gray-600 px-2 py-1.5 text-center font-medium text-gray-700 dark:text-gray-300 sticky-cell" colSpan={Math.max(1, checkpointNames.length)}>
                        <div className="sticky left-[300px] w-fit mx-auto px-4 whitespace-nowrap">
                          ผลการตรวจสอบ
                        </div>
                      </th>
                    </tr>
                    {checkpointNames.length > 0 && (
                      <tr className="h-[56px]">
                        {checkpointNames.map((name, idx) => (
                          <th
                            key={idx}
                            className="sticky top-[48px] z-40 !bg-gray-100 dark:!bg-gray-700 border-b border-r border-gray-300 dark:border-gray-600 px-1.5 py-1.5 text-left align-top font-medium text-gray-700 dark:text-gray-300 w-[120px] min-w-[120px] whitespace-normal break-words leading-snug sticky-cell"
                          >
                            {name}
                          </th>
                        ))}
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {reportRows.map((row: any, rowIdx: number) => {
                      const licensePlate = row.license_plate ?? row.licensePlate ?? '-';
                      const driverName = row.driver_name ?? row.driverName ?? '-';
                      const results = Array.isArray(row.results) ? row.results : (row.result_values ?? []).map((v: any) => String(v ?? '-'));
                      return (
                        <tr key={rowIdx} className="bg-white dark:bg-gray-800">
                          <td className="sticky left-0 z-20 bg-white dark:bg-gray-800 border-b border-r border-gray-300 dark:border-gray-600 px-3 py-2 text-left align-top text-gray-900 dark:text-white w-[140px] min-w-[140px] whitespace-normal break-words sticky-cell">
                            {licensePlate}
                          </td>
                          <td className="sticky left-[140px] z-20 bg-white dark:bg-gray-800 border-b border-r border-gray-300 dark:border-gray-600 px-3 py-2 text-left align-top text-gray-900 dark:text-white w-[160px] min-w-[160px] whitespace-normal break-words sticky-cell">
                            {driverName}
                          </td>
                          {(checkpointNames.length > 0 ? checkpointNames : ['ผลการตรวจสอบ']).map((_, colIdx) => (
                            <td
                              key={colIdx}
                              className="border-b border-r border-gray-300 dark:border-gray-600 px-3 py-2 text-center align-top text-gray-900 dark:text-white w-[120px] min-w-[120px]"
                            >
                              {results[colIdx] ?? '-'}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Month/Year Picker Popup */}
      {monthYearPickerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={monthYearPickerRef}
            className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-2xl shadow-xl ring-1 ring-black/5 overflow-hidden"
            style={{ position: 'fixed', minWidth: '280px' }}
          >
            <MonthPicker
              onSelect={handleMonthYearSelect}
              initialDate={searchParams.monthYear ? dayjs(searchParams.monthYear + '-01') : dayjs()}
            />
          </div>,
          document.body,
        )}
    </div>
    </>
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
  const today = dayjs();
  const monthsShort = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const monthsFull = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
  ];
  const yearBuddhist = parseInt(cur.format('YYYY')) + 543;

  return (
    <div className="select-none w-[280px] p-4">
      {/* Year header */}
      <div className="flex items-center justify-between mb-4 px-1">
        <button
          type="button"
          onClick={() => setCur(cur.subtract(1, 'year'))}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white transition-colors"
          aria-label="ปีก่อน"
        >
          <ChevronLeft />
        </button>
        <span className="text-lg font-semibold text-gray-800 dark:text-white tabular-nums">
          พ.ศ. {yearBuddhist}
        </span>
        <button
          type="button"
          onClick={() => setCur(cur.add(1, 'year'))}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white transition-colors"
          aria-label="ปีถัดไป"
        >
          <ChevronRight />
        </button>
      </div>

      {/* Month grid */}
      <div className="grid grid-cols-3 gap-2">
        {monthsShort.map((label, i) => {
          const isCurrent = today.year() === cur.year() && today.month() === i;
          return (
            <button
              key={i}
              type="button"
              title={monthsFull[i]}
              onClick={() => onSelect(cur.month(i))}
              className={`
                py-2.5 rounded-xl text-center text-sm font-medium transition-all
                hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/30 dark:hover:text-blue-300
                active:scale-[0.98]
                ${isCurrent
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 ring-1 ring-blue-200 dark:ring-blue-700'
                  : 'text-gray-700 dark:text-gray-300'}
              `}
            >
              {label}
            </button>
          );
        })}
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
