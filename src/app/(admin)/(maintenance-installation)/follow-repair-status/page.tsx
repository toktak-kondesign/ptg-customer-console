'use client';
import * as React from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
export default function ServiceTypePage() {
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
            <div className="flex flex-col gap-2">
              <label htmlFor="device-id" className="font-semibold">
                เลขที่แจ้งซ่อม
              </label>
              <input
                type="text"
                id="device-id"
                name="device-id"
                placeholder="ระบุเลขที่แจ้งซ่อม"
                className="border border-gray-300 rounded px-3 py-2"
              />
            </div>
            <button type="submit" className="bg-blue-500 text-white rounded px-4 py-2">
              ตรวจสอบสถานะ
            </button>
          </div>
        </form>
        <ul
          aria-label="Activity feed"
          className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
        >
          <li className="relative pl-8 ">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-slate-700 ring-2 ring-white ">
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
              <h4 className="text-base font-medium text-slate-700">
                {' '}
                ดำเนินการเสร็จแล้ว (ปิดการแจ้งซ่อม){' '}
              </h4>
              <p className="text-sm text-slate-500">04/04/2568 15:35</p>
            </div>
          </li>
          <li className="relative pl-8">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-slate-700 ring-2 ring-white ">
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
              <h4 className="text-base font-medium text-slate-700"> กำลังดำเนินการซ่อม </h4>
              <p className="text-sm text-slate-500">04/04/2568 15:35</p>
            </div>
          </li>
          <li className="relative pl-8 ">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-slate-700 ring-2 ring-white ">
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
              <h4 className="text-base font-medium text-slate-700"> อนุมัติแจ้งซ่อมบำรุงรักษา </h4>
              <p className="text-sm text-slate-500">04/04/2568 14:35</p>
            </div>
          </li>
          <li className="relative pl-8 ">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-slate-700 ring-2 ring-white ">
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
              <h4 className="text-base font-medium text-slate-700">
                {' '}
                รับเรื่องแจ้งซ่อมบำรุงรักษา{' '}
              </h4>
              <p className="text-sm text-slate-500">04/04/2568 14:32</p>
            </div>
          </li>
          <li className="relative pl-8 ">
            <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-slate-700 ring-2 ring-white ">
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
              <h4 className="text-base font-medium text-slate-700"> แจ้งซ่อมบำรุงรักษา </h4>
              <p className="text-sm text-slate-500">04/04/2568 13:32</p>
            </div>
          </li>
        </ul>
      </div>
    </div>
  );
}
