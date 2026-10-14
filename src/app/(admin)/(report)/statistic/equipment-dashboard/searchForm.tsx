"use client";

import React, { useState, useCallback } from "react";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import DatepickerSearch from "@/components/form/DatepickerSearch";

dayjs.extend(buddhistEra);
dayjs.locale("th");

interface SearchFilters {
  startDate: string;
  endDate: string;
}

interface SearchFormProps {
  onSearch: (filters: SearchFilters) => void;
}

export default function SearchForm({ onSearch }: SearchFormProps) {
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [resetKey, setResetKey] = useState(0);

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  const handleSubmit = () => {
    onSearch({ startDate, endDate });
  };

  const handleReset = useCallback(() => {
    setStartDate("");
    setEndDate("");
    setResetKey((k) => k + 1);
    onSearch({ startDate: "", endDate: "" });
  }, [onSearch]);

  return (
    <div className="px-4 sm:px-6 py-3 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm mb-4">
      <form>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <DatepickerSearch
            key={`start-${resetKey}`}
            label="วันที่เริ่มต้น"
            defaultDate={startDate}
            formatCallback={formatDateToGregorian}
            onDateChange={(date) => setStartDate(date)}
          />
          <DatepickerSearch
            key={`end-${resetKey}`}
            label="วันที่สิ้นสุด"
            defaultDate={endDate}
            formatCallback={formatDateToGregorian}
            onDateChange={(date) => setEndDate(date)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSubmit}
              className="primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition flex-1 sm:flex-initial"
            >
              ค้นหา
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md transition flex-1 sm:flex-initial"
            >
              ล้างค่า
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md transition flex gap-2 items-center justify-center flex-1 sm:flex-initial"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" />
              </svg>
              พิมพ์
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
