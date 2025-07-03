'use client';

import React, { useState, useRef, useEffect } from 'react';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';

import Select from '@/components/form/Select';
import Label from '@/components/form/Label';

dayjs.extend(buddhistEra);
dayjs.locale('th');

export default function SearchForm({ onSearch }: { onSearch?: (f: any) => void }) {
  /* ───── state ───── */
  const [startMonth, setStartMonth] = useState('');   // เดือน/ปี ที่เริ่ม
  const [endMonth, setEndMonth] = useState('');     // เดือน/ปี ที่สิ้นสุด
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [activeCal, setActiveCal] = useState<'start' | 'end' | null>(null);

  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [companyFilter, setCompanyFilter] = useState<string | null>(null);
  const [divisionFilter, setDivisionFilter] = useState<string | null>(null);
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  /* ───── refs ───── */
  const startRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  /* ───── helpers ───── */
  const formatBE = (d: dayjs.Dayjs) => d.format('MMMM BBBB');   // “พฤษภาคม 2568”

  const pickMonth = (d: dayjs.Dayjs) => {
    if (activeCal === 'start') setStartMonth(formatBE(d));
    if (activeCal === 'end') setEndMonth(formatBE(d));
    setCalendarOpen(false);
  };

  const openCalendar = (type: 'start' | 'end') => {
    setActiveCal(type);
    setCalendarOpen(true);
  };

  /* click-outside */
  useEffect(() => {
    const close = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('button[data-calendar-nav]')) return;
      if (popupRef.current && !popupRef.current.contains(t)) setCalendarOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  /* position popup */
  useEffect(() => {
    if (!calendarOpen || !activeCal) return;
    const pos = () => {
      const input = activeCal === 'start' ? startRef.current : endRef.current;
      const pop = popupRef.current;
      if (input && pop) {
        const r = input.getBoundingClientRect();
        pop.style.top = `${r.bottom + window.scrollY}px`;
        pop.style.left = `${r.left + window.scrollX}px`;
        pop.style.width = `${Math.max(260, r.width)}px`;
      }
    };
    pos();
    window.addEventListener('resize', pos);
    return () => window.removeEventListener('resize', pos);
  }, [calendarOpen, activeCal]);

  /* submit */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.({
      startMonth,
      endMonth,
      statusFilter,
      companyFilter,
      divisionFilter,
      departmentFilter,
      searchTerm,
    });
  };

  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form onSubmit={handleSubmit}>
        {/* row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <Label>สถานะ</Label>
            <Select
              placeholder="เลือกสถานะ"
              defaultValue={statusFilter ?? undefined}
              options={[{ value: '0', label: 'ทั้งหมด' }]}
              onChange={v => setStatusFilter(v)}
            />
          </div>
          <div>
            <Label>บริษัท</Label>
            <Select
              placeholder="เลือกบริษัท"
              defaultValue={companyFilter ?? undefined}
              options={[{ value: '0', label: 'ทั้งหมด' }]}
              onChange={v => setCompanyFilter(v)}
            />
          </div>
          <div>
            <Label>ฝ่าย</Label>
            <Select
              placeholder="เลือกฝ่าย"
              defaultValue={divisionFilter ?? undefined}
              options={[{ value: '0', label: 'ทั้งหมด' }]}
              onChange={v => setDivisionFilter(v)}
            />
          </div>
          <div>
            <Label>แผนก</Label>
            <Select
              placeholder="เลือกแผนก"
              defaultValue={departmentFilter ?? undefined}
              options={[{ value: '0', label: 'ทั้งหมด' }]}
              onChange={v => setDepartmentFilter(v)}
            />
          </div>
        </div>

        {/* row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div>
            <Label>เดือน/ปี ที่เริ่ม</Label>
            <div className="relative">
              <input
                ref={startRef}
                value={startMonth}
                placeholder="เดือน/ปี"
                onClick={() => openCalendar('start')}
                className="w-full p-2 border rounded-md cursor-pointer bg-white dark:bg-gray-900"
              />
              <CalendarBtn onClick={() => openCalendar('start')} />
            </div>
          </div>
          <div>
            <Label>เดือน/ปี ที่สิ้นสุด</Label>
            <div className="relative">
              <input
                ref={endRef}
                value={endMonth}
                placeholder="เดือน/ปี"
                onClick={() => openCalendar('end')}
                className="w-full p-2 border rounded-md cursor-pointer bg-white dark:bg-gray-900"
              />
              <CalendarBtn onClick={() => openCalendar('end')} />
            </div>
          </div>
          <div>

          </div>
          <div className="flex items-end justify-end">
           <button
              type="button"
              id="search"
              onClick={handleSubmit}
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
              <span className="text-sm whitespace-nowrap">ค้นหา</span>
            </button>
            <button
              type="button"
              // onClick={handleResetForm}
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

        {/* popup */}
        {calendarOpen && (
          <div
            ref={popupRef}
            className="absolute z-50 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg"
            style={{ position: 'fixed' }}
          >
            <MonthPicker onSelect={pickMonth} />
          </div>
        )}
      </form>
    </div>
  );
}

/* ───── Month-only picker ───── */
function MonthPicker({ onSelect }: { onSelect: (d: dayjs.Dayjs) => void }) {
  const [cur, setCur] = useState(dayjs());
  const monthsFull = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const monthsShort = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return (
    <div className="select-none w-[260px]">
      {/* ปี  */}
      <div className="flex justify-between items-center mb-2">
        <button data-calendar-nav="prev" onClick={() => setCur(cur.subtract(1, 'year'))} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
          <ChevronLeft />
        </button>
        <span className="font-medium">{parseInt(cur.format('YYYY')) + 543}</span>
        <button data-calendar-nav="next" onClick={() => setCur(cur.add(1, 'year'))} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
          <ChevronRight />
        </button>
      </div>

      {/* ตารางเดือน */}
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

/* ───── icons ───── */
function CalendarBtn({ onClick }: { onClick: () => void }) {
  return (
    <div className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer" onClick={onClick}>
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
        <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2" />
      </svg>
    </div>
  );
}
function SearchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6 me-2">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
    </svg>
  );
}
function ChevronLeft() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
      <path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
      <path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z" />
    </svg>
  );
}