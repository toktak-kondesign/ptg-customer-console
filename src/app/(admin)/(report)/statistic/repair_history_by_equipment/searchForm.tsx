"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import callApi, { API_BASE_URL } from "@/services/api";
import DatepickerSearch from "@/components/form/DatepickerSearch";
import { Input } from "antd";

dayjs.extend(buddhistEra);
dayjs.locale("th");


export default function SearchForm({ onSearch }: { onSearch: (filters: any) => void }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [resetKey, setResetKey] = useState(0);

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  const handleResetForm = useCallback(() => {
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setResetKey(k => k + 1);
    onSearch({});
  }, [onSearch]);

  const handleSubmit = () => {
    onSearch({ searchTerm, startDate, endDate });
  };

  useEffect(() => {
    onSearch({
      searchTerm,
      startDate,
      endDate,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!startDate || !endDate) return;
    if (startDate > endDate) {
      const s = startDate;
      const e = endDate;
      setStartDate(e);
      setEndDate(s);
      setResetKey(k => k + 1);
    }
  }, [startDate, endDate]);

  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div style={{ display: 'grid' }}>
            <label>เลขที่/ชื่ออุปกรณ์</label>
            <Input
              placeholder="ระบุเลขที่แจ้งซ่อม"
              type="text"
              className="bg-white"
              onChange={(e) => setSearchTerm(e.target.value)}
              value={searchTerm || ''}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              allowClear
            />
          </div>
          <DatepickerSearch
            key={`start-${resetKey}`}
            label="วันที่เริ่มต้น"
            defaultDate={startDate}
            formatCallback={formatDateToGregorian}
            onDateChange={(date) => {
              setStartDate(date);
            }}
          />
          <DatepickerSearch
            key={`end-${resetKey}`}
            label="วันที่สิ้นสุด"
            defaultDate={endDate}
            formatCallback={formatDateToGregorian}
            onDateChange={(date) => {
              setEndDate(date);
            }}
          />
          <div className="flex items-end justify-end gap-2">
            <button
              type="button"
              id="search"
              onClick={handleSubmit}
              className="primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition"
            >
              ค้นหา
            </button>
            <button
              type="button"
              onClick={handleResetForm}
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
