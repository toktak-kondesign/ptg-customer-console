'use client';
import * as React from 'react';
// import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
// import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import Button from '@/components/ui/button/Button';

export default function RepairRequestApprovePage() {
  const router = useRouter();
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      service_no: '68-03-0001',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      project_no: 'PTG6612-00001',
      project_name: 'xxxxxxx',
      approver: '',
      status: 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ',
    },
    {
      id: 2,
      service_no: '68-03-0002',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      project_no: 'PTG6612-00001',
      project_name: 'xxxxxxx',
      approver:
        'นายผู้จัดการฝ่ายอำนวยการ<br /><span style="color:#858585;font-size:12px">วันที่ 31/03/2568<br />10:25:51<span><br />',
      status: 'รอมอบหมายงาน',
    },
  ];
  // Use original data with numeric IDs for display
  const repairRequestApprove: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  const onView = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/approve-repair-request/form/view');
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายงานสรุปงานซ่อมบำรุง"
        pageName={['รายงานสรุปงานซ่อมบำรุง']}
        paths={['']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm />
        {/* Search and Filter */}
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6 mr-2"
            // onClick={() => router.push('/affiliate-company/form/new')}
          >
            ภาพรวมระบบแจ้งซ่อม
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            // onClick={() => router.push('/affiliate-company/form/new')}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="size-6"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
              />
            </svg>
            รายงานแจ้งซ่อม
          </Button>
        </div>
      </div>
    </div>
  );
}
