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
    <div className="px-6 py-3 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm mb-4">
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
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={handleSubmit}
              className="primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition"
            >
              ค้นหา
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md transition"
            >
              ล้างค่า
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
