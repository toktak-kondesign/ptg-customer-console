'use client';
import React, { useState, useRef, useEffect } from 'react';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import Button from '@/components/ui/button/Button';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

export default function SearchForm() {
  // States for date values
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null | undefined>(null);
  const [searchTerm, setSearchTerm] = useState<string | null | undefined>(null);

  // Refs for calendar positioning
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  // Handler for search
  const handleSearch = () => {
    console.log('Search term:', searchTerm);
    console.log('Status filter:', statusFilter);
    // Implement actual search logic here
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
  return (
    <div className="flex justify-evenly space-y-6 gap-4 px-6 py-2 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
      <div className="relative w-10/12">
        <Label>ประเภทอุปกรณ์</Label>
        <Input placeholder="" type="text" onChange={(e) => setSearchTerm(e.target.value)} />
      </div>
      <div className="w-2/12">
        <Button size="sm" className="w-full mt-6 primary-root" onClick={handleSearch}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="size-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            />
          </svg>
          ค้นหา
        </Button>
      </div>
    </div>
  );
}
