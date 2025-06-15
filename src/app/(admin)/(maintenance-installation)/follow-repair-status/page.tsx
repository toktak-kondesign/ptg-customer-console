'use client';
import * as React from 'react';
import { useEffect, useState, useRef } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import callApi, { API_BASE_URL } from '@/services/api';
// Define the interface for search results
interface SearchResultItem {
  serviceReq_id: string;
  ticket_no: string;
  type_name: string;
  equipInfo: string;
}

export default function ServiceTypePage() {
  const [keyword, setKeyword] = useState<string>('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [showResults, setShowResults] = useState<boolean>(false);
  const [selectedTicket, setSelectedTicket] = useState<SearchResultItem | null>(null);
  const [error, setError] = useState<string>('');

  const searchResultsRef = useRef<HTMLDivElement>(null);

  // Function to handle outside click for dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchResultsRef.current && !searchResultsRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Debounced search function
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (keyword.trim().length > 0) {
        searchTickets(keyword);
      } else {
        setResults([]);
        setError('');
        setShowResults(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounce);
  }, [keyword]);

  const searchTickets = async (searchKeyword: string) => {
    if (!searchKeyword) return;

    setLoading(true);
    try {
      // Call the API and work with the already parsed data
      const data = await callApi<SearchResultItem[]>(
        `${API_BASE_URL}/v1/track-repair-status/search-req-ticket/${searchKeyword}`,
        "GET"
      );

      // The data is already parsed, so we can use it directly
      setResults(Array.isArray(data) ? data : []);
      setError('');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      console.error('Error searching tickets:', err);

      // Check if it's a 404 error - this depends on how your callApi function throws errors
      if (err?.status === 404 || err?.message?.includes('404')) {
        setError('ไม่พบข้อมูล');
      } else {
        setError('เกิดข้อผิดพลาดในการค้นหา');
      }
      setResults([]);
    } finally {
      setLoading(false);
      setShowResults(true);
    }
  };

  const handleSelectResult = (result: SearchResultItem) => {
    setSelectedTicket(result);
    setKeyword(result.ticket_no);
    setShowResults(false);
  };
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ติดตามสถานะแจ้งซ่อม"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'ติดตามสถานะแจ้งซ่อม']}
        paths={['', '']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <form>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 relative">
              <label htmlFor="device-id" className="font-semibold">
                เลขที่แจ้งซ่อม
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="device-id"
                  name="device-id"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onFocus={() => keyword.length > 0 && setShowResults(true)}
                  placeholder="ระบุเลขที่แจ้งซ่อม"
                  className="border border-gray-300 rounded px-3 py-2 w-full"
                  autoComplete="off"
                />
                {loading && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-4 h-4 border-2 border-b-0 border-gray-300 rounded-full animate-spin"></div>
                  </div>
                )}

                {showResults && (keyword.length > 0) && (
                  <div
                    ref={searchResultsRef}
                    className="absolute z-10 bg-white w-full mt-1 border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto"
                  >
                    {error ? (
                      <div className="px-4 py-2 text-red-500">{error}</div>
                    ) : results.length > 0 ? (
                      <ul className="divide-y divide-gray-200">
                        {results.map((result) => (
                          <li
                            key={result.serviceReq_id}
                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                            onClick={() => handleSelectResult(result)}
                          >
                            <div className="font-medium">{result.ticket_no}</div>
                            <div className="text-sm text-gray-600">{result.type_name}</div>
                            <div className="text-xs text-gray-500 truncate">{result.equipInfo}</div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="px-4 py-2 text-gray-500">กำลังค้นหา...</div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <button type="submit" className="bg-blue-500 text-white rounded px-4 py-2">
              ตรวจสอบสถานะ
            </button>
          </div>
        </form>
        {selectedTicket && (
          <div className="border border-slate-200 mt-6 py-5 px-4 rounded-lg">
            <div className="flex flex-col gap-2">
              <h2 className="text-lg font-semibold">ข้อมูลการแจ้งซ่อม</h2>
              <p>เลขที่แจ้งซ่อม : {selectedTicket.ticket_no}</p>
              <p>ประเภทการซ่อม : {selectedTicket.type_name}</p>
              <p>รายละเอียดอุปกรณ์ : {selectedTicket.equipInfo}</p>
            </div>
          </div>
        )}
        <ul
          aria-label="Activity feed"
          className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
        >
          <li className="relative pl-8 ">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-green-500 ring-2 ring-white ">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="w-5 h-5"
                role="presentation"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                />
              </svg>
            </span>
            <div className="flex flex-col flex-1 gap-0">
              <h4 className="text-base font-medium text-green-500">
                {' '}
                ดำเนินการเสร็จแล้ว (ปิดการแจ้งซ่อม){' '}
              </h4>
              <p className="text-sm text-slate-500">04/04/2568 15:35</p>
            </div>
          </li>
          <li className="relative pl-8">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-orange-500 ring-2 ring-white ">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="w-5 h-5"
                role="presentation"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                />
              </svg>
            </span>
            <div className="flex flex-col flex-1 gap-0">
              <h4 className="text-base font-medium text-orange-500"> กำลังดำเนินการซ่อม </h4>
              <p className="text-sm text-slate-500">04/04/2568 15:35</p>
            </div>
          </li>
          <li className="relative pl-8 ">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-blue-500 ring-2 ring-white ">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="w-5 h-5"
                role="presentation"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                />
              </svg>
            </span>
            <div className="flex flex-col flex-1 gap-0">
              <h4 className="text-base font-medium text-blue-500"> หัวหน้าช่างมอบหมายงาน </h4>
              <p className="text-sm text-slate-500">โดย : นายหัวหน้าช่าง ขยันแท้</p>
              <p className="text-sm text-slate-500">04/04/2568 14:35</p>
            </div>
          </li>
          <li className="relative pl-8 ">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-green-500 ring-2 ring-white ">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="w-5 h-5"
                role="presentation"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                />
              </svg>
            </span>
            <div className="flex flex-col flex-1 gap-0">
              <h4 className="text-base font-medium text-green-500">
                {' '}
                ผู้จัดการฝ่ายอนุมัติการซ่อม{' '}
              </h4>
              <p className="text-sm text-slate-500">โดย : นายผู้จัดการ ทำดี</p>
              <p className="text-sm text-slate-500">04/04/2568 14:32</p>
            </div>
          </li>
          <li className="relative pl-8 ">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-blue-500 ring-2 ring-white ">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="w-5 h-5"
                role="presentation"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                />
              </svg>
            </span>
            <div className="flex flex-col flex-1 gap-0">
              <h4 className="text-base font-medium text-blue-500"> แจ้งซ่อมบำรุงรักษา </h4>
              <p className="text-sm text-slate-500">04/04/2568 13:32</p>
            </div>
          </li>
        </ul>
      </div>
    </div>
  );
}
